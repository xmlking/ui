import type { AnyFieldMeta } from "@tanstack/react-form";
import { CircleHelpIcon } from "lucide-react";
import type * as React from "react";

import {
  Field,
  FieldContent,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "@/registry/ui-sdk/components/ui/field";
import {
  HoverCard,
  HoverCardContent,
  HoverCardTrigger,
} from "@/registry/ui-sdk/components/ui/hover-card";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/registry/ui-sdk/components/ui/tooltip";

import { useFieldContext } from "@/registry/ui-sdk/components/form/context";

/**
 * Class names for each slot of a field.
 *
 * @example
 * <field.TextField label="Port" classNames={{ base: "w-40", label: "sr-only" }} />
 */
export type BaseFieldClassNames = Partial<
  Record<"base" | "label" | "input" | "error" | "description", string>
>;

export type FieldControlProps = {
  label: string;
  description?: React.ReactNode;
  classNames?: BaseFieldClassNames;
  /** A string renders as a tooltip; any other node renders as a hover card. */
  tooltip?: React.ReactNode;
  tooltipSide?: "top" | "right" | "bottom" | "left";
  tooltipAlign?: "start" | "center" | "end";
};

/** An option for choice fields: radio, checkbox group, select, combobox, segmented, toggle. */
export type FieldOption<T extends string = string> = {
  label: string;
  value: T;
  description?: React.ReactNode;
  /** An image URL; fields that support it show it as an avatar before the label. */
  image?: string;
  disabled?: boolean;
};

type BaseFieldProps = FieldControlProps & {
  children: React.ReactNode;
  orientation?: React.ComponentProps<typeof Field>["orientation"];
};

/** A field shows its errors once the user has touched it and it has failed validation. */
export function isFieldInvalid(meta: AnyFieldMeta) {
  return meta.isTouched && !meta.isValid;
}

/**
 * Validators return schema issues (`{ message }`) or plain strings, like
 * `"That slug is taken"`. `FieldError` only reads `message`, so give it objects.
 */
export function toFieldErrors(errors: readonly unknown[]) {
  return errors.map((error) =>
    typeof error === "string"
      ? { message: error }
      : error && typeof error === "object" && "message" in error
        ? { message: String(error.message) }
        : undefined,
  );
}

function FieldHint({
  tooltip,
  side,
  align,
}: {
  tooltip: React.ReactNode;
  side: FieldControlProps["tooltipSide"];
  align: FieldControlProps["tooltipAlign"];
}) {
  const trigger = (
    <button
      aria-label="More information"
      className="inline-flex items-center justify-center text-muted-foreground transition-colors hover:text-foreground"
      type="button"
    />
  );
  const icon = <CircleHelpIcon aria-hidden="true" className="size-4" />;

  if (typeof tooltip === "string") {
    return (
      <Tooltip>
        <TooltipTrigger render={trigger}>{icon}</TooltipTrigger>
        <TooltipContent align={align} side={side}>
          {tooltip}
        </TooltipContent>
      </Tooltip>
    );
  }
  return (
    <HoverCard>
      <HoverCardTrigger render={trigger}>{icon}</HoverCardTrigger>
      <HoverCardContent align={align} className="w-80" side={side}>
        {tooltip}
      </HoverCardContent>
    </HoverCard>
  );
}

function BaseFieldLabel({
  label,
  classNames,
  tooltip,
  tooltipSide = "top",
  tooltipAlign = "center",
}: FieldControlProps) {
  const field = useFieldContext();
  return (
    <FieldLabel className={classNames?.label} htmlFor={field.name}>
      {label}
      {tooltip && <FieldHint align={tooltipAlign} side={tooltipSide} tooltip={tooltip} />}
    </FieldLabel>
  );
}

function BaseFieldMessages({ description, classNames }: FieldControlProps) {
  const field = useFieldContext();
  return (
    <>
      {description && (
        <FieldDescription className={classNames?.description}>{description}</FieldDescription>
      )}
      {isFieldInvalid(field.state.meta) && (
        <FieldError className={classNames?.error} errors={toFieldErrors(field.state.meta.errors)} />
      )}
    </>
  );
}

/** Label, control, description, then errors, stacked. */
export function BaseField({ children, orientation, ...props }: BaseFieldProps) {
  const field = useFieldContext();
  return (
    <Field
      className={props.classNames?.base}
      data-invalid={isFieldInvalid(field.state.meta) || undefined}
      orientation={orientation}
    >
      <BaseFieldLabel {...props} />
      {children}
      <BaseFieldMessages {...props} />
    </Field>
  );
}

/** Control beside its label and messages, for checkboxes and switches. */
export function BaseAltField({
  children,
  orientation = "horizontal",
  controlFirst,
  ...props
}: BaseFieldProps & { controlFirst?: boolean }) {
  const field = useFieldContext();
  const content = (
    <FieldContent>
      <BaseFieldLabel {...props} />
      <BaseFieldMessages {...props} />
    </FieldContent>
  );
  return (
    <Field
      className={props.classNames?.base}
      data-invalid={isFieldInvalid(field.state.meta) || undefined}
      orientation={orientation}
    >
      {controlFirst ? children : content}
      {controlFirst ? content : children}
    </Field>
  );
}
