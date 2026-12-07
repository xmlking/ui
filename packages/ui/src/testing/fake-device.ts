import type { DeviceAuthorizationClient } from "@/registry/ui-sdk/components/auth/device-authorization/device-authorization-client";
import type { AuthErrorShape, AuthResult, User } from "@/registry/ui-sdk/lib/auth/auth-client";

/** A device waiting for someone to enter its code, like a TV or a CLI. */
export type FakeDeviceSeed = {
  userCode: string;
  clientId?: string;
  scope?: string;
  expired?: boolean;
};

type Context = {
  call<T>(run: () => AuthResult<T>): Promise<AuthResult<T>>;
  me(): { user: User } | undefined;
};

// The device plugin answers like OAuth: `error` and `error_description`, no `code`.
const fail = (status: number, error: string, description: string): AuthResult<never> => ({
  data: null,
  error: {
    status,
    statusText: String(status),
    error,
    error_description: description,
  } as AuthErrorShape,
});

const normalize = (code: string) => code.replace(/[^a-zA-Z0-9]/g, "").toUpperCase();

/** better-auth's device authorization plugin, for the codes in `seeds`. */
export function createFakeDevice(context: Context, seeds: FakeDeviceSeed[] = []) {
  const requests = seeds.map((seed) => ({
    ...seed,
    userCode: normalize(seed.userCode),
    status: "pending" as "pending" | "approved" | "denied",
    userId: undefined as string | undefined,
  }));

  const find = (code: string) => requests.find((r) => r.userCode === normalize(code));

  function answer(userCode: string, status: "approved" | "denied") {
    return context.call(() => {
      const me = context.me();
      if (!me) return fail(401, "unauthorized", "Authentication required");
      const request = find(userCode);
      if (!request) return fail(400, "invalid_request", "Invalid user code");
      if (request.expired) return fail(400, "expired_token", "User code has expired");
      if (request.status !== "pending") {
        return fail(400, "invalid_request", "Device code already processed");
      }
      if (!request.userId) {
        return fail(
          400,
          "invalid_request",
          "Device code has not been claimed by a verifying session",
        );
      }
      if (request.userId !== me.user.id) return fail(403, "access_denied", "Access denied");
      request.status = status;
      return { data: { success: true }, error: null };
    });
  }

  const device = Object.assign(
    ({ query }: { query: { user_code: string } }) =>
      context.call(() => {
        const request = find(query.user_code);
        if (!request) return fail(400, "invalid_request", "Invalid user code");
        if (request.expired) return fail(400, "expired_token", "User code has expired");
        const me = context.me();
        if (me && !request.userId && request.status === "pending") request.userId = me.user.id;
        const mine = me !== undefined && request.userId === me.user.id;
        return {
          data: {
            user_code: query.user_code,
            status: request.status,
            ...(mine ? { client_id: request.clientId, scope: request.scope } : {}),
          },
          error: null,
        };
      }),
    {
      approve: ({ userCode }: { userCode: string }) => answer(userCode, "approved"),
      deny: ({ userCode }: { userCode: string }) => answer(userCode, "denied"),
    },
  ) satisfies DeviceAuthorizationClient["device"];

  return {
    device,
    /** Whether a device's request was approved, denied or is still waiting. */
    deviceStatusOf: (userCode: string) => find(userCode)?.status,
  };
}
