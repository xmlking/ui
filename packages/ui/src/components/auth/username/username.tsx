import { SignIn } from "@/registry/ui-sdk/components/auth/sign-in";
import { SignUp } from "@/registry/ui-sdk/components/auth/sign-up";
import type { UsernameClient } from "@/registry/ui-sdk/components/auth/username/username-client";
import { useLocalization } from "@/registry/ui-sdk/lib/auth/auth-provider";
import { format } from "@/registry/ui-sdk/lib/auth/localization";
import { defineAuthPlugin } from "@/registry/ui-sdk/lib/auth/plugin";

export const usernameText = {
  usernameOrEmail: "Username or email",
  username: "Username",
  usernameDescription: "{min} to {max} letters, numbers, underscores or dots.",
  required: "Enter your username or email.",
  usernameRequired: "Choose a username.",
  invalid: "Use {min} to {max} letters, numbers, underscores or dots.",
  taken: "That username is taken. Try another.",
};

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
  const pattern = new RegExp(`^[a-zA-Z0-9_.]{${minLength},${maxLength}}$`);
  const limits = { min: minLength, max: maxLength };
  return (
    <SignUp
      className={className}
      fields={[
        {
          name: "username",
          label: text.username,
          autoComplete: "username",
          description: format(text.usernameDescription, limits),
          validate: (value) =>
            !value.trim()
              ? text.usernameRequired
              : pattern.test(value.trim())
                ? undefined
                : format(text.invalid, limits),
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
 * Usernames: sign in with a username or an email, and choose a username, checked as it's
 * typed, when signing up. Pass the client created with `usernameClient()`.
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
  });
}
