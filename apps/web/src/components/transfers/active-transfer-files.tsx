import { api } from "@private-cloud/backend/convex/_generated/api";
import type { TransferFile } from "@private-cloud/backend/shared/transfers";
import { useAction } from "convex/react";
import { Loader2 } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import { formatFileSize } from "@/lib/transfer-format";
import { canPreviewTransferImage } from "@/lib/transfer-preview";
import { TransferAttachment } from "./transfer-attachment";

export function ActiveTransferFiles({ token }: { token: string }) {
  const open = useAction(api.transferDownloads.open);
  const heading = useId();
  const list = useRef<HTMLUListElement>(null);
  const [files, setFiles] = useState<TransferFile[] | null>();
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    let active = true;
    void open({ token }).then(
      (transfer) => {
        if (active) setFiles(transfer?.files ?? null);
      },
      () => {
        if (active) setFiles(null);
      },
    );
    return () => {
      active = false;
    };
  }, [open, retry, token]);

  useEffect(() => {
    list.current?.firstElementChild?.scrollIntoView({ block: "nearest" });
  }, [files]);

  return (
    <section aria-labelledby={heading} className="space-y-2 border-t pt-2.5">
      <h3 id={heading} className="text-sm font-semibold">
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
            onClick={() => {
              setFiles(undefined);
              setRetry((value) => value + 1);
            }}
          >
            Réessayer
          </Button>
        </div>
      ) : (
        <ul ref={list} aria-labelledby={heading} className="grid gap-2 @min-[22rem]:grid-cols-2">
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
  const download = useAction(api.transferDownloads.download);
  const item = useRef<HTMLLIElement>(null);
  const [previewUrl, setPreviewUrl] = useState<string>();

  useEffect(() => {
    const element = item.current;
    if (!element || !canPreviewTransferImage(file)) return;
    let active = true;
    const observer = new IntersectionObserver(([entry]) => {
      if (!active || !entry.isIntersecting) return;
      observer.disconnect();
      void download({ token, fileIndex: index }).then(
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
  }, [download, file, index, token]);

  return (
    <li ref={item} className="min-w-0">
      <TransferAttachment
        name={file.name}
        description={formatFileSize(file.size)}
        size="sm"
        previewUrl={previewUrl}
      />
    </li>
  );
}
