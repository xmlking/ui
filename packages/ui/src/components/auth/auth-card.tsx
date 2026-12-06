import { useNavigate } from "@tanstack/react-router";
import { cn } from "cn";
import * as React from "react";

import { Button, buttonVariants } from "@/registry/ui-sdk/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/registry/ui-sdk/components/ui/card";
import { Spinner } from "@/registry/ui-sdk/components/ui/spinner";

import { LastUsedBadge } from "@/registry/ui-sdk/components/auth/last-used-badge";

/** The frame of every auth view: a titled card with an optional footer for links. */
export function AuthCard({
  title,
  description,
  footer,
  className,
  children,
}: {
  title: React.ReactNode;
  description?: React.ReactNode;
  footer?: React.ReactNode;
  className?: string;
  children?: React.ReactNode;
}) {
  return (
    <Card className={cn("w-full max-w-sm", className)}>
      <CardHeader>
        <CardTitle aria-level={1} className="text-xl" role="heading">
          {title}
        </CardTitle>
        {description && <CardDescription>{description}</CardDescription>}
      </CardHeader>
      {children && <CardContent className="flex flex-col gap-6">{children}</CardContent>}
      {footer && (
        <CardFooter className="flex-col gap-2 text-center text-muted-foreground">
          {footer}
        </CardFooter>
      )}
    </Card>
  );
}

/**
 * An `<a>` that navigates with the router. Its `href` is a plain path, so it needs no place in
 * the app's typed route tree; modified clicks, like Cmd-click, still open a new tab.
 */
export function RouterLink({
  href,
  onClick,
  ...props
}: React.ComponentProps<"a"> & { href: string }) {
  const navigate = useNavigate();
  return (
    <a
      href={href}
      onClick={(event) => {
        onClick?.(event);
        const modified = event.metaKey || event.ctrlKey || event.shiftKey || event.altKey;
        if (event.defaultPrevented || event.button !== 0 || modified || props.target) return;
        event.preventDefault();
        void navigate({ href });
      }}
      {...props}
    />
  );
}

/** A text link between auth views. */
export function AuthLink({ className, ...props }: React.ComponentProps<typeof RouterLink>) {
  return (
    <RouterLink
      className={cn("font-medium text-foreground underline-offset-4 hover:underline", className)}
      {...props}
    />
  );
}

/** Sends the browser to `href` once rendered, replacing the current entry. */
export function RouterRedirect({ href }: { href: string }) {
  const navigate = useNavigate();
  const navigated = React.useRef(false);
  React.useEffect(() => {
    // While the navigation is pending this still renders, with an `href` built from the new
    // location; following that would redirect again, nesting `?redirect=` without end.
    if (navigated.current) return;
    navigated.current = true;
    void navigate({ href, replace: true });
  }, [href, navigate]);
  return null;
}

/** A line of text and a "Sign up"-style link, for the card footer. */
export function AuthPrompt({
  children,
  href,
  link,
}: {
  children: React.ReactNode;
  href: string;
  link: React.ReactNode;
}) {
  return (
    <p>
      {children} <AuthLink href={href}>{link}</AuthLink>
    </p>
  );
}

/** A sign-in method that opens its own view, like "Email me a sign-in link". */
export function AuthMethodLink({
  href,
  icon,
  method,
  children,
}: {
  href: string;
  icon: React.ReactNode;
  /** better-auth's name for the method, like `"magic-link"`, for the "Last used" badge. */
  method?: string;
  children: React.ReactNode;
}) {
  return (
    <RouterLink
      className={cn(buttonVariants({ variant: "outline" }), "relative w-full")}
      href={href}
    >
      {icon}
      {children}
      {method && <LastUsedBadge method={method} />}
    </RouterLink>
  );
}

/** Sends an email again, once `remaining` counts down to 0. */
export function ResendButton({
  remaining,
  pending,
  onClick,
  label,
  labelIn,
}: {
  remaining: number;
  pending: boolean;
  onClick: () => void;
  label: string;
  /** Shown while counting down, like "Send again in 30s". */
  labelIn: string;
}) {
  return (
    <Button
      aria-busy={pending || undefined}
      disabled={pending || remaining > 0}
      onClick={onClick}
      type="button"
      variant="outline"
    >
      {pending && <Spinner data-icon="inline-start" />}
      {remaining > 0 ? labelIn : label}
    </Button>
  );
}
