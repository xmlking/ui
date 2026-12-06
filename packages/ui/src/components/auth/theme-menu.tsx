import { MonitorIcon, MoonIcon, PaletteIcon, SunIcon } from "lucide-react";
import type * as React from "react";

import {
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
} from "@/registry/ui-sdk/components/ui/dropdown-menu";

import {
  type ThemeOptions,
  useAuth,
  useLocalization,
} from "@/registry/ui-sdk/lib/auth/auth-provider";

const DEFAULT_THEMES = ["system", "light", "dark"];

const ICONS: Record<string, React.ComponentType<{ "aria-hidden"?: boolean | "true" }>> = {
  system: MonitorIcon,
  light: SunIcon,
  dark: MoonIcon,
};

/** The themes to offer, each with its name and icon; custom ones are named as they are. */
export function useThemeChoices(theme: ThemeOptions) {
  const { theme: text } = useLocalization();
  const names: Record<string, string> = text;
  return (theme.themes ?? DEFAULT_THEMES).map((value) => ({
    value,
    label: names[value] ?? value,
    Icon: ICONS[value] ?? PaletteIcon,
  }));
}

/**
 * A Theme submenu for the UserButton, on `<AuthProvider theme>`. Renders nothing without it.
 */
export function ThemeMenu() {
  const { theme } = useAuth();
  const { user: text } = useLocalization();
  if (!theme) return null;
  return <ThemeSubmenu label={text.theme} theme={theme} />;
}

function ThemeSubmenu({ theme, label }: { theme: ThemeOptions; label: string }) {
  const choices = useThemeChoices(theme);
  return (
    <DropdownMenuSub>
      <DropdownMenuSubTrigger>
        <PaletteIcon aria-hidden="true" />
        {label}
      </DropdownMenuSubTrigger>
      <DropdownMenuSubContent>
        <DropdownMenuRadioGroup
          onValueChange={(value) => theme.setTheme(String(value))}
          value={theme.theme ?? null}
        >
          {choices.map(({ value, label: name, Icon }) => (
            <DropdownMenuRadioItem key={value} value={value}>
              <Icon aria-hidden="true" />
              {name}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuSubContent>
    </DropdownMenuSub>
  );
}
