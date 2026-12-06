import { AuthDemo } from "@xmlking/ui/testing/auth-demo";

/** Signing up sends a verification email; open it from the inbox below the card. */
export default function SignUpDemo() {
  return (
    <AuthDemo
      emailAndPassword={{ requireEmailVerification: true }}
      fake={{ requireEmailVerification: true }}
      path="/auth/sign-up"
    />
  );
}
