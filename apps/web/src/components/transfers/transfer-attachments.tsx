import { useId } from "react";

import type { FileProgress, TransferPhase } from "@/hooks/use-transfer-upload";
import { formatFileSize } from "@/lib/transfer-format";
import { TransferAttachment } from "./transfer-attachment";

interface TransferAttachmentsProps {
  files: File[];
  progress: FileProgress[];
  phase: TransferPhase;
}

function attachmentStatus(
  file: File,
  progress: FileProgress,
  phase: TransferPhase,
  current: boolean,
) {
  const size = formatFileSize(file.size);
  if (phase === "ready") return { state: "done", description: size } as const;
  if (phase === "processing")
    return {
      state: "processing",
      description: `Vérification · ${size}`,
    } as const;
  if (progress.uploaded)
    return { state: "done", description: `Envoyé · ${size}` } as const;
  if (!current)
    return { state: "idle", description: `En attente · ${size}` } as const;
  if (phase === "paused")
    return {
      state: "error",
      description: `Envoi interrompu · ${size}`,
    } as const;

  const percent = file.size
    ? ` · ${Math.floor((progress.bytes / file.size) * 100)} %`
    : "";
  return {
    state: "uploading",
    description: `Envoi en cours${percent}`,
  } as const;
}

export function TransferAttachments({
  files,
  progress,
  phase,
}: TransferAttachmentsProps) {
  const heading = useId();
  const current = progress.findIndex((entry) => !entry.uploaded);

  return (
    <div className="space-y-2">
      <h3 id={heading} className="text-sm font-semibold">
        Fichiers du transfert
      </h3>
      <ul aria-labelledby={heading} className="grid gap-2 sm:grid-cols-2">
        {files.map((file, index) => {
          const status = attachmentStatus(
            file,
            progress[index],
            phase,
            index === current,
          );
          return (
            <li key={index} className="min-w-0">
              <TransferAttachment name={file.name} file={file} {...status} />
            </li>
          );
        })}
      </ul>
    </div>
  );
}
