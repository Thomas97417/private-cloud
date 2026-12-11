import { Check, FileText, Link2, Upload } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";

import { cn } from "@/lib/utils";
import { transferExample } from "./transfer-example";
import { TransferPhone } from "./transfer-phone";
import "./transfer-previews.css";

const panel =
  "rounded-[1.15rem] border border-primary/15 bg-card text-card-foreground shadow-[0_16px_44px_-18px_#47258065] dark:shadow-black/40";

export function UploadPreview() {
  return (
    <div className="relative w-[32%] max-w-[8.25rem] sm:w-[29%]">
      <TransferPhone />
      <div
        className={cn(
          panel,
          "absolute top-3/4 left-1/2 flex w-max max-w-[min(270%,17.25rem)] -translate-1/2 items-center gap-2 px-3 py-2.5 lg:gap-3 lg:px-4 lg:py-3",
        )}
      >
        <span
          data-transfer-target=""
          className="grid size-7 shrink-0 place-items-center rounded-lg bg-accent text-primary lg:size-9"
        >
          <Upload className="upload-preview-pending size-4 [grid-area:1/1]" strokeWidth={1.65} />
          <FileText className="upload-preview-confirmed size-4 [grid-area:1/1]" strokeWidth={1.65} />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-xs leading-tight font-semibold [overflow-wrap:anywhere] lg:text-sm">{transferExample.name}</p>
          <p className="mt-0.5 text-xs leading-tight text-muted-foreground">{transferExample.size}</p>
        </div>
        <Check className="upload-preview-confirmed size-3.5 shrink-0 text-primary lg:size-4" strokeWidth={1.9} />
      </div>
    </div>
  );
}

export function SharePreview() {
  return (
    <div className={cn(panel, "flex w-[91%] max-w-[22rem] items-center gap-3 p-3 sm:gap-4 sm:p-4")}>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <Link2 className="size-4 shrink-0 text-primary sm:size-5" strokeWidth={1.65} />
          <p className="text-xs leading-tight font-semibold sm:text-sm">Lien de transfert</p>
        </div>
        <div className="mt-2 flex items-center gap-2 border-t border-border pt-2">
          <span
            data-transfer-target=""
            className="share-preview-file grid size-6 shrink-0 place-items-center rounded-md bg-accent text-primary sm:size-7"
          >
            <FileText className="size-3.5 sm:size-4" strokeWidth={1.65} />
          </span>
          <p className="text-xs leading-tight text-muted-foreground [overflow-wrap:anywhere]">
            {transferExample.name}
          </p>
        </div>
      </div>
      <div className="shrink-0 rounded-xl border border-primary/15 bg-[#fffefa] p-2 sm:p-2.5">
        <QRCodeSVG
          value="Fugace"
          size={64}
          fgColor="#452282"
          bgColor="#fffefa"
          className="share-preview-qr size-[clamp(2.5rem,5vw,4rem)]"
        />
      </div>
    </div>
  );
}
