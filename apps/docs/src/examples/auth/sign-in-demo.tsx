import { AuthDemo } from "@xmlking/ui/testing/auth-demo";

const ada = { name: "Ada Lovelace", email: "ada@example.com", password: "analytical-engine" };

/** Sign in as ada@example.com with the password analytical-engine. */
export default function SignInDemo() {
  return (
    <AuthDemo
      emailAndPassword={{ rememberMe: true }}
      fake={{ users: [ada] }}
      path="/auth/sign-in?redirect=/dashboard"
      socialProviders={["github", "google"]}
    />
  );
}
