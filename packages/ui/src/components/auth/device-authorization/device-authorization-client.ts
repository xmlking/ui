import type { AuthCall, AuthClient } from "@/registry/ui-sdk/lib/auth/auth-client";

/** A device's request, once the signed-in user has entered its code. */
export type DeviceRequest = {
  user_code: string;
  /** `"pending"`, `"approved"` or `"denied"`. */
  status: string;
  client_id?: string;
  scope?: string;
};

/**
 * A better-auth client with `deviceAuthorizationClient()` from better-auth/client/plugins.
 * Its errors are OAuth's: `error` and `error_description`, without a `code`.
 */
export type DeviceAuthorizationClient = AuthClient & {
  /** Looks the code up, and claims it for the signed-in user, so they can approve it. */
  device: AuthCall<{ query: { user_code: string } }, DeviceRequest> & {
    approve: AuthCall<{ userCode: string }, { success: boolean }>;
    deny: AuthCall<{ userCode: string }, { success: boolean }>;
  };
};
