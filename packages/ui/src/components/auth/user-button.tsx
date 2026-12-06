import { cn } from "cn";
import {
  ChevronsUpDownIcon,
  LogInIcon,
  LogOutIcon,
  SettingsIcon,
  UserPlusIcon,
} from "lucide-react";
import type * as React from "react";

import { buttonVariants } from "@/registry/ui-sdk/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/registry/ui-sdk/components/ui/dropdown-menu";

import { RouterLink } from "@/registry/ui-sdk/components/auth/auth-card";
import { useSignOut } from "@/registry/ui-sdk/components/auth/sign-out";
import { ThemeMenu } from "@/registry/ui-sdk/components/auth/theme-menu";
import { UserAvatar } from "@/registry/ui-sdk/components/auth/user-avatar";
import { isGuest, type User } from "@/registry/ui-sdk/lib/auth/auth-client";
import { useAuth, useLocalization } from "@/registry/ui-sdk/lib/auth/auth-provider";
import { useAuthPaths } from "@/registry/ui-sdk/lib/auth/paths";
import { useSession } from "@/registry/ui-sdk/lib/auth/queries";

function UserSummary({ user }: { user: User }) {
  const { user: text } = useLocalization();
  const guest = isGuest(user);
  return (
    <span className="grid min-w-0 flex-1 text-start text-sm leading-tight">
      <span className="truncate font-medium text-foreground">{guest ? text.guest : user.name}</span>
      {!guest && <span className="truncate text-xs text-muted-foreground">{user.email}</span>}
    </span>
  );
}

/**
 * A count on the UserButton's avatar, for a plugin's `userButtonBadges`. `label` says what it
 * counts, like "2 invitations", for screen readers; it renders nothing at zero.
 */
export function AvatarCount({ count, label }: { count: number; label: string }) {
  if (count <= 0) return null;
  return (
    <span className="absolute -end-1.5 -top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-destructive px-1 text-[10px] leading-none font-semibold text-white tabular-nums ring-2 ring-background">
      <span aria-hidden="true">{count > 99 ? "99+" : count}</span>
      <span className="sr-only">, {label}</span>
    </span>
  );
}

/**
 * The account menu: the signed-in user with Settings and Sign out, or Sign in and Sign up,
 * plus a Theme submenu with `<AuthProvider theme>`.
 * `children` are extra menu items, like `<DropdownMenuItem>`s, placed after Settings and the
 * plugins' items. A guest, from better-auth's anonymous plugin, is offered Sign up instead.
 */
export function UserButton({
  size = "default",
  align = "end",
  className,
  children,
}: {
  /** `icon` shows only the avatar, for a toolbar. */
  size?: "default" | "icon";
  align?: "start" | "center" | "end";
  className?: string;
  children?: React.ReactNode;
}) {
  const { emailAndPassword, plugins } = useAuth();
  const { user: text } = useLocalization();
  const paths = useAuthPaths();
  const session = useSession();
  const signOut = useSignOut();
  const user = session.data?.user;
  const badges = plugins.flatMap((plugin) =>
    (plugin.userButtonBadges ?? []).map((Badge, index) => <Badge key={`${plugin.id}:${index}`} />),
  );
  const notices = plugins.flatMap((plugin) =>
    (plugin.userMenuNotices ?? []).map((Notice, index) => (
      <Notice key={`${plugin.id}:notice:${index}`} />
    )),
  );
  const pluginItems = plugins.flatMap((plugin) =>
    (plugin.userMenuItems ?? []).map((Item, index) => <Item key={`${plugin.id}:${index}`} />),
  );

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        className={cn(
          size === "icon"
            ? "rounded-full outline-offset-2"
            : cn(buttonVariants({ variant: "ghost" }), "h-auto gap-2 px-2 py-1.5"),
          className,
        )}
      >
        {/* Text, not aria-label, names the icon button, so a plugin's count joins its name. */}
        {size === "icon" && (
          <span className="sr-only">
            {user ? (isGuest(user) ? text.guest : user.name) : text.account}
          </span>
        )}
        <span className="relative inline-flex shrink-0">
          {/* The name is in the text; initials read aloud would only repeat it. */}
          <span aria-hidden="true" className="inline-flex">
            <UserAvatar />
          </span>
          {user && badges}
        </span>
        {size === "default" && (
          <>
            {user ? (
              <UserSummary user={user} />
            ) : (
              <span className="flex-1 text-start">{text.account}</span>
            )}
            <ChevronsUpDownIcon
              aria-hidden="true"
              className="ms-auto size-4 text-muted-foreground"
            />
          </>
        )}
      </DropdownMenuTrigger>
      <DropdownMenuContent align={align} className="w-auto min-w-56">
        {user ? (
          <>
            <DropdownMenuGroup>
              <DropdownMenuLabel className="flex items-center gap-2 py-1.5 font-normal">
                <UserAvatar user={user} />
                <UserSummary user={user} />
              </DropdownMenuLabel>
            </DropdownMenuGroup>
            <DropdownMenuSeparator />
            {isGuest(user) ? (
              // A guest keeps their work by signing up; better-auth links it to the new account.
              <DropdownMenuItem render={<RouterLink href={paths.signUp} />}>
                <UserPlusIcon aria-hidden="true" />
                <span className="grid">
                  {text.signUp}
                  <span className="text-xs text-muted-foreground">{text.guestHint}</span>
                </span>
              </DropdownMenuItem>
            ) : (
              <DropdownMenuItem render={<RouterLink href={paths.settings} />}>
                <SettingsIcon aria-hidden="true" />
                {text.settings}
              </DropdownMenuItem>
            )}
            {notices}
            {pluginItems}
            <ThemeMenu />
            {children}
            <DropdownMenuSeparator />
            {/* A promise keeps the item busy and the menu open until sign out finishes. */}
            <DropdownMenuItem onSelect={() => signOut.mutateAsync()}>
              <LogOutIcon aria-hidden="true" />
              {text.signOut}
            </DropdownMenuItem>
          </>
        ) : (
          <>
            <DropdownMenuItem render={<RouterLink href={paths.link(paths.signIn)} />}>
              <LogInIcon aria-hidden="true" />
              {text.signIn}
            </DropdownMenuItem>
            {emailAndPassword.enabled && (
              <DropdownMenuItem render={<RouterLink href={paths.link(paths.signUp)} />}>
                <UserPlusIcon aria-hidden="true" />
                {text.signUp}
              </DropdownMenuItem>
            )}
            <ThemeMenu />
            {children}
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
