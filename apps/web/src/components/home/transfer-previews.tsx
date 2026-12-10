import {
  ArrowDownToLine,
  Check,
  FileText,
  Link2,
  Upload,
} from "lucide-react";
import { QRCodeSVG } from "qrcode.react";

import { cn } from "@/lib/utils";
import "./transfer-previews.css";

const panel =
  "relative z-20 rounded-[1.15rem] border border-primary/15 bg-card text-card-foreground shadow-[0_16px_44px_-18px_#47258065] dark:shadow-black/40";

const tile =
  "grid place-items-center rounded-2xl border border-primary/15 bg-accent text-primary";

function ExampleFile({ upload = false }: { upload?: boolean }) {
  return (
    <div className={cn("flex items-center gap-2.5 rounded-[0.82rem] border bg-background p-2.5 sm:gap-3 sm:p-3", upload && "upload-preview-file")}>
      <span
        data-upload-target={upload ? "" : undefined}
        className="grid size-9 shrink-0 place-items-center rounded-lg bg-accent text-primary"
      >
        <FileText className="size-4" strokeWidth={1.65} />
      </span>
      <div className="min-w-0">
        <p className="truncate text-xs font-semibold sm:text-sm">Carnet de voyage.pdf</p>
        <p className="mt-0.5 text-xs text-muted-foreground">12,8 Mo</p>
      </div>
    </div>
  );
}

export function UploadPreview() {
  return (
    <>
      <div className="absolute top-1/2 left-[23%] w-[22%] max-w-[7rem] -translate-1/2 -rotate-10">
        <img
          src="/images/transfer-iphone.webp"
          alt=""
          width={404}
          height={840}
          loading="lazy"
          decoding="async"
          className="h-auto w-full drop-shadow-[0_15px_19px_#2e164c50] dark:drop-shadow-[0_15px_19px_#0c0619b0]"
        />
        <span data-upload-source="" className="absolute top-[43%] left-[42%] grid size-[38%] -translate-1/2 place-items-center rounded-lg border border-white/65 bg-[#eee0ff] text-[#542694]">
          <FileText className="size-[52%]" strokeWidth={1.6} />
        </span>
        <span
          data-transfer-origin=""
          className="upload-preview-origin absolute top-[46%] left-[72%] size-[24%] -translate-1/2 rounded-full bg-[radial-gradient(circle,#fff6ff_0%,#f1cbff90_24%,transparent_69%)]"
        />
      </div>
      <span className="upload-preview-flight pointer-events-none absolute z-30 grid size-8 place-items-center rounded-lg border border-white/65 bg-[#eee0ff] text-[#542694] shadow-lg shadow-[#452282]/25 sm:size-10">
        <FileText className="size-[52%]" strokeWidth={1.6} />
      </span>
      <div className={cn(panel, "mr-[7%] w-[62%] max-w-[19rem] justify-self-end p-2.5 sm:p-4")}>
        <span className={cn(tile, "absolute -top-4 -right-3 size-10 rotate-12 shadow-lg sm:size-13")}>
          <Upload className="transfer-preview-pending size-4 sm:size-5" strokeWidth={1.6} />
          <Check className="transfer-preview-confirmed size-4 sm:size-5" strokeWidth={1.85} />
        </span>
        <div className="relative rounded-xl border border-dashed border-primary/30 p-2 sm:p-2.5">
          <span className="upload-preview-highlight pointer-events-none absolute -inset-px rounded-[inherit] border border-primary/70" />
          <p className="upload-preview-file mb-2 pl-1 text-xs font-semibold text-primary">Fichier ajouté</p>
          <ExampleFile upload />
        </div>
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

export function DownloadPreview() {
  return (
    <div className={cn(panel, "w-[72%] max-w-[19rem] p-3 sm:p-4")}>
      <span className={cn(tile, "absolute -right-4 -bottom-4 size-12 -rotate-10 bg-primary text-primary-foreground shadow-lg sm:size-14")}>
        <ArrowDownToLine className="transfer-preview-pending download-preview-arrow size-5 sm:size-6" strokeWidth={1.65} />
        <Check className="transfer-preview-confirmed size-5 sm:size-6" strokeWidth={1.85} />
      </span>
      <p className="mb-2.5 grid text-xs font-semibold text-primary sm:mb-3 sm:text-sm">
        <span className="transfer-preview-pending flex items-center gap-2">
          <ArrowDownToLine className="size-4 shrink-0" /> Téléchargement…
        </span>
        <span className="transfer-preview-confirmed flex items-center gap-2">
          <Check className="size-4 shrink-0" /> Téléchargement terminé
        </span>
      </p>
      <ExampleFile />
      <div className="mt-2.5 h-1 overflow-hidden rounded-full bg-primary/12 sm:mt-3">
        <div className="download-preview-fill h-full rounded-full bg-linear-to-r from-primary/45 via-primary/75 to-primary" />
      </div>
    </div>
  );
}
