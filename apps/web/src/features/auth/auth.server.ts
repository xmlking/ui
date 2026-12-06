import { existsSync, mkdirSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";

import { passkey } from "@better-auth/passkey";
import { betterAuth } from "better-auth";
import { getMigrations } from "better-auth/db/migration";
import { emailOTP, magicLink, twoFactor, username } from "better-auth/plugins";
import { tanstackStartCookies } from "better-auth/tanstack-start";

import { deliver } from "./mailbox.server";

// Neither Node nor Vite puts .env into process.env for server code; see .env.example.
if (existsSync(".env")) process.loadEnvFile(".env");

const baseURL = process.env.BETTER_AUTH_URL || "http://localhost:3000";

if (!process.env.BETTER_AUTH_SECRET && process.env.NODE_ENV === "production") {
  throw new Error("Set BETTER_AUTH_SECRET: `openssl rand -base64 32`.");
}

mkdirSync(".data", { recursive: true });

const github =
  process.env.GITHUB_CLIENT_ID && process.env.GITHUB_CLIENT_SECRET
    ? { clientId: process.env.GITHUB_CLIENT_ID, clientSecret: process.env.GITHUB_CLIENT_SECRET }
    : undefined;

export const auth = betterAuth({
  baseURL,
  // A fixed secret is fine for a local example; production throws above without one.
  secret: process.env.BETTER_AUTH_SECRET || "development-only-secret-do-not-use-in-production",
  database: new DatabaseSync(".data/auth.sqlite"),
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 8,
    sendResetPassword: async ({ user, url }) =>
      deliver({ to: user.email, subject: "Reset your password", url }),
  },
  emailVerification: {
    sendOnSignUp: true,
    autoSignInAfterVerification: true,
    sendVerificationEmail: async ({ user, url }) =>
      deliver({ to: user.email, subject: "Verify your email", url }),
  },
  user: {
    changeEmail: {
      enabled: true,
      // A verified user confirms from their current address, then verifies the new one.
      sendChangeEmailConfirmation: async ({ user, url }) =>
        deliver({ to: user.email, subject: "Confirm your email change", url }),
      updateEmailWithoutVerification: true,
    },
  },
  socialProviders: github ? { github } : {},
  account: { accountLinking: { enabled: true } },
  plugins: [
    username(),
    magicLink({
      sendMagicLink: async ({ email, url }) =>
        deliver({ to: email, subject: "Your sign-in link", url }),
    }),
    emailOTP({
      sendVerificationOTP: async ({ email, otp }) =>
        deliver({ to: email, subject: "Your sign-in code", code: otp }),
    }),
    twoFactor({
      issuer: "xmlking/ui",
      otpOptions: {
        sendOTP: async ({ user, otp }) =>
          deliver({ to: user.email, subject: "Your two-factor code", code: otp }),
      },
    }),
    passkey({ rpID: new URL(baseURL).hostname, rpName: "xmlking/ui example", origin: baseURL }),
    // Last: lets better-auth set cookies from server functions too.
    tanstackStartCookies(),
  ],
});

/** The social providers this server has credentials for, for `<AuthProvider socialProviders>`. */
export const socialProviders = github ? ["github"] : [];

let migrated: Promise<void> | undefined;

/** Creates or updates better-auth's tables, once per server start. */
export function ensureDatabase() {
  migrated ??= getMigrations(auth.options).then(({ runMigrations }) => runMigrations());
  return migrated;
}
