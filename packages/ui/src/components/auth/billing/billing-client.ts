import type { AuthCall, AuthClient } from "@/registry/ui-sdk/lib/auth/auth-client";

/** A subscription as @better-auth/stripe stores it. */
export type Subscription = {
  id: string;
  plan: string;
  referenceId: string;
  status: string;
  periodStart?: Date;
  periodEnd?: Date;
  cancelAtPeriodEnd?: boolean;
  cancelAt?: Date;
  trialEnd?: Date;
  seats?: number;
  billingInterval?: string;
};

/** Where Stripe Checkout or its billing portal is; better-auth's client goes there by itself. */
type Redirect = { url?: string | null; redirect: boolean };

/** A better-auth client with `stripeClient({ subscription: true })` from @better-auth/stripe/client. */
export type BillingClient = AuthClient & {
  subscription: {
    list: AuthCall<{ query?: { referenceId?: string } } | undefined, Subscription[]>;
    /** Opens Stripe Checkout for a new plan, or switches the current one. */
    upgrade: AuthCall<
      {
        plan: string;
        annual?: boolean;
        referenceId?: string;
        subscriptionId?: string;
        successUrl: string;
        cancelUrl: string;
        returnUrl?: string;
      },
      Redirect
    >;
    /** Opens Stripe's billing portal, where the cancellation is confirmed. */
    cancel: AuthCall<
      { referenceId?: string; subscriptionId?: string; returnUrl: string },
      Redirect
    >;
    restore: AuthCall<{ referenceId?: string; subscriptionId?: string }>;
    billingPortal: AuthCall<{ referenceId?: string; returnUrl?: string }, Redirect>;
  };
};
