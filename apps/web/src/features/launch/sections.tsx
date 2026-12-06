import { EyeIcon, GlobeIcon, LockIcon } from "lucide-react";
import type * as React from "react";

import { withForm } from "@xmlking/ui/components/form/use-app-form";

import { addons, people, plans, regions, reviewers } from "./options";
import { launchForm } from "./form-options";

function Section({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: React.ReactNode;
}) {
  return (
    <section className="grid gap-6 rounded-xl border bg-card p-6 text-card-foreground shadow-xs md:grid-cols-[14rem_1fr]">
      <header className="space-y-1">
        <h2 className="font-semibold">{title}</h2>
        <p className="text-sm text-muted-foreground">{description}</p>
      </header>
      <div className="flex min-w-0 flex-col gap-6">{children}</div>
    </section>
  );
}

export const BasicsSection = withForm({
  ...launchForm,
  render: function Render({ form }) {
    return (
      <Section description="What you're launching, and where it lives." title="Basics">
        <form.AppField name="source">{(field) => <field.HiddenField />}</form.AppField>
        <div className="grid gap-6 sm:grid-cols-2">
          <form.AppField
            listeners={{
              // Suggest a slug from the name until the user edits the slug.
              onChange: ({ value }) => {
                if (!form.getFieldMeta("slug")?.isDirty) {
                  const slug = value
                    .toLowerCase()
                    .trim()
                    .replaceAll(/[^a-z0-9]+/g, "-");
                  form.setFieldValue("slug", slug.replaceAll(/^-|-$/g, "").slice(0, 30), {
                    dontUpdateMeta: true,
                  });
                }
              },
            }}
            name="name"
          >
            {(field) => <field.TextField label="Project name" placeholder="Acme Storefront" />}
          </form.AppField>
          <form.AppField name="slug">
            {(field) => (
              <field.TextField
                description="Try “acme” to see the server reject it."
                label="Slug"
                tooltip="Your project's URL: <slug>.example.app"
              />
            )}
          </form.AppField>
        </div>
        <form.AppField name="description">
          {(field) => (
            <field.TextareaField
              label="Description"
              maxLength={280}
              placeholder="A storefront for our spring collection."
              showCount
            />
          )}
        </form.AppField>
        <form.AppField name="region">
          {(field) => (
            <field.SelectField label="Region" options={regions} placeholder="Choose a region" />
          )}
        </form.AppField>
      </Section>
    );
  },
});

export const PlanSection = withForm({
  ...launchForm,
  render: function Render({ form }) {
    return (
      <Section description="Pay for what your team uses." title="Plan">
        <form.AppField name="plan">
          {(field) => (
            <field.RadioGroupField
              className="grid gap-3 lg:grid-cols-3"
              label="Plan"
              options={plans}
              variant="card"
            />
          )}
        </form.AppField>
        <div className="grid gap-6 sm:grid-cols-2">
          <form.AppField name="billing">
            {(field) => (
              <field.SegmentedControlField
                label="Billing"
                options={[
                  { label: "Monthly", value: "monthly" },
                  { label: "Yearly · −20%", value: "yearly" },
                ]}
              />
            )}
          </form.AppField>
          <form.AppField name="seats">
            {(field) => <field.NumberField label="Seats" max={500} min={1} />}
          </form.AppField>
        </div>
        <form.AppField name="addons">
          {(field) => (
            <field.CheckboxGroupField
              classNames={{
                base: "[&_[data-slot=checkbox-group]]:grid [&_[data-slot=checkbox-group]]:sm:grid-cols-2",
              }}
              description="Up to three."
              label="Add-ons"
              options={addons}
            />
          )}
        </form.AppField>
      </Section>
    );
  },
});

