import type { CaptchaOptions } from "@xmlking/ui/lib/auth/auth-provider";
import { AuthDemo } from "@xmlking/ui/testing/auth-demo";

const ada = { name: "Ada Lovelace", email: "ada@example.com", password: "analytical-engine" };

/** A stand-in for Turnstile, reCAPTCHA or hCaptcha: a checkbox that hands over a token. */
const DemoCaptcha: CaptchaOptions["widget"] = ({ onToken }) => (
  <label className="flex items-center gap-2 rounded-md border px-3 py-2 text-sm">
    <input
      onChange={(event) => onToken(event.target.checked ? "demo-token" : null)}
      type="checkbox"
    />
    I'm not a robot
  </label>
);

/** Sign in as Ada (analytical-engine): without the check, the server refuses. */
export default function CaptchaDemo() {
  return (
    <AuthDemo
      captcha={{ widget: DemoCaptcha }}
      fake={{ users: [ada], captchaToken: "demo-token" }}
      path="/auth/sign-in"
    />
  );
}
