import { api } from "@private-cloud/backend/convex/_generated/api";
import type { SharedTransfer } from "@private-cloud/backend/shared/transfers";
import { useAction } from "convex/react";
import { Clock3, Download, Files, Loader2 } from "lucide-react";
import { useRef, useState } from "react";

import { AttachmentAction } from "@/components/ui/attachment";
import { Card, CardContent, CardTitle } from "@/components/ui/card";
import { formatExpiry, formatFileSize, transferError } from "@/lib/transfer-format";
import { ArchiveDownload } from "./archive-download";
import { TransferAttachment } from "./transfer-attachment";

interface ReceivedAttachmentsProps {
  transfer: SharedTransfer;
  token: string;
  onUnavailable: () => void;
}

export function ReceivedAttachments({
  transfer,
  token,
  onUnavailable,
}: ReceivedAttachmentsProps) {
  const download = useAction(api.transferDownloads.download);
  const downloadFrame = useRef<HTMLIFrameElement>(null);
  const [downloading, setDownloading] = useState<number>();
  const [error, setError] = useState("");
  const { files, expiresAt } = transfer;
  const multiple = files.length > 1;
  const totalSize = files.reduce((total, file) => total + file.size, 0);

  async function getFile(fileIndex: number) {
    setDownloading(fileIndex);
    setError("");
    try {
      const url = await download({ token, fileIndex });
      if (window.location.hash !== `#${token}`) return;
      if (!url) return onUnavailable();
      // Navigating the top-level page can interrupt an upload in the other tab.
      if (downloadFrame.current) downloadFrame.current.src = url;
    } catch (failure) {
      setError(
        transferError(failure, "Impossible de télécharger le fichier. Réessayez."),
      );
    } finally {
      setDownloading(undefined);
    }
  }

  return (
    <Card className="gap-0 rounded-[1.65rem] py-0 sm:py-0">
      <header className="grid gap-4 border-b bg-linear-to-br from-primary/12 via-primary/5 to-transparent p-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center sm:p-6">
        <div className="flex min-w-0 items-start gap-3.5">
          <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-primary/14 text-primary ring-1 ring-primary/18">
            <Files aria-hidden="true" className="size-5" />
          </span>
          <div className="min-w-0">
            <CardTitle className="text-xl font-semibold tracking-tight">
              Fichiers du transfert
            </CardTitle>
            <p className="mt-1 text-sm text-muted-foreground">
              {files.length} {multiple ? "fichiers" : "fichier"} · {formatFileSize(totalSize)}
            </p>
            <p className="mt-2 flex items-center gap-1.5 text-xs text-muted-foreground">
              <Clock3 aria-hidden="true" className="size-3.5 shrink-0 text-primary" />
              <span>
                Lien valable jusqu’à{" "}
                <time dateTime={new Date(expiresAt).toISOString()}>
                  {formatExpiry(expiresAt)}
                </time>
              </span>
            </p>
          </div>
        </div>
        {multiple && (
          <ArchiveDownload
            token={token}
            onUnavailable={onUnavailable}
            onError={setError}
          />
        )}
      </header>
      <CardContent className="space-y-3 py-4 sm:py-6">
        <iframe
          ref={downloadFrame}
          title="Téléchargement du fichier"
          sandbox="allow-downloads"
          referrerPolicy="no-referrer"
          hidden
        />
        {error && (
          <p
            role="alert"
            className="rounded-lg border border-destructive/25 bg-destructive/10 px-3 py-2.5 text-sm text-destructive"
          >
            {error}
          </p>
        )}
        <ul aria-label="Fichiers disponibles" className="grid gap-2">
          {files.map((file, index) => (
            <li key={index} className="min-w-0">
              <TransferAttachment
                name={file.name}
                description={formatFileSize(file.size)}
                state={downloading === index ? "processing" : "done"}
                wrapName
                action={
                  <AttachmentAction
                    type="button"
                    size="default"
                    variant={multiple ? "outline" : "default"}
                    className="size-10 rounded-lg px-0 sm:w-auto sm:px-3.5"
                    disabled={downloading !== undefined}
                    aria-label={`Télécharger ${file.name}`}
                    onClick={() => void getFile(index)}
                  >
                    {downloading === index ? (
                      <Loader2 aria-hidden="true" className="motion-safe:animate-spin" />
                    ) : (
                      <Download aria-hidden="true" />
                    )}
                    <span className="hidden sm:inline">Télécharger</span>
                  </AttachmentAction>
                }
              />
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}
