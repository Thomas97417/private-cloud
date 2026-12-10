import { Check, FileText, Link2, Upload } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";

import { cn } from "@/lib/utils";
import { transferExample } from "./transfer-example";
import { TransferPhone } from "./transfer-phone";
import "./transfer-previews.css";

const panel =
  "relative z-20 rounded-[1.15rem] border border-primary/15 bg-card text-card-foreground shadow-[0_16px_44px_-18px_#47258065] dark:shadow-black/40";

const tile =
  "grid place-items-center rounded-2xl border border-primary/15 bg-accent text-primary";

export function UploadPreview() {
  return (
    <>
      <TransferPhone />
      <span className="upload-preview-flight pointer-events-none absolute z-30 grid size-8 place-items-center rounded-lg border border-white/65 bg-[#eee0ff] text-[#542694] shadow-lg shadow-[#452282]/25 sm:size-10">
        <FileText className="size-[52%]" strokeWidth={1.6} />
      </span>
      <div className={cn(panel, "mr-[6%] flex w-[57%] max-w-[17.25rem] items-center gap-2 justify-self-end px-3 py-2.5 sm:gap-3 sm:px-4 sm:py-3")}>
        <span
          data-upload-target=""
          className="grid size-7 shrink-0 place-items-center rounded-lg bg-accent text-primary sm:size-9"
        >
          <Upload className="transfer-preview-pending size-4" strokeWidth={1.65} />
          <FileText className="transfer-preview-confirmed size-4" strokeWidth={1.65} />
        </span>
        <div className="upload-preview-file min-w-0 flex-1">
          <p className="text-xs leading-tight font-semibold [overflow-wrap:anywhere] sm:text-sm">{transferExample.name}</p>
          <p className="mt-0.5 text-xs leading-tight text-muted-foreground">{transferExample.size}</p>
        </div>
        <Check className="transfer-preview-confirmed size-3.5 shrink-0 text-primary sm:size-4" strokeWidth={1.9} />
      </div>
    </>
  );
}

export function SharePreview() {
  return (
    <div className="relative z-20 flex w-[78%] max-w-[21rem] items-center justify-center">
      <div className={cn(panel, "share-preview-link flex min-w-0 flex-1 -rotate-4 items-center gap-2.5 p-2.5 sm:gap-3 sm:p-3.5")}>
        <span className={cn(tile, "size-9 shrink-0 rounded-xl sm:size-10")}>
          <Link2 className="size-4 sm:size-5" strokeWidth={1.65} />
        </span>
        <span className="text-xs leading-snug font-semibold sm:text-sm">Lien de transfert</span>
        <span className="share-preview-link-light pointer-events-none absolute inset-x-3 bottom-1.5 h-px rounded-full bg-primary/75" />
      </div>
      <div className={cn(panel, "share-preview-code -ml-1 shrink-0 rotate-8 rounded-2xl bg-[#fffefa] p-2.5 sm:p-3.5")}>
        <div className="relative">
          <QRCodeSVG
            value="Private Cloud"
            size={80}
            fgColor="#452282"
            bgColor="#fffefa"
            className="share-preview-qr size-[clamp(2.75rem,6vw,5rem)]"
          />
          <span className="share-preview-scan pointer-events-none absolute inset-x-0 h-px bg-[#aa68fc] shadow-[0_0_6px_#a875fb]" />
        </div>
      </div>
    </div>
  );
}
