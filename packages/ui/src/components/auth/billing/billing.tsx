import { useQuery } from "@tanstack/react-query";
import { CheckIcon, CreditCardIcon } from "lucide-react";
import * as React from "react";

import { Badge } from "@/registry/ui-sdk/components/ui/badge";
import { Button } from "@/registry/ui-sdk/components/ui/button";
import { Skeleton } from "@/registry/ui-sdk/components/ui/skeleton";
import { Spinner } from "@/registry/ui-sdk/components/ui/spinner";
import { ToggleGroup, ToggleGroupItem } from "@/registry/ui-sdk/components/ui/toggle-group";

import type {
  BillingClient,
  Subscription,
} from "@/registry/ui-sdk/components/auth/billing/billing-client";
import { ConfirmDialog } from "@/registry/ui-sdk/components/auth/auth-dialog";
import { SettingsCard } from "@/registry/ui-sdk/components/auth/settings/settings-card";
import { useAuth, useLocalization } from "@/registry/ui-sdk/lib/auth/auth-provider";
import { AuthClientError, errorMessage, unwrap } from "@/registry/ui-sdk/lib/auth/errors";
import { format } from "@/registry/ui-sdk/lib/auth/localization";
import { absoluteURL, useAuthPaths } from "@/registry/ui-sdk/lib/auth/paths";
import { defineAuthPlugin } from "@/registry/ui-sdk/lib/auth/plugin";
import { authKeys, useAuthMutation } from "@/registry/ui-sdk/lib/auth/queries";

export const billingText = {
  tab: "Billing",
  currentTitle: "Your plan",
  currentDescription: "What you're subscribed to, and when it renews.",
  noPlan: "You're on the free plan.",
  active: "Active",
  trialing: "Trial",
  ending: "Ends {date}",
  renews: "Renews {date}",
  trialEnds: "Trial ends {date}",
  monthly: "Monthly",
  yearly: "Yearly",
  manage: "Manage billing",
  cancel: "Cancel plan",
  cancelTitle: "Cancel your {plan} plan?",
  cancelDescription:
    "It stays until the end of this period, then you're back on the free plan. Stripe asks you to confirm.",
  keep: "Keep {plan}",
  kept: "Your {plan} plan continues.",
  plansTitle: "Plans",
  plansDescription: "Pick the plan that fits. Payment is handled by Stripe.",
  interval: "Billing period",
  perMonth: "/ month",
  perYear: "/ year",
  current: "Current plan",
  choose: "Choose {plan}",
  switchTo: "Switch to {plan}",
  unavailable: "Billing isn't set up on this server yet.",
};

/** A plan to offer, for display: the server's Stripe plugin has its price IDs and limits. */
export type BillingPlan = {
  /** The plan's `name` in the server's `subscription.plans`. */
  name: string;
  title?: string;
  description?: string;
  /** Prices in minor units, like cents: `{ month: 1200, year: 12000 }`. */
  prices: { month?: number; year?: number };
  currency?: string;
  features?: string[];
  highlighted?: boolean;
};

export type BillingOptions = {
  plans: BillingPlan[];
};

export const BILLING_TAB = "billing";

const billingKey = () => [...authKeys.all, "billing"] as const;

function useText() {
  return useLocalization("billing", billingText);
}

const dateFormat = new Intl.DateTimeFormat(undefined, { dateStyle: "medium" });

function price(amount: number, currency: string) {
  const digits =
    new Intl.NumberFormat(undefined, { style: "currency", currency }).resolvedOptions()
      .maximumFractionDigits ?? 2;
  const major = amount / 10 ** digits;
  return new Intl.NumberFormat(undefined, {
    style: "currency",
    currency,
    maximumFractionDigits: Number.isInteger(major) ? 0 : digits,
  }).format(major);
}

const isCurrent = (subscription: Subscription) =>
  subscription.status === "active" || subscription.status === "trialing";

/** Back to this tab after Stripe; read when called, since it needs the browser's location. */
function useReturnURL() {
  const paths = useAuthPaths();
  return () => absoluteURL(paths.settingsTab(BILLING_TAB));
}

function useSubscriptions(client: BillingClient) {
  return useQuery({
    queryKey: billingKey(),
    queryFn: () => unwrap(client.subscription.list(undefined)),
    retry: false,
  });
}

