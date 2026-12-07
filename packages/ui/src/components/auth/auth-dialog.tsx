import { AlertDialogClose } from "@ui-sdk/react/alert-dialog";
import { DialogClose } from "@ui-sdk/react/dialog";
import { cn } from "cn";
import { CircleAlertIcon } from "lucide-react";
import { useNavigate, useRouterState } from "@tanstack/react-router";
import * as React from "react";

import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/registry/ui-sdk/components/ui/alert-dialog";
import { Button } from "@/registry/ui-sdk/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/registry/ui-sdk/components/ui/dialog";
import { Spinner } from "@/registry/ui-sdk/components/ui/spinner";

import { useAuth, useLocalization } from "@/registry/ui-sdk/lib/auth/auth-provider";
import { errorMessage } from "@/registry/ui-sdk/lib/auth/errors";
import { useSearchParam } from "@/registry/ui-sdk/lib/auth/paths";

// ui-sdk dialogs render where they're placed, in the top layer: in a table cell they'd take on
// its alignment and no-wrap.
const PLACED_ANYWHERE = "text-start whitespace-normal";

/**
 * A dialog's open state that a link can set too: it's open while the URL has `?param`, like a
 * user-menu item linking to `?create`, whether the page was already showing or not. Closing it
 * takes the param out of the URL, so the link works again.
 */
export function useParamDialog(param: string) {
  const requested = useSearchParam(param) !== null;
  const location = useRouterState({ select: (state) => state.location });
  const navigate = useNavigate();
  const [open, setOpen] = React.useState(false);
  return {
    open: open || requested,
    setOpen: (next: boolean) => {
      setOpen(next);
      if (next || !requested) return;
      const search = new URLSearchParams(location.searchStr);
      search.delete(param);
      const query = search.toString();
      void navigate({
        href: `${location.pathname}${query ? `?${query}` : ""}${location.hash ? `#${location.hash}` : ""}`,
        replace: true,
      });
    },
  };
}

/**
 * A form in a dialog, opened by `trigger`, like "New team". Put the form's fields in
 * `children` and its submit button in `submit`; the dialog stays open while `open` says so,
 * so close it from the form's success. `className` sizes it, like `sm:max-w-lg`.
 */
export function FormDialog({
  trigger,
  title,
  description,
  open,
  onOpenChange,
  submit,
  className,
  children,
}: {
  /** The trigger button, like `<Button variant="outline" />`, and its text. Leave it out to open it from elsewhere, like a menu item. */
  trigger?: React.ReactElement;
  title: React.ReactNode;
  description?: React.ReactNode;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  submit: React.ReactNode;
  className?: string;
  children: React.ReactNode;
}) {
  const { common } = useLocalization();
  return (
    <Dialog onOpenChange={onOpenChange} open={open}>
      {trigger && <DialogTrigger render={trigger} />}
      <DialogContent className={cn(PLACED_ANYWHERE, className)}>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          {description && <DialogDescription>{description}</DialogDescription>}
        </DialogHeader>
        {children}
        <DialogFooter>
          <DialogClose render={<Button type="button" variant="outline" />}>
            {common.cancel}
          </DialogClose>
          {submit}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/**
 * Asks before something that can't be undone, like removing a member. `onConfirm` does it,
 * like a mutation's `mutateAsync` with `toastErrors: false`: the dialog stays open and busy
 * while it runs, closes once it resolves, and shows its error, ready to try again, if it throws. `children` go between the description
 * and the buttons, like a field to type a name into; `ready` keeps Confirm disabled until it's
 * filled in.
 */
export function ConfirmDialog({
  trigger,
  open,
  onOpenChange,
  title,
  description,
  confirm,
  onConfirm,
  onConfirmed,
  destructive = true,
  ready = true,
  children,
}: {
  /** Leave it out, and control it with `open`, to open it from elsewhere, like a menu item. */
  trigger?: React.ReactElement;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  title: React.ReactNode;
  description?: React.ReactNode;
  /** The confirm button's text, like "Remove". */
  confirm: React.ReactNode;
  onConfirm: () => Promise<unknown>;
  /** After the dialog closes on success, like a toast or a page change. */
  onConfirmed?: () => unknown;
  destructive?: boolean;
  ready?: boolean;
  children?: React.ReactNode;
}) {
  const { localization } = useAuth();
  const { common } = useLocalization();
  return (
    <AlertDialog
      onOpenChange={(next, details) => {
        onOpenChange?.(next);
        if (!next && details.reason === "action") void onConfirmed?.();
      }}
      open={open}
    >
      {trigger && <AlertDialogTrigger render={trigger} />}
      <AlertDialogContent className={PLACED_ANYWHERE}>
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          {description && <AlertDialogDescription>{description}</AlertDialogDescription>}
        </AlertDialogHeader>
        {children}
        <AlertDialogClose
          action={async () => {
            await onConfirm();
          }}
          disabled={!ready}
          render={(props, state) => (
            <>
              {state.error !== undefined && state.error !== null && (
                <p className="flex items-center gap-2 text-sm text-destructive" role="alert">
                  <CircleAlertIcon aria-hidden="true" className="size-4 shrink-0" />
                  {errorMessage(state.error, localization)}
                </p>
              )}
              <AlertDialogFooter>
                <AlertDialogClose render={<Button variant="outline" />}>
                  {common.cancel}
                </AlertDialogClose>
                <Button {...props} variant={destructive ? "destructive" : "default"}>
                  {state.pending && <Spinner data-icon="inline-start" />}
                  {confirm}
                </Button>
              </AlertDialogFooter>
            </>
          )}
          value="confirm"
        />
      </AlertDialogContent>
    </AlertDialog>
  );
}
