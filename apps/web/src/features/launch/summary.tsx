import { withForm } from "@xmlking/ui/components/form/use-app-form";

import { addonPrice, seatPrice } from "./options";
import { launchForm } from "./form-options";

const usd = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });

/** A live estimate: subscribes to just the values it prices. */
export const Summary = withForm({
  ...launchForm,
  render: function Render({ form }) {
    return (
      <form.Subscribe
        selector={({ values }) => ({
          name: values.name,
          slug: values.slug,
          plan: values.plan,
          billing: values.billing,
          seats: values.seats ?? 0,
          addons: values.addons,
        })}
      >
        {({ name, slug, plan, billing, seats, addons }) => {
          const perSeat = plan ? (seatPrice[plan] ?? 0) : 0;
          const extras = addons.reduce((sum, addon) => sum + (addonPrice[addon] ?? 0), 0);
          const monthly = (perSeat * seats + extras) * (billing === "yearly" ? 0.8 : 1);
          return (
            <aside className="flex flex-col gap-4 rounded-xl border bg-card p-6 text-card-foreground shadow-xs">
              <div>
                <p className="text-sm text-muted-foreground">Launching</p>
                <p className="truncate font-semibold">{name || "Untitled project"}</p>
                <p className="truncate font-mono text-xs text-muted-foreground">
                  {slug || "your-slug"}.example.app
                </p>
              </div>
              <dl className="grid grid-cols-2 gap-y-1 text-sm">
                <dt className="text-muted-foreground">Plan</dt>
                <dd className="text-right capitalize">{plan ?? "—"}</dd>
                <dt className="text-muted-foreground">Seats</dt>
                <dd className="text-right tabular-nums">{seats}</dd>
                <dt className="text-muted-foreground">Add-ons</dt>
                <dd className="text-right tabular-nums">{usd.format(extras)}</dd>
              </dl>
              <div className="border-t pt-4">
                <p className="text-sm text-muted-foreground">Estimated, per month</p>
                <p className="text-2xl font-semibold tabular-nums">{usd.format(monthly)}</p>
                {billing === "yearly" && (
                  <p className="text-xs text-muted-foreground">Billed yearly, 20% off</p>
                )}
              </div>
            </aside>
          );
        }}
      </form.Subscribe>
    );
  },
});
