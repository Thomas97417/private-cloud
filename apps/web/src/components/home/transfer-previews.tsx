import { Check, FileText, Hash, Link2, Upload } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";

import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { transferExample } from "./transfer-example";
import { TransferPhone } from "./transfer-phone";
import "./transfer-previews.css";

const panel =
  "rounded-[1.15rem] border border-primary/15 bg-card text-card-foreground shadow-[0_16px_44px_-18px] shadow-black/40";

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
    <div className="w-[94%] max-w-[25rem] [container-type:inline-size]">
      <Card
        className={cn(
          panel,
          "gap-[4.5cqw] rounded-[5.5cqw] border-primary/25 bg-linear-to-br from-primary/10 to-transparent p-[5cqw] sm:py-[5cqw]",
        )}
      >
        <div className="flex items-center gap-[3cqw] border-b border-primary/15 pb-[4cqw]">
          <span
            data-transfer-target=""
            className="share-preview-file grid size-[10cqw] shrink-0 place-items-center rounded-[2.8cqw] bg-primary/15 text-hero-accent"
          >
            <FileText className="size-[5.5cqw]" strokeWidth={1.65} />
          </span>
          <div className="min-w-0 flex-1 leading-tight">
            <p className="truncate text-[4cqw] font-semibold">{transferExample.name}</p>
            <p className="mt-[0.5cqw] text-[3.3cqw] text-muted-foreground">{transferExample.size}</p>
          </div>
          <Check className="share-preview-confirmed size-[5cqw] text-primary" />
        </div>
        <div className="flex items-center gap-[5cqw]">
          <div className="min-w-0 flex-1 text-[max(0.6875rem,3.8cqw)] leading-tight">
            <p className="flex items-center gap-[1.5cqw] text-[max(0.625rem,3.3cqw)] text-muted-foreground">
              <Link2 className="size-[4cqw] text-primary" /> Lien de partage
            </p>
            <p className="mt-[1cqw] truncate font-medium">{transferExample.link}</p>
            <p className="mt-[4cqw] flex items-center gap-[1.5cqw] text-[max(0.625rem,3.3cqw)] text-muted-foreground">
              <Hash className="size-[4cqw] text-primary" /> Code de transfert
            </p>
            <code className="mt-[1cqw] block font-semibold whitespace-nowrap text-hero-accent uppercase">
              {transferExample.code}
            </code>
          </div>
          <div className="shrink-0 rounded-[3.5cqw] bg-[#fffefa] p-[2.5cqw]">
            <QRCodeSVG
              value={transferExample.qrUrl}
              size={96}
              fgColor="#452282"
              bgColor="#fffefa"
              className="share-preview-qr size-[22cqw]"
            />
          </div>
        </div>
      </Card>
    </div>
  );
}
