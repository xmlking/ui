import {
  Toast,
  ToastAction,
  ToastClose,
  ToastDescription,
  ToastRegion,
  ToastTitle,
  toast,
} from "@ui-sdk/react/toast";
import { cn } from "cn";
import {
  CircleCheckIcon,
  InfoIcon,
  LoaderCircleIcon,
  OctagonXIcon,
  TriangleAlertIcon,
  XIcon,
} from "lucide-react";
import type * as React from "react";

import { buttonVariants } from "@/registry/ui-sdk/components/ui/button";

const icons = [
  { type: "success", Icon: CircleCheckIcon, className: "group-data-[type=success]/toast:block" },
  { type: "info", Icon: InfoIcon, className: "group-data-[type=info]/toast:block" },
  { type: "warning", Icon: TriangleAlertIcon, className: "group-data-[type=warning]/toast:block" },
  {
    type: "error",
    Icon: OctagonXIcon,
    className: "text-destructive group-data-[type=error]/toast:block",
  },
  {
    type: "loading",
    Icon: LoaderCircleIcon,
    className: "animate-spin group-data-[type=loading]/toast:block",
  },
];

/**
 * Shows the toasts from `toast()`. Render it once, near the app's root. The stack collapses
 * behind the newest toast and fans out on hover or focus; F6 moves focus into it.
 */
export function Toaster({
  className,
  side = "bottom",
  align = "end",
  ...props
}: Omit<React.ComponentProps<typeof ToastRegion>, "children">) {
  return (
    <ToastRegion
      align={align}
      className={cn(
        // --dir points the stack away from the edge the region sits on.
        "group/toaster w-89 max-w-[calc(100vw-2rem)] [--dir:-1] data-[side=top]:[--dir:1]",
        "data-[side=bottom]:mb-4 data-[side=top]:mt-4 data-[align=end]:me-4 data-[align=start]:ms-4",
        "h-(--toast-front-height) data-expanded:h-[calc(var(--toast-stack-height)+(var(--toast-count)-1)*0.75rem)]",
        className,
      )}
      side={side}
      {...props}
    >
      {() => (
        <Toast
          className={cn(
            "group/toast absolute inset-x-0 flex items-center gap-3 overflow-hidden rounded-lg border bg-popover p-4 text-popover-foreground shadow-lg select-none",
            "group-data-[side=bottom]/toaster:bottom-0 group-data-[side=top]/toaster:top-0",
            "z-[calc(100-var(--toast-index))] h-(--toast-height) [--y:calc(var(--dir)*var(--toast-index)*0.75rem)]",
            "[scale:calc(1-var(--toast-index)*0.05)] [translate:var(--toast-swipe-x,0px)_calc(var(--y)+var(--toast-swipe-y,0px))]",
            "transition-[translate,scale,opacity,height] duration-400 motion-reduce:transition-opacity",
            "not-data-front:not-data-expanded:h-(--toast-front-height)",
            "data-expanded:[--y:calc(var(--dir)*(var(--toast-offset)+var(--toast-index)*0.75rem))] data-expanded:[scale:1]",
            "data-starting-style:transition-none data-starting-style:data-front:[--y:calc(var(--dir)*-100%)]",
            "data-ending-style:opacity-0 data-starting-style:not-data-front:opacity-0 data-swiping:transition-none",
          )}
        >
          {icons.map(({ type, Icon, className: iconClass }) => (
            <Icon
              aria-hidden="true"
              className={cn("hidden size-4 shrink-0", iconClass)}
              key={type}
            />
          ))}
          <div className="grid min-w-0 flex-1 gap-1">
            <ToastTitle className="text-sm font-medium" />
            <ToastDescription className="text-sm text-muted-foreground" />
          </div>
          <ToastAction className={buttonVariants({ size: "sm" })} />
          <ToastClose
            aria-label="Close"
            className={buttonVariants({ size: "icon-xs", variant: "ghost" })}
          >
            <XIcon aria-hidden="true" />
          </ToastClose>
        </Toast>
      )}
    </ToastRegion>
  );
}

export { toast };
