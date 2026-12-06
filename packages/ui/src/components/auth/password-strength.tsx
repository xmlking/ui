import { Meter, MeterIndicator, MeterLabel, MeterTrack, MeterValue } from "@ui-sdk/react/meter";
import { cn } from "cn";

import { useAuth, useLocalization } from "@/registry/ui-sdk/lib/auth/auth-provider";

export type PasswordStrength = "weak" | "fair" | "good" | "strong";

const LEVELS: PasswordStrength[] = ["weak", "fair", "good", "strong"];

// The passwords people try first; a guesser does too.
const COMMON =
  /^(?:password|passw0rd|qwerty|qwertyuiop|letmein|welcome|iloveyou|admin|abc123|monkey|dragon|111111|123123|1234567890?|123456789|12345678)\d*$/i;

/**
 * A rough guess at how hard a password is to guess, from 1 (weak) to 4 (strong): length
 * counts most, then the kinds of characters. It's a hint only; the server's rules decide.
 */
export function scorePassword(password: string, minLength = 8): 0 | 1 | 2 | 3 | 4 {
  if (!password) return 0;
  if (password.length < minLength || COMMON.test(password) || /^(.)\1*$/.test(password)) return 1;
  const kinds = [/[a-z]/, /[A-Z]/, /\d/, /[^A-Za-z0-9]/].filter((kind) =>
    kind.test(password),
  ).length;
  let score = 1;
  if (password.length >= Math.max(12, minLength + 4)) score++;
  if (kinds >= 3) score++;
  if (password.length >= 16 || (kinds === 4 && password.length >= 12)) score++;
  if (kinds === 1 && password.length < 16) score = Math.min(score, 2);
  return Math.min(score, 4) as 1 | 2 | 3 | 4;
}

const fills: Record<PasswordStrength, string> = {
  weak: "bg-destructive",
  fair: "bg-amber-500",
  good: "bg-sky-500",
  strong: "bg-emerald-600",
};

/**
 * How strong a new password looks, as it's typed. Renders nothing until something is typed,
 * or unless `<AuthProvider emailAndPassword={{ strengthMeter: true }}>`.
 */
export function PasswordStrengthMeter({
  password,
  className,
}: {
  password: string;
  className?: string;
}) {
  const { emailAndPassword } = useAuth();
  const { passwordStrength: text } = useLocalization();
  if (!emailAndPassword.strengthMeter || !password) return null;
  const score = scorePassword(password, emailAndPassword.minPasswordLength);
  const level = LEVELS[score - 1]!;
  return (
    <Meter
      className={cn("grid grid-cols-[1fr_auto] items-center gap-x-2 gap-y-1.5 text-xs", className)}
      data-level={level}
      format={() => text[level]}
      max={4}
      min={0}
      value={score}
    >
      <MeterLabel className="text-muted-foreground">{text.label}</MeterLabel>
      <MeterValue className="font-medium text-foreground" />
      <MeterTrack className="col-span-2 h-1 overflow-hidden rounded-full bg-muted">
        <MeterIndicator className={cn("h-full rounded-full transition-all", fills[level])} />
      </MeterTrack>
    </Meter>
  );
}
