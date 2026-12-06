import * as React from "react";

import {
  FileUpload,
  FileUploadDropzone,
  FileUploadList,
} from "@xmlking/ui/components/sumo/file-upload";

export default function FileUploadDemo() {
  const [files, setFiles] = React.useState<readonly File[]>([]);
  return (
    <FileUpload
      accept={["image/*", ".pdf"]}
      className="flex w-full max-w-md flex-col gap-2"
      maxFiles={3}
      maxSize={5_000_000}
      multiple
      onValueChange={(next) => setFiles(next)}
      value={[...files]}
    >
      <FileUploadDropzone hint="Images or PDFs · up to 3 files · 5 MB each" />
      <FileUploadList />
    </FileUpload>
  );
}
