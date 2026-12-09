import type { TransferFile } from "@private-cloud/backend/shared/transfers";
import { FileIcon } from "lucide-react";
import type { ReactNode } from "react";

import { formatFileSize } from "@/lib/transfer-format";

export function FileRow({
  file,
  children,
}: {
  file: TransferFile;
  children?: ReactNode;
}) {
  return (
    <div className="flex items-center gap-3 px-3 py-3 sm:px-4">
      <div className="grid size-9 shrink-0 place-items-center rounded-md bg-accent">
        <FileIcon
          aria-hidden="true"
          className="size-4 text-accent-foreground"
        />
      </div>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium" title={file.name}>
          {file.name}
        </p>
        <p className="mt-0.5 text-xs tabular-nums text-muted-foreground">
          {formatFileSize(file.size)}
        </p>
      </div>
      {children}
    </div>
  );
}
