import { api } from "@private-cloud/backend/convex/_generated/api";
import type { Id } from "@private-cloud/backend/convex/_generated/dataModel";
import { canPreviewTransferImage } from "@private-cloud/backend/shared/transfer-preview";
import type { TransferFile } from "@private-cloud/backend/shared/transfers";
import { useAction } from "convex/react";
import { Loader2 } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import { formatFileSize } from "@/lib/transfer-format";
import { cn } from "@/lib/utils";
import { TransferAttachment } from "./transfer-attachment";

export function ActiveTransferFiles({
  transferId,
  files,
  onRetry,
}: {
  transferId: Id<"transfers">;
  files: TransferFile[] | null | undefined;
  onRetry: () => void;
}) {
  const heading = useId();
  const list = useRef<HTMLUListElement>(null);

  useEffect(() => {
    list.current?.firstElementChild?.scrollIntoView({ block: "nearest" });
  }, [files]);

  return (
    <section aria-labelledby={heading} className="space-y-2">
      <h3 id={heading} className="px-0.5 text-sm font-semibold tracking-tight">
        Fichiers du transfert
      </h3>
      {files === undefined ? (
        <p role="status" className="flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2 aria-hidden="true" className="size-4 motion-safe:animate-spin" />
          Chargement des fichiers…
        </p>
      ) : files === null ? (
        <div className="space-y-2">
          <p role="alert" className="text-sm text-destructive">
            Impossible de récupérer les fichiers.
          </p>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onRetry}
          >
            Réessayer
          </Button>
        </div>
      ) : (
        <ul ref={list} aria-labelledby={heading} className="grid gap-1.5">
          {files.map((file, index) => (
            <SentFileAttachment key={index} file={file} index={index} transferId={transferId} />
          ))}
        </ul>
      )}
    </section>
  );
}

function SentFileAttachment({
  file,
  index,
  transferId,
}: {
  file: TransferFile;
  index: number;
  transferId: Id<"transfers">;
}) {
  const preview = useAction(api.transferDownloads.preview);
  const item = useRef<HTMLLIElement>(null);
  const [previewUrl, setPreviewUrl] = useState<string>();

  useEffect(() => {
    const element = item.current;
    if (!element || !canPreviewTransferImage(file)) return;
    let active = true;
    const observer = new IntersectionObserver(([entry]) => {
      if (!active || !entry.isIntersecting) return;
      observer.disconnect();
      void preview({ transferId, fileIndex: index }).then(
        (url) => {
          if (active && url) setPreviewUrl(url);
        },
        () => {},
      );
    });
    observer.observe(element);
    return () => {
      active = false;
      observer.disconnect();
    };
  }, [preview, file, index, transferId]);

  return (
    <li ref={item} className="min-w-0">
      <TransferAttachment
        name={file.name}
        description={formatFileSize(file.size)}
        size="sm"
        wrapName
        className={cn(
          "rounded-lg border-0 bg-card/85 py-1.5",
          "[&_[data-slot=attachment-title]]:line-clamp-2 [&_[data-slot=attachment-title]]:text-[0.82rem] [&_[data-slot=attachment-title]]:leading-tight",
          "@min-[22rem]:[&_[data-slot=attachment-content]]:grid @min-[22rem]:[&_[data-slot=attachment-content]]:grid-cols-[minmax(0,1fr)_auto] @min-[22rem]:[&_[data-slot=attachment-content]]:items-center @min-[22rem]:[&_[data-slot=attachment-content]]:gap-2",
          "@min-[22rem]:[&_[data-slot=attachment-description]]:mt-0 [&_[data-slot=attachment-description]]:tabular-nums",
        )}
        previewUrl={previewUrl}
      />
    </li>
  );
}
