import {
  FileInput,
  FileInputDropzone,
  FileInputItem,
  FileInputItemRemove,
  FileInputList,
  FileInputTrigger,
  formatFileSize,
} from "@ui-sdk/react/file-input";
import { cn } from "cn";
import { FileIcon, UploadIcon, XIcon } from "lucide-react";
import type * as React from "react";

import { Button } from "@/registry/ui-sdk/components/ui/button";

const FileUpload = FileInput;

/** A drop zone with a prompt and a browse button. Pass children to replace the prompt. */
function FileUploadDropzone({
  className,
  children,
  hint,
  ...props
}: Omit<React.ComponentProps<typeof FileInputDropzone>, "children"> & {
  children?: React.ReactNode;
  /** A line under the prompt, like accepted types and size limits. */
  hint?: React.ReactNode;
}) {
  return (
    <FileInputDropzone
      className={cn(
        "flex flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-input px-4 py-6 text-center text-sm text-muted-foreground transition-colors data-disabled:pointer-events-none data-disabled:opacity-50 data-drag-accept:border-primary data-drag-accept:bg-primary/5 data-drag-reject:border-destructive data-drag-reject:bg-destructive/5 aria-invalid:border-destructive dark:bg-input/30",
        className,
      )}
      {...props}
    >
      {children ?? (
        <>
          <div className="flex size-9 items-center justify-center rounded-full border bg-background">
            <UploadIcon aria-hidden="true" className="size-4" />
          </div>
          <p className="font-medium text-foreground">Drag and drop files here</p>
          {hint && <p className="text-xs">{hint}</p>}
          <FileInputTrigger render={<Button size="sm" variant="outline" />}>
            Browse files
          </FileInputTrigger>
        </>
      )}
    </FileInputDropzone>
  );
}

/** Lists the chosen files with their size and a remove button. Renders nothing when empty. */
function FileUploadList({
  className,
  ...props
}: Omit<React.ComponentProps<typeof FileInputList>, "children">) {
  return (
    <FileInputList
      aria-label="Files"
      className={cn("flex flex-col gap-1.5 empty:hidden", className)}
      {...props}
    >
      <FileInputItem className="flex items-center gap-2 rounded-lg border px-2.5 py-1.5 text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/50">
        {({ file }) => (
          <>
            <FileIcon aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
            <span className="min-w-0 flex-1 truncate">{file.name}</span>
            <span className="shrink-0 text-xs text-muted-foreground tabular-nums">
              {formatFileSize(file.size)}
            </span>
            <FileInputItemRemove
              render={<Button className="-me-1" size="icon-xs" variant="ghost" />}
            >
              <XIcon aria-hidden="true" />
            </FileInputItemRemove>
          </>
        )}
      </FileInputItem>
    </FileInputList>
  );
}

export { FileUpload, FileUploadDropzone, FileUploadList, formatFileSize };
