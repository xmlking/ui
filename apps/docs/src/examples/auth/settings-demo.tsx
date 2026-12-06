import { AuthDemo } from "@xmlking/ui/testing/auth-demo";

const ada = {
  name: "Ada Lovelace",
  email: "ada@example.com",
  password: "analytical-engine",
  providers: ["github"],
  otherSessions: [
    "Mozilla/5.0 (X11; Linux x86_64; rv:140.0) Gecko/20100101 Firefox/140.0",
    "Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1",
  ],
};

/** Signed in as Ada, with two other devices and GitHub connected. Her password is analytical-engine. */
export default function SettingsDemo() {
  return (
    <AuthDemo
      fake={{ users: [ada], signedInAs: ada.email }}
      path="/settings/security"
      socialProviders={["github", "google"]}
    />
  );
}
