import { SignIn } from "@/registry/ui-sdk/components/auth/sign-in";
import { SignUp } from "@/registry/ui-sdk/components/auth/sign-up";
import {
  UsernameCard,
  usernameText,
  useUsernameCheck,
} from "@/registry/ui-sdk/components/auth/username/username-card";
import type { UsernameClient } from "@/registry/ui-sdk/components/auth/username/username-client";
import { useLocalization } from "@/registry/ui-sdk/lib/auth/auth-provider";
import { format } from "@/registry/ui-sdk/lib/auth/localization";
import { defineAuthPlugin } from "@/registry/ui-sdk/lib/auth/plugin";

export type UsernameOptions = {
  /** Match the server's `minUsernameLength` and `maxUsernameLength`. */
  minLength?: number;
  maxLength?: number;
};

function UsernameSignIn({ client, className }: { client: UsernameClient; className?: string }) {
  const text = useLocalization("username", usernameText);
  return (
    <SignIn
      className={className}
      identifier={{
        label: text.usernameOrEmail,
        autoComplete: "username",
        // better-auth names a username sign in only with a `customResolveMethod`.
        method: ["email", "username"],
        validate: (value) => (value.trim() ? undefined : text.required),
        signIn: ({ identifier, ...rest }) =>
          identifier.includes("@")
            ? client.signIn.email({ email: identifier, ...rest })
            : client.signIn.username({ username: identifier, ...rest }),
      }}
    />
  );
}

function UsernameSignUp({
  client,
  minLength,
  maxLength,
  className,
}: {
  client: UsernameClient;
  minLength: number;
  maxLength: number;
  className?: string;
}) {
  const text = useLocalization("username", usernameText);
  const check = useUsernameCheck(minLength, maxLength);
  return (
    <SignUp
      className={className}
      fields={[
        {
          name: "username",
          label: text.username,
          autoComplete: "username",
          description: format(text.usernameDescription, { min: minLength, max: maxLength }),
          validate: check,
          validateAsync: async (username) => {
            const { data } = await client.isUsernameAvailable({ username: username.trim() });
            return data?.available === false ? text.taken : undefined;
          },
          errorCodes: [
            "USERNAME_IS_ALREADY_TAKEN",
            "USERNAME_TOO_SHORT",
            "USERNAME_TOO_LONG",
            "INVALID_USERNAME",
          ],
        },
      ]}
      signUp={(input) => client.signUp.email(input)}
    />
  );
}

/**
 * Usernames: sign in with a username or an email, choose a username, checked as it's typed,
 * when signing up, and change it in a Username card on the Account tab. Pass the client created with `usernameClient()`.
 */
export function usernamePlugin(
  client: UsernameClient,
  { minLength = 3, maxLength = 30 }: UsernameOptions = {},
) {
  return defineAuthPlugin({
    id: "username",
    views: {
      "sign-in": ({ className }) => <UsernameSignIn className={className} client={client} />,
      "sign-up": ({ className }) => (
        <UsernameSignUp
          className={className}
          client={client}
          maxLength={maxLength}
          minLength={minLength}
        />
      ),
    },
    settings: [
      {
        tab: "account",
        component: () => (
          <UsernameCard client={client} maxLength={maxLength} minLength={minLength} />
        ),
      },
    ],
  });
}

export { usernameText };