export const TeamSection = withForm({
  ...launchForm,
  render: function Render({ form }) {
    return (
      <Section description="Who owns it, who reviews it." title="Team">
        <form.AppField name="owner">
          {(field) => <field.ComboboxField clearable label="Owner" options={people} />}
        </form.AppField>
        <form.AppField name="reviewers">
          {(field) => (
            <field.MultiSelectField
              creatable
              description="Pick teammates, or type any email address."
              label="Reviewers"
              maxSelected={4}
              normalizeCreated={(text) => text.trim().toLowerCase()}
              options={reviewers}
              placeholder="Add a reviewer…"
            />
          )}
        </form.AppField>
        <form.AppField name="tags">
          {(field) => (
            <field.TagField
              label="Tags"
              normalizeCreated={(text) => text.trim().toLowerCase().replaceAll(/\s+/g, "-")}
              suggestions={["web", "mobile", "internal", "experiment", "q1"]}
            />
          )}
        </form.AppField>
      </Section>
    );
  },
});

export const ScheduleSection = withForm({
  ...launchForm,
  render: function Render({ form }) {
    return (
      <Section description="When work starts and when it ships." title="Schedule">
        <div className="grid gap-6 sm:grid-cols-2">
          <form.AppField name="kickoff">
            {(field) => <field.DateField label="Kickoff" />}
          </form.AppField>
          <form.AppField name="window">
            {(field) => (
              <field.DateField
                label="Launch window"
                maxDays={30}
                mode="range"
                months={2}
                placeholder="Pick a range"
              />
            )}
          </form.AppField>
        </div>
        <form.AppField name="budget">
          {(field) => (
            <field.SliderField
              description="Spend you're comfortable with before launch."
              formatValue={(value) =>
                Array.isArray(value) ? value.map((n) => usd.format(n)).join(" – ") : value
              }
              label="Budget"
              max={20_000}
              step={500}
            />
          )}
        </form.AppField>
        <form.AppField name="confidence">
          {(field) => (
            <field.RatingField
              description="Half stars count. Nobody's judging."
              label="How confident are you in the date?"
              step={0.5}
            />
          )}
        </form.AppField>
      </Section>
    );
  },
});

export const AccessSection = withForm({
  ...launchForm,
  render: function Render({ form }) {
    return (
      <Section description="Who can see it and how you're told." title="Access">
        <form.AppField name="visibility">
          {(field) => (
            <field.ToggleGroupField
              label="Visibility"
              options={[
                {
                  label: (
                    <>
                      <LockIcon /> Private
                    </>
                  ),
                  value: "private",
                  "aria-label": "Private",
                },
                {
                  label: (
                    <>
                      <EyeIcon /> Internal
                    </>
                  ),
                  value: "internal",
                  "aria-label": "Internal",
                },
                {
                  label: (
                    <>
                      <GlobeIcon /> Public
                    </>
                  ),
                  value: "public",
                  "aria-label": "Public",
                },
              ]}
              variant="outline"
            />
          )}
        </form.AppField>
        <div className="grid gap-4 sm:grid-cols-2">
          <form.AppField name="notifications.email">
            {(field) => <field.SwitchField description="Deploys and incidents." label="Email" />}
          </form.AppField>
          <form.AppField name="notifications.slack">
            {(field) => <field.SwitchField description="Post to #launches." label="Slack" />}
          </form.AppField>
        </div>
        <div className="grid gap-6 sm:grid-cols-2">
          <form.AppField name="deployKey">
            {(field) => <field.PasswordField autoComplete="new-password" label="Deploy key" />}
          </form.AppField>
          <form.AppField name="code">
            {(field) => (
              <field.OTPField description="Any 6 digits work here." label="Verification code" />
            )}
          </form.AppField>
        </div>
        <form.AppField name="attachments">
          {(field) => (
            <field.FileUploadField
              accept={[".pdf", ".md", "image/*"]}
              description="Specs or mockups, kept in your browser for this demo."
              label="Attachments"
              maxFiles={4}
              maxSize={5_000_000}
              multiple
            />
          )}
        </form.AppField>
        <form.AppField name="terms">
          {(field) => (
            <field.CheckboxField
              description="You can archive the project at any time."
              label="I accept the terms of service"
            />
          )}
        </form.AppField>
      </Section>
    );
  },
});

const usd = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
});
