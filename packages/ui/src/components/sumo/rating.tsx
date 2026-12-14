import { Rating as RatingPrimitive, RatingItem } from "@ui-sdk/react/rating";
import { cn } from "cn";
import { StarIcon } from "lucide-react";
import type * as React from "react";

const starIcon = <StarIcon aria-hidden="true" />;

/**
 * Star rating. Half stars with `step={0.5}`; `readOnly` to show an average.
 * The icon is painted up to `--rating-fill`, so partial stars render exactly.
 *
 * Stars size with the text (`size` picks sm, base or lg text), and take their color from
 * `--rating-color`: set it on any parent, e.g. `[--rating-color:var(--color-primary)]`.
 */
function Rating({
  className,
  size = "default",
  icon = starIcon,
  ...props
}: Omit<React.ComponentProps<typeof RatingPrimitive>, "children"> & {
  size?: "sm" | "default" | "lg";
  icon?: React.ReactNode;
}) {
  return (
    <RatingPrimitive
      className={cn(
        "group/rating inline-flex items-center gap-[0.1em] text-base outline-none [--rating-color:var(--color-amber-400)] data-disabled:opacity-50 data-[size=lg]:text-lg data-[size=sm]:text-sm",
        className,
      )}
      data-size={size}
      {...props}
    >
      <RatingItem className="relative grid text-muted-foreground/40 transition-colors outline-none group-data-disabled/rating:cursor-not-allowed has-focus-visible:rounded-sm has-focus-visible:ring-3 has-focus-visible:ring-ring/50 data-highlighted:text-(--rating-color)/70 [&_svg]:size-[1.25em]">
        <span className="col-start-1 row-start-1 [&_svg]:fill-current">{icon}</span>
        <span
          aria-hidden="true"
          className="col-start-1 row-start-1 overflow-hidden text-(--rating-color) [&_svg]:fill-current"
          style={{ clipPath: "inset(0 calc(100% - var(--rating-fill, 0) * 100%) 0 0)" }}
        >
          {icon}
        </span>
      </RatingItem>
    </RatingPrimitive>
  );
}

export { Rating };
