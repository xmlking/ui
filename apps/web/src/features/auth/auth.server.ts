import { existsSync, mkdirSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";

import { agentAuth } from "@better-auth/agent-auth";
import { apiKey } from "@better-auth/api-key";
import { adminOrganization } from "@xmlking/ui/lib/auth/admin-organization-plugin";
import { passkey } from "@better-auth/passkey";
import { stripe } from "@better-auth/stripe";
import { betterAuth } from "better-auth";
import { getMigrations } from "better-auth/db/migration";
import {
  admin,
  anonymous,
  bearer,
  captcha,
  deviceAuthorization,
  emailOTP,
  lastLoginMethod,
  magicLink,
  multiSession,
  organization,
  twoFactor,
  username,
} from "better-auth/plugins";
import { createAccessControl } from "better-auth/plugins/access";
import {
  adminAc,
  defaultStatements,
  memberAc,
  ownerAc,
} from "better-auth/plugins/organization/access";
import { tanstackStartCookies } from "better-auth/tanstack-start";
import Stripe from "stripe";

import { emails } from "./emails.server";

// Neither Node nor Vite puts .env into process.env for server code; see .env.example.
if (existsSync(".env")) process.loadEnvFile(".env");

const baseURL = process.env.BETTER_AUTH_URL || "http://localhost:3000";

if (!process.env.BETTER_AUTH_SECRET && process.env.NODE_ENV === "production") {
  throw new Error("Set BETTER_AUTH_SECRET: `openssl rand -base64 32`.");
}

mkdirSync(".data", { recursive: true });

// Dynamic access control needs the statements as an instance; the roles keep the defaults.
const ac = createAccessControl(defaultStatements);
const roles = {
  owner: ac.newRole(ownerAc.statements),
  admin: ac.newRole(adminAc.statements),
  member: ac.newRole(memberAc.statements),
};

// Admins by email, comma-separated, for the Admin settings tab; see .env.example.
const adminEmails = new Set(
  (process.env.ADMIN_EMAILS ?? "")
    .split(",")
    .map((email) => email.trim().toLowerCase())
    .filter(Boolean),
);
const isAdminEmail = (email: string) => adminEmails.has(email.toLowerCase());
const isAdmin = (user: Record<string, unknown>) =>
  (typeof user.role === "string" ? user.role : "")
    .split(",")
    .some((role) => role.trim() === "admin");

// Cloudflare's testing secret: every token passes. Set TURNSTILE_SECRET_KEY (and
// VITE_TURNSTILE_SITE_KEY for the widget) in .env for real checks.
const TURNSTILE_TESTING_SECRET = "1x0000000000000000000000000000000AA";

// Billing, with Stripe's test mode keys in .env; without them the Billing tab says it's off.
const billing =
  process.env.STRIPE_SECRET_KEY &&
  process.env.STRIPE_WEBHOOK_SECRET &&
  process.env.STRIPE_PRO_PRICE_ID
    ? stripe({
        stripeClient: new Stripe(process.env.STRIPE_SECRET_KEY),
        stripeWebhookSecret: process.env.STRIPE_WEBHOOK_SECRET,
        createCustomerOnSignUp: true,
        subscription: {
          enabled: true,
          plans: [
            {
              name: "pro",
              priceId: process.env.STRIPE_PRO_PRICE_ID,
              annualDiscountPriceId: process.env.STRIPE_PRO_ANNUAL_PRICE_ID || undefined,
            },
          ],
        },
      })
    : undefined;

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
    sendResetPassword: ({ user, url }, request) =>
      emails.resetPassword({ email: user.email, url }, request),
    onPasswordReset: ({ user }, request) => emails.passwordChanged({ email: user.email }, request),
  },
  emailVerification: {
    sendOnSignUp: true,
    autoSignInAfterVerification: true,
    sendVerificationEmail: ({ user, url }) =>
      emails.verifyEmail({ email: user.email, name: user.name, url }),
  },
  user: {
    changeEmail: {
      enabled: true,
      // A verified user confirms from their current address, then verifies the new one.
      sendChangeEmailConfirmation: ({ user, newEmail, url }, request) =>
        emails.emailChange({ currentEmail: user.email, newEmail, url }, request),
      updateEmailWithoutVerification: true,
    },
    deleteUser: {
      enabled: true,
      // The link deletes the account; the settings card says to check the inbox.
      sendDeleteAccountVerification: ({ user, url }, request) =>
        emails.deleteAccount({ email: user.email, url }, request),
    },
  },
  // better-auth's errors, like a failed social sign in, land on the auth suite's error view.
  onAPIError: { errorURL: `${baseURL}/auth/error` },
  socialProviders: github ? { github } : {},
  account: { accountLinking: { enabled: true } },
  databaseHooks: {
    user: {
      create: {
        // ADMIN_EMAILS sign up as admins, and so does the first account, so a fresh example
        // has someone to show the Admin tab to.
        before: async (user, context) => {
          if (isAdminEmail(user.email)) return { data: { ...user, role: "admin" } };
          if (!context || (await context.context.internalAdapter.countTotalUsers()) > 0) return;
          return { data: { ...user, role: "admin" } };
        },
      },
      update: {
        // The old address hears about an email change. Both of better-auth's email-change
        // routes run with the signed-in session, which still has the old email.
        after: async (user, context) => {
          const before = context?.context.session?.user;
          if (!before || before.id !== user.id || before.email === user.email) return;
          await emails.emailChanged(
            { oldEmail: before.email, newEmail: user.email },
            context?.request,
          );
        },
      },
    },
    session: {
      create: {
        // Accounts made before their email was in ADMIN_EMAILS become admins at their next
        // sign in. Taking an email out of the list doesn't demote anyone.
        before: async (session, context) => {
          if (!context || adminEmails.size === 0) return;
          const { internalAdapter } = context.context;
          const user = await internalAdapter.findUserById(session.userId);
          if (!user || !isAdminEmail(user.email)) return;
          if ((user as { role?: string | null }).role?.split(",").includes("admin")) return;
          await internalAdapter.updateUser(user.id, { role: "admin" });
        },
        // A new-device alert: not for the first session (the sign-up), nor a device that
        // already has one. Signing out deletes a session, so a device can count as new again.
        after: async (session, context) => {
          if (!context) return;
          const { internalAdapter } = context.context;
          const others = (await internalAdapter.listSessions(session.userId)).filter(
            ({ id }) => id !== session.id,
          );
          if (
            others.length === 0 ||
            others.some(({ userAgent }) => userAgent === session.userAgent)
          ) {
            return;
          }
          const user = await internalAdapter.findUserById(session.userId);
          if (user) {
            await emails.newSignIn({
              email: user.email,
              userAgent: session.userAgent,
              ip: session.ipAddress,
            });
          }
        },
      },
    },
  },
  plugins: [
    // Turnstile on sign in, sign up and forgot password: the plugin's default endpoints.
    captcha({
      provider: "cloudflare-turnstile",
      secretKey: process.env.TURNSTILE_SECRET_KEY || TURNSTILE_TESTING_SECRET,
    }),
    username(),
    magicLink({
      sendMagicLink: ({ email, url }, ctx) => emails.magicLink({ email, url }, ctx?.request),
    }),
    emailOTP({
      sendVerificationOTP: ({ email, otp, type }, ctx) =>
        emails.otp({ email, code: otp, purpose: type, minutes: 5 }, ctx?.request),
      // emailOtpPlugin({ changeEmail: true }) changes the email with a code.
      changeEmail: { enabled: true },
    }),
    twoFactor({
      issuer: "xmlking/ui",
      otpOptions: {
        sendOTP: ({ user, otp }, ctx) =>
          emails.otp(
            { email: user.email, code: otp, purpose: "two-factor", minutes: 3 },
            ctx?.request,
          ),
      },
    }),
    organization({
      ac,
      roles,
      teams: { enabled: true },
      // Admins create organizations, for an owner, from Settings > Admin > Organizations.
      allowUserToCreateOrganization: (user) => isAdmin(user),
      // Custom roles per organization, made in its settings.
      dynamicAccessControl: { enabled: true },
      sendInvitationEmail: ({ id, email, role, organization, inviter }, request) =>
        emails.organizationInvitation(
          {
            email,
            url: `${baseURL}/auth/accept-invitation?id=${id}`,
            organizationName: organization.name,
            inviter: inviter.user.name || inviter.user.email,
            role,
          },
          request,
        ),
    }),
    // Guests: "Continue as guest", linked to the real account when they sign up or in.
    anonymous(),
    multiSession(),
    lastLoginMethod({
      // better-auth names most sign ins itself; a username one needs saying.
      customResolveMethod: (ctx) => (ctx.path === "/sign-in/username" ? "username" : null),
    }),
    // AI agents: they register, then their user allows what they ask at /auth/agent. Before
    // deviceAuthorization(): both name an endpoint `deviceCode`, and the later one wins, so
    // /device/code stays the device sign in's (agent-auth's /agent/device/code is shadowed).
    agentAuth({
      providerName: "xmlking/ui example",
      providerDescription: "The registry's example app",
      deviceAuthorizationPage: "/auth/agent",
      // Agents bring their own host key, like a CLI on a laptop; fine for a local example.
      allowDynamicHostRegistration: true,
      capabilities: [
        { name: "read_profile", description: "Read your name and email" },
        { name: "list_organizations", description: "List your organizations" },
        { name: "send_test_email", description: "Send you a test email, in the Mailbox" },
      ],
      onExecute: ({ capability }) => ({ ok: true, capability }),
    }),
    // TVs and CLIs: they show a code, entered and approved at /auth/device.
    deviceAuthorization({ verificationUri: "/auth/device" }),
    // `Authorization: Bearer <token>` for sessions without a cookie, like a device's.
    bearer(),
    // Users, on the Admin settings tab: roles, bans, passwords and impersonation.
    admin(),
    // Every organization, on the Admin tab too, whether the admin is in it or not.
    adminOrganization(),
    // The user's own keys, and the organization's, on its Organization tab.
    apiKey([{ configId: "default" }, { configId: "organization", references: "organization" }]),
    passkey({ rpID: new URL(baseURL).hostname, rpName: "xmlking/ui example", origin: baseURL }),
    ...(billing ? [billing] : []),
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
