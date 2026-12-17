import { canPreviewTransferImage } from "@private-cloud/backend/shared/transfer-preview";
import type { TransferFile } from "@private-cloud/backend/shared/transfers";
import { Loader2 } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import { formatFileSize } from "@/lib/transfer-format";
import { cn } from "@/lib/utils";
import { TransferAttachment } from "./transfer-attachment";

export function ActiveTransferFiles({
  token,
  files,
  onRetry,
}: {
  token: string;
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
            <SentFileAttachment key={index} file={file} index={index} token={token} />
          ))}
        </ul>
      )}
    </section>
  );
}

function SentFileAttachment({
  file,
  index,
  token,
}: {
  file: TransferFile;
  index: number;
  token: string;
}) {
  const item = useRef<HTMLLIElement>(null);
  const [previewUrl, setPreviewUrl] = useState<string>();

  useEffect(() => {
    const element = item.current;
    if (!element || !canPreviewTransferImage(file)) return;
    const controller = new AbortController();
    let url: string | undefined;
    const observer = new IntersectionObserver(([entry]) => {
      if (controller.signal.aborted || !entry.isIntersecting) return;
      observer.disconnect();
      void fetch("/api/transfers/file", {
        method: "POST",
        body: new URLSearchParams({ token, fileIndex: String(index), preview: "1" }),
        signal: controller.signal,
      }).then(async (response) => {
        if (!response.ok || Number(response.headers.get("Content-Length")) !== file.size) return;
        const blob = await response.blob();
        if (controller.signal.aborted) return;
        url = URL.createObjectURL(blob);
        setPreviewUrl(url);
      }).catch(() => { /* An unavailable preview keeps the file icon. */ });
    });
    observer.observe(element);
    return () => {
      controller.abort();
      if (url) URL.revokeObjectURL(url);
      observer.disconnect();
    };
  }, [file, index, token]);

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
