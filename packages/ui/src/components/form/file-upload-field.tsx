import { cn } from "cn";
import * as React from "react";

import { FieldError } from "@/registry/ui-sdk/components/ui/field";
import {
  FileUpload,
  FileUploadDropzone,
  FileUploadList,
  formatFileSize,
} from "@/registry/ui-sdk/components/sumo/file-upload";

import {
  BaseField,
  type FieldControlProps,
  isFieldInvalid,
} from "@/registry/ui-sdk/components/form/base-field";
import { useFieldContext } from "@/registry/ui-sdk/components/form/context";

type FileUploadFieldProps = FieldControlProps &
  Pick<
    React.ComponentProps<typeof FileUpload>,
    "accept" | "maxFiles" | "maxSize" | "minSize" | "multiple" | "disabled" | "validate"
  > & {
    /** Under the prompt. Defaults to a summary of `accept`, `maxFiles` and `maxSize`. */
    hint?: React.ReactNode;
  };

const reasonText: Record<string, string> = {
  "file-type": "isn't an accepted type",
  "file-too-large": "is too large",
  "file-too-small": "is too small",
  "too-many-files": "is over the file limit",
};

function defaultHint({
  accept,
  maxFiles,
  maxSize,
}: Pick<FileUploadFieldProps, "accept" | "maxFiles" | "maxSize">) {
  const parts = [
    accept && (Array.isArray(accept) ? accept.join(", ") : accept),
    maxFiles && `up to ${maxFiles} files`,
    maxSize && `${formatFileSize(maxSize)} each`,
  ].filter(Boolean);
  return parts.length > 0 ? parts.join(" · ") : undefined;
}

/**
 * Picks files by drop, paste or browsing. The value is a `File[]` (empty when none),
 * so validate it with `z.array(z.file())`.
 */
export function FileUploadField({
  label,
  description,
  classNames,
  tooltip,
  tooltipSide,
  tooltipAlign,
  hint,
  ...props
}: FileUploadFieldProps) {
  const field = useFieldContext<File[] | undefined>();
  const [rejected, setRejected] = React.useState<string[]>([]);
  return (
    <BaseField
      classNames={classNames}
      description={description}
      label={label}
      tooltip={tooltip}
      tooltipAlign={tooltipAlign}
      tooltipSide={tooltipSide}
    >
      <FileUpload
        className={cn("flex flex-col gap-2", classNames?.input)}
        name={field.name}
        onReject={(files) =>
          setRejected(
            files.map(
              ({ file, reasons }) =>
                `${file.name} ${reasons.map((reason) => reasonText[reason] ?? reason).join(", ")}.`,
            ),
          )
        }
        onValueChange={(files) => {
          setRejected([]);
          field.handleChange([...files]);
          field.handleBlur();
        }}
        value={field.state.value ?? []}
        {...props}
      >
        <FileUploadDropzone
          aria-invalid={isFieldInvalid(field.state.meta) || undefined}
          hint={hint ?? defaultHint(props)}
          id={field.name}
        />
        {rejected.length > 0 && <FieldError errors={rejected.map((message) => ({ message }))} />}
        <FileUploadList />
      </FileUpload>
    </BaseField>
  );
}