function planTitle(plans: BillingPlan[], name: string) {
  return plans.find((plan) => plan.name.toLowerCase() === name.toLowerCase())?.title ?? name;
}

function CurrentPlanCard({ client, options }: { client: BillingClient; options: BillingOptions }) {
  const text = useText();
  const returnUrl = useReturnURL();
  const subscriptions = useSubscriptions(client);
  const portal = useAuthMutation(
    () => client.subscription.billingPortal({ returnUrl: returnUrl() }),
    {
      invalidates: [billingKey()],
    },
  );
  const current = subscriptions.data?.find(isCurrent);
  const plan = current ? planTitle(options.plans, current.plan) : "";
  const cancel = useAuthMutation(
    () => client.subscription.cancel({ subscriptionId: current?.id, returnUrl: returnUrl() }),
    { invalidates: [billingKey()], toastErrors: false },
  );
  const restore = useAuthMutation(
    () => client.subscription.restore({ subscriptionId: current?.id }),
    { invalidates: [billingKey()], successMessage: format(text.kept, { plan }) },
  );
  if (subscriptions.isPending) return <Skeleton className="h-32 w-full" />;
  // The plans card says why.
  if (subscriptions.error) return null;
  const end = current?.periodEnd ? dateFormat.format(new Date(current.periodEnd)) : "";
  return (
    <SettingsCard
      action={
        current && (
          <>
            <Button
              aria-busy={portal.isPending || undefined}
              disabled={portal.isPending}
              onClick={() => portal.mutate()}
              variant="outline"
            >
              {portal.isPending ? (
                <Spinner data-icon="inline-start" />
              ) : (
                <CreditCardIcon aria-hidden="true" data-icon="inline-start" />
              )}
              {text.manage}
            </Button>
            {current.cancelAtPeriodEnd ? (
              <Button disabled={restore.isPending} onClick={() => restore.mutate()}>
                {format(text.keep, { plan })}
              </Button>
            ) : (
              <ConfirmDialog
                confirm={text.cancel}
                description={text.cancelDescription}
                onConfirm={() => cancel.mutateAsync()}
                title={format(text.cancelTitle, { plan })}
                trigger={<Button variant="outline">{text.cancel}</Button>}
              />
            )}
          </>
        )
      }
      description={text.currentDescription}
      title={text.currentTitle}
    >
      {current ? (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-lg font-medium">{plan}</span>
          <Badge variant="secondary">
            {current.status === "trialing" ? text.trialing : text.active}
          </Badge>
          {current.billingInterval && (
            <Badge variant="outline">
              {current.billingInterval === "year" ? text.yearly : text.monthly}
            </Badge>
          )}
          {end && (
            <span className="text-sm text-muted-foreground">
              {current.cancelAtPeriodEnd
                ? format(text.ending, { date: end })
                : current.status === "trialing" && current.trialEnd
                  ? format(text.trialEnds, { date: dateFormat.format(new Date(current.trialEnd)) })
                  : format(text.renews, { date: end })}
            </span>
          )}
        </div>
      ) : (
        <p className="text-sm text-muted-foreground">{text.noPlan}</p>
      )}
    </SettingsCard>
  );
}

