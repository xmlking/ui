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
  const pluginItems = plugins.flatMap((plugin) =>
    (plugin.userMenuItems ?? []).map((Item, index) => <Item key={`${plugin.id}:${index}`} />),
  );

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label={
          size === "icon"
            ? user
              ? isGuest(user)
                ? text.guest
                : user.name
              : text.account
            : undefined
        }
        className={cn(
          size === "icon"
            ? "rounded-full outline-offset-2"
            : cn(buttonVariants({ variant: "ghost" }), "h-auto gap-2 px-2 py-1.5"),
          className,
        )}
      >
        <UserAvatar />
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
