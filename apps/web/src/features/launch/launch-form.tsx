import { CircleCheckIcon, RocketIcon } from "lucide-react";
import * as React from "react";

import { useAppForm } from "@xmlking/ui/components/form/use-app-form";

import {
  AccessSection,
  BasicsSection,
  PlanSection,
  ScheduleSection,
  TeamSection,
} from "./sections";
import { launchForm } from "./form-options";
import { launchSchema } from "./schema";
import { launchProject } from "./server";
import { Summary } from "./summary";

type Launched = Awaited<ReturnType<typeof launchProject>>;

export function LaunchForm() {
  const [launched, setLaunched] = React.useState<Launched>();
  const [serverError, setServerError] = React.useState<string>();

  const form = useAppForm({
    ...launchForm,
    onSubmit: async ({ value }) => {
      setServerError(undefined);
      try {
        const { attachments, ...rest } = value;
        setLaunched(
          await launchProject({
            data: {
              ...launchSchema.parse(rest),
              attachments: attachments.map(({ name, size }) => ({ name, size })),
            },
          }),
        );
      } catch (error) {
        setServerError(error instanceof Error ? error.message : String(error));
      }
    },
  });

  if (launched) {
    return (
      <div className="mx-auto flex max-w-md flex-col items-center gap-4 rounded-xl border bg-card p-10 text-center shadow-xs">
        <CircleCheckIcon className="size-10 text-emerald-500" />
        <h2 className="text-xl font-semibold">{launched.name} is live</h2>
        <a className="font-mono text-sm underline underline-offset-4" href={launched.url}>
          {launched.url}
        </a>
        <button
          className="text-sm text-muted-foreground hover:text-foreground"
          onClick={() => {
            form.reset();
            setLaunched(undefined);
          }}
          type="button"
        >
          Launch another
        </button>
      </div>
    );
  }

  return (
    <form.AppForm>
      <form.FormWrapper>
        <div className="grid items-start gap-6 lg:grid-cols-[1fr_18rem]">
          <div className="flex min-w-0 flex-col gap-6">
            <BasicsSection form={form} />
            <PlanSection form={form} />
            <TeamSection form={form} />
            <ScheduleSection form={form} />
            <AccessSection form={form} />
          </div>
          <div className="flex flex-col gap-4 lg:sticky lg:top-6">
            <Summary form={form} />
            <form.FormErrors title="Before you launch" />
            {serverError && (
              <p className="text-sm text-destructive" role="alert">
                {serverError}
              </p>
            )}
            <form.SubmitButton size="lg">
              <RocketIcon data-icon="inline-start" />
              Launch project
            </form.SubmitButton>
            <form.ResetButton>Start over</form.ResetButton>
          </div>
        </div>
      </form.FormWrapper>
    </form.AppForm>
  );
}
