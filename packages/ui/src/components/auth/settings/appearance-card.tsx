import { cn } from "cn";
import * as React from "react";

import { Field, FieldContent, FieldLabel, FieldTitle } from "@/registry/ui-sdk/components/ui/field";
import { RadioGroup, RadioGroupItem } from "@/registry/ui-sdk/components/ui/radio-group";

import { SettingsCard } from "@/registry/ui-sdk/components/auth/settings/settings-card";
import { useThemeChoices } from "@/registry/ui-sdk/components/auth/theme-menu";
import {
  type ThemeOptions,
  useAuth,
  useLocalization,
} from "@/registry/ui-sdk/lib/auth/auth-provider";

// A tiny window in each theme's colors; "system" shows both halves.
function Preview({ theme }: { theme: string }) {
  const pane = (dark: boolean) => (
    <div className={cn("flex flex-1 flex-col gap-1 p-1.5", dark ? "bg-zinc-900" : "bg-white")}>
      <div className={cn("h-1.5 w-2/3 rounded-full", dark ? "bg-zinc-600" : "bg-zinc-300")} />
      <div className={cn("h-1.5 w-1/2 rounded-full", dark ? "bg-zinc-700" : "bg-zinc-200")} />
      <div className={cn("mt-auto h-2 w-1/3 rounded-sm", dark ? "bg-zinc-200" : "bg-zinc-800")} />
    </div>
  );
  return (
    <div aria-hidden="true" className="flex h-14 overflow-hidden rounded-md border">
      {theme !== "dark" && pane(false)}
      {theme !== "light" && pane(true)}
    </div>
  );
}

const subscribe = () => () => {};

function Choices({ theme }: { theme: ThemeOptions }) {
  const { theme: text } = useLocalization();
  const choices = useThemeChoices(theme);
  const id = React.useId();
  // Theme providers only know the theme in the browser; a server value would flash.
  const hydrated = React.useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
  return (
    <RadioGroup
      aria-label={text.title}
      className="grid-cols-2 sm:grid-cols-3"
      onValueChange={(value) => theme.setTheme(String(value))}
      value={hydrated ? (theme.theme ?? null) : null}
    >
      {choices.map(({ value, label, Icon }) => (
        <FieldLabel htmlFor={`${id}-${value}`} key={value}>
          <Field orientation="horizontal">
            <FieldContent className="gap-2">
              <span className="flex items-center justify-between gap-2">
                <FieldTitle>
                  <Icon aria-hidden="true" />
                  {label}
                </FieldTitle>
                <RadioGroupItem id={`${id}-${value}`} value={value} />
              </span>
              <Preview theme={value} />
            </FieldContent>
          </Field>
        </FieldLabel>
      ))}
    </RadioGroup>
  );
}

/** Picks the app's theme, on `<AuthProvider theme>`. Renders nothing without it. */
export function AppearanceCard() {
  const { theme } = useAuth();
  const { theme: text } = useLocalization();
  if (!theme) return null;
  return (
    <SettingsCard description={text.description} title={text.title}>
      <Choices theme={theme} />
    </SettingsCard>
  );
}