function PlansCard({ client, options }: { client: BillingClient; options: BillingOptions }) {
  const text = useText();
  const { localization } = useAuth();
  const returnUrl = useReturnURL();
  const subscriptions = useSubscriptions(client);
  const current = subscriptions.data?.find(isCurrent);
  const intervals = (["month", "year"] as const).filter((interval) =>
    options.plans.some((plan) => plan.prices[interval] !== undefined),
  );
  const [chosen, setInterval] = React.useState<"month" | "year">(
    current?.billingInterval === "year" ? "year" : "month",
  );
  const interval = intervals.includes(chosen) ? chosen : (intervals[0] ?? "month");
  const upgrade = useAuthMutation(
    (_client, plan: string) =>
      client.subscription.upgrade({
        plan,
        annual: interval === "year",
        subscriptionId: current?.id,
        successUrl: returnUrl(),
        cancelUrl: returnUrl(),
        returnUrl: returnUrl(),
      }),
    { invalidates: [billingKey()] },
  );
  if (subscriptions.isPending) return <Skeleton className="h-64 w-full" />;
  if (subscriptions.error) {
    // A server without the Stripe plugin answers 404 for its endpoints.
    const missing =
      subscriptions.error instanceof AuthClientError && subscriptions.error.status === 404;
    return (
      <SettingsCard description={text.plansDescription} title={text.plansTitle}>
        <p className="text-sm text-muted-foreground" role="alert">
          {missing ? text.unavailable : errorMessage(subscriptions.error, localization)}
        </p>
      </SettingsCard>
    );
  }
  return (
    <SettingsCard
      action={
        intervals.length > 1 && (
          <ToggleGroup
            aria-label={text.interval}
            onValueChange={(value) => {
              const next = value[0];
              if (next === "month" || next === "year") setInterval(next);
            }}
            value={[interval]}
            variant="outline"
          >
            <ToggleGroupItem value="month">{text.monthly}</ToggleGroupItem>
            <ToggleGroupItem value="year">{text.yearly}</ToggleGroupItem>
          </ToggleGroup>
        )
      }
      description={text.plansDescription}
      title={text.plansTitle}
    >
      <ul aria-label={text.plansTitle} className="grid gap-4 sm:grid-cols-2">
        {options.plans
          .filter((plan) => plan.prices[interval] !== undefined)
          .map((plan) => {
            const title = plan.title ?? plan.name;
            const isThis =
              current?.plan.toLowerCase() === plan.name.toLowerCase() &&
              (current.billingInterval === "year") === (interval === "year");
            return (
              <li
                className={`flex flex-col gap-3 rounded-lg border p-4 ${plan.highlighted ? "border-primary" : ""}`}
                key={plan.name}
              >
                <span className="flex items-center justify-between gap-2">
                  <span className="font-medium">{title}</span>
                  {isThis && <Badge variant="secondary">{text.current}</Badge>}
                </span>
                {plan.description && (
                  <span className="text-sm text-muted-foreground">{plan.description}</span>
                )}
                <span>
                  <span className="text-2xl font-semibold">
                    {price(plan.prices[interval]!, plan.currency ?? "USD")}
                  </span>{" "}
                  <span className="text-sm text-muted-foreground">
                    {interval === "year" ? text.perYear : text.perMonth}
                  </span>
                </span>
                {plan.features && (
                  <ul className="grid gap-1 text-sm">
                    {plan.features.map((feature) => (
                      <li className="flex items-start gap-2" key={feature}>
                        <CheckIcon
                          aria-hidden="true"
                          className="mt-0.5 size-4 shrink-0 text-primary"
                        />
                        {feature}
                      </li>
                    ))}
                  </ul>
                )}
                <Button
                  aria-busy={(upgrade.isPending && upgrade.variables === plan.name) || undefined}
                  className="mt-auto"
                  disabled={isThis || upgrade.isPending}
                  onClick={() => upgrade.mutate(plan.name)}
                  variant={plan.highlighted ? "default" : "outline"}
                >
                  {upgrade.isPending && upgrade.variables === plan.name && (
                    <Spinner data-icon="inline-start" />
                  )}
                  {isThis
                    ? text.current
                    : format(current ? text.switchTo : text.choose, { plan: title })}
                </Button>
              </li>
            );
          })}
      </ul>
    </SettingsCard>
  );
}

function TabLabel() {
  return useText().tab;
}

/**
 * Billing, for @better-auth/stripe: a Billing settings tab with the user's plan (renewal,
 * Manage billing in Stripe's portal, cancel at the period's end or keep it), and the plans to
 * choose from, monthly or yearly, through Stripe Checkout. Pass the client created with
 * `stripeClient({ subscription: true })` from @better-auth/stripe/client, and the plans to show:
 * names match the server's `subscription.plans`, which hold the Stripe price IDs.
 */
export function billingPlugin(client: BillingClient, options: BillingOptions) {
  return defineAuthPlugin({
    id: "billing",
    settingsTabs: [{ id: BILLING_TAB, label: <TabLabel /> }],
    settings: [
      {
        tab: BILLING_TAB,
        component: () => <CurrentPlanCard client={client} options={options} />,
      },
      { tab: BILLING_TAB, component: () => <PlansCard client={client} options={options} /> },
    ],
  });
}
