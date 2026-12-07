import type {
  BillingClient,
  Subscription,
} from "@/registry/ui-sdk/components/auth/billing/billing-client";
import type { AuthErrorShape, AuthResult, User } from "@/registry/ui-sdk/lib/auth/auth-client";

/** A seeded user's subscription. */
export type FakeSubscriptionSeed = {
  owner: string;
  plan: string;
  status?: "active" | "trialing";
  cancelAtPeriodEnd?: boolean;
  billingInterval?: "month" | "year";
};

type Context = {
  call<T>(run: () => AuthResult<T>): Promise<AuthResult<T>>;
  me(): { user: User } | undefined;
  userByEmail(email: string): User | undefined;
};

const ok = <T>(data: T): AuthResult<T> => ({ data, error: null });
const fail = (status: number, code: string): AuthResult<never> => ({
  data: null,
  error: { status, statusText: String(status), code, message: code } satisfies AuthErrorShape,
});

const MONTH = 30 * 24 * 3600 * 1000;

/**
 * @better-auth/stripe's subscriptions without Stripe: checkout completes at once, cancelling
 * ends the plan at the period's end (as confirming in the billing portal would), and the
 * portal only counts its visits.
 */
export function createFakeBilling(context: Context, seeds: FakeSubscriptionSeed[] = []) {
  const subscriptions: Subscription[] = [];
  const portal: string[] = [];

  function add(referenceId: string, plan: string, extra: Partial<Subscription> = {}) {
    const subscription: Subscription = {
      id: crypto.randomUUID(),
      plan,
      referenceId,
      status: "active",
      periodStart: new Date(),
      periodEnd: new Date(Date.now() + MONTH),
      cancelAtPeriodEnd: false,
      billingInterval: "month",
      ...extra,
    };
    subscriptions.push(subscription);
    return subscription;
  }

  for (const seed of seeds) {
    const user = context.userByEmail(seed.owner);
    if (!user) throw new Error(`createFakeAuthClient: no seeded user ${seed.owner}`);
    add(user.id, seed.plan, {
      status: seed.status ?? "active",
      cancelAtPeriodEnd: seed.cancelAtPeriodEnd ?? false,
      billingInterval: seed.billingInterval ?? "month",
    });
  }

  function signedIn<T>(run: (user: User) => AuthResult<T>) {
    return context.call(() => {
      const me = context.me();
      return me ? run(me.user) : fail(401, "UNAUTHORIZED");
    });
  }

  const current = (user: User) =>
    subscriptions.find(
      (s) => s.referenceId === user.id && ["active", "trialing"].includes(s.status),
    );

  const api: BillingClient["subscription"] = {
    list: () =>
      signedIn((user) =>
        ok(subscriptions.filter((s) => s.referenceId === user.id).map((s) => ({ ...s }))),
      ),
    upgrade: ({ plan, annual }) =>
      signedIn((user) => {
        const existing = current(user);
        if (existing?.plan === plan && (existing.billingInterval === "year") === Boolean(annual)) {
          return fail(400, "ALREADY_SUBSCRIBED_PLAN");
        }
        if (existing) {
          existing.plan = plan;
          existing.billingInterval = annual ? "year" : "month";
          existing.cancelAtPeriodEnd = false;
        } else {
          add(user.id, plan, { billingInterval: annual ? "year" : "month" });
        }
        return ok({ url: null, redirect: false });
      }),
    cancel: () =>
      signedIn((user) => {
        const existing = current(user);
        if (!existing) return fail(400, "SUBSCRIPTION_NOT_FOUND");
        existing.cancelAtPeriodEnd = true;
        return ok({ url: null, redirect: false });
      }),
    restore: () =>
      signedIn((user) => {
        const existing = current(user);
        if (!existing?.cancelAtPeriodEnd)
          return fail(400, "SUBSCRIPTION_NOT_SCHEDULED_FOR_CANCELLATION");
        existing.cancelAtPeriodEnd = false;
        return ok({ success: true });
      }),
    billingPortal: () =>
      signedIn((user) => {
        portal.push(user.email);
        return ok({ url: null, redirect: false });
      }),
  };

  return {
    api,
    /** A user's current plan and whether it ends at the period's end. */
    planOf: (email: string) => {
      const user = context.userByEmail(email);
      const subscription = user && current(user);
      return subscription
        ? {
            plan: subscription.plan,
            interval: subscription.billingInterval,
            ending: Boolean(subscription.cancelAtPeriodEnd),
          }
        : null;
    },
    portalVisits: () => [...portal],
  };
}
