import {
  SegmentedControl as SegmentedControlPrimitive,
  SegmentedControlIndicator,
  SegmentedControlItem as SegmentedControlItemPrimitive,
} from "@ui-sdk/react/segmented-control";
import type { VariantProps } from "class-variance-authority";
import { cn } from "cn";
import * as React from "react";

import { toggleVariants } from "@/registry/ui-sdk/components/ui/toggle";

type Size = VariantProps<typeof toggleVariants>["size"];

const SizeContext = React.createContext<Size>("default");

/**
 * A row of mutually exclusive options with a sliding indicator behind the checked one.
 * Items take their height, padding, radius and type from the project's own Toggle, so the
 * control matches whichever ui-sdk style is installed.
 */
function SegmentedControl({
  className,
  children,
  size = "default",
  ...props
}: Omit<React.ComponentProps<typeof SegmentedControlPrimitive>, "children"> & {
  children?: React.ReactNode;
  size?: Size;
}) {
  return (
    <SegmentedControlPrimitive
      className={cn(
        "relative isolate inline-flex w-fit items-center gap-0.5 rounded-lg bg-muted p-[3px] text-muted-foreground data-disabled:opacity-50 data-[orientation=vertical]:flex-col data-[orientation=vertical]:items-stretch aria-invalid:ring-3 aria-invalid:ring-destructive/20",
        className,
      )}
      {...props}
    >
      <SegmentedControlIndicator className="absolute top-(--segmented-control-indicator-top) left-(--segmented-control-indicator-left) -z-10 h-(--segmented-control-indicator-height) w-(--segmented-control-indicator-width) rounded-md bg-background shadow-xs transition-[top,left,width,height] duration-200 ease-out not-data-visible:hidden data-[activation-direction=none]:transition-none dark:bg-input/50" />
      <SizeContext.Provider value={size}>{children}</SizeContext.Provider>
    </SegmentedControlPrimitive>
  );
}

function SegmentedControlItem({
  className,
  ...props
}: React.ComponentProps<typeof SegmentedControlItemPrimitive>) {
  const size = React.useContext(SizeContext);
  return (
    <SegmentedControlItemPrimitive
      className={cn(
        toggleVariants({ size }),
        // The indicator is the checked state, so the toggle's own hover and pressed fills go.
        "flex-1 bg-transparent hover:bg-transparent data-checked:text-foreground",
        className,
      )}
      {...props}
    />
  );
}

export { SegmentedControl, SegmentedControlItem };
