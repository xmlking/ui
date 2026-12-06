import { usernamePlugin } from "@xmlking/ui/components/auth/username/username";
import { AuthDemo } from "@xmlking/ui/testing/auth-demo";

const ada = {
  name: "Ada Lovelace",
  email: "ada@example.com",
  password: "analytical-engine",
  username: "ada",
};

/** Sign in as ada with analytical-engine, or sign up: "ada" is taken. */
export default function UsernameDemo() {
  return (
    <AuthDemo
      fake={{ users: [ada] }}
      path="/auth/sign-in"
      plugins={(client) => [usernamePlugin(client)]}
    />
  );
}
