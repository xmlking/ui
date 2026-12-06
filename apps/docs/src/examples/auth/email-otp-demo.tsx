import { emailOtpPlugin } from "@xmlking/ui/components/auth/email-otp/email-otp";
import { AuthDemo } from "@xmlking/ui/testing/auth-demo";

/** Ask for a code for any address; the inbox below the card shows it. */
export default function EmailOtpDemo() {
  return <AuthDemo path="/auth/email-otp" plugins={(client) => [emailOtpPlugin(client)]} />;
}
