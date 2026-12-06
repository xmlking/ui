import { AuthDemo } from "@xmlking/ui/testing/auth-demo";

const ada = {
  name: "Ada Lovelace",
  email: "ada@example.com",
  password: "analytical-engine",
  providers: ["github"],
  otherSessions: ["Mozilla/5.0 (X11; Linux x86_64; rv:140.0) Gecko/20100101 Firefox/140.0"],
};

/** Ada signed in two days ago, so better-auth wants her password again. It's analytical-engine. */
export default function FreshSessionDemo() {
  return (
    <AuthDemo
      fake={{ users: [ada], signedInAs: ada.email, staleSession: true }}
      path="/settings/security"
      socialProviders={["github"]}
    />
  );
}
