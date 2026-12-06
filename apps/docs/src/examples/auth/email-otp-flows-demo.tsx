import { emailOtpPlugin } from "@xmlking/ui/components/auth/email-otp/email-otp";
import { AuthDemo } from "@xmlking/ui/testing/auth-demo";

const ada = { name: "Ada Lovelace", email: "ada@example.com", password: "analytical-engine" };

/** Reset Ada's password with a code; the inbox below the card shows it. */
export default function EmailOtpFlowsDemo() {
  return (
    <AuthDemo
      fake={{ users: [ada] }}
      path="/auth/forgot-password"
      plugins={(client) => [
        emailOtpPlugin(client, { verifyEmail: true, forgotPassword: true, changeEmail: true }),
      ]}
    />
  );
}
