import {
  ArrowDownToLine,
  Check,
  FileText,
  Link2,
  Upload,
} from "lucide-react";
import { QRCodeSVG } from "qrcode.react";

import { cn } from "@/lib/utils";

const panel =
  "relative z-20 rounded-[1.15rem] border border-primary/15 bg-card text-card-foreground shadow-[0_16px_44px_-18px_#47258065] dark:shadow-black/40";

const tile =
  "grid place-items-center rounded-2xl border border-primary/15 bg-accent text-primary";

function ExampleFile() {
  return (
    <div className="flex items-center gap-2.5 rounded-[0.82rem] border bg-background p-2.5 sm:gap-3 sm:p-3">
      <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-accent text-primary">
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
    <div className={cn(panel, "w-[72%] max-w-[19rem] p-3 sm:p-4")}>
      <span className={cn(tile, "absolute -top-5 -right-4 size-12 rotate-12 shadow-lg sm:size-14")}>
        <Upload className="size-5 sm:size-6" strokeWidth={1.6} />
      </span>
      <div className="rounded-xl border border-dashed border-primary/30 p-2 sm:p-2.5">
        <p className="mb-2 pl-1 text-xs font-semibold text-primary">Fichier ajouté</p>
        <ExampleFile />
      </div>
    </div>
  );
}

export function SharePreview() {
  return (
    <div className="relative z-20 flex w-[78%] max-w-[21rem] items-center justify-center">
      <div className={cn(panel, "flex min-w-0 flex-1 -rotate-4 items-center gap-2.5 p-2.5 sm:gap-3 sm:p-3.5")}>
        <span className={cn(tile, "size-9 shrink-0 rounded-xl sm:size-10")}>
          <Link2 className="size-4 sm:size-5" strokeWidth={1.65} />
        </span>
        <span className="text-xs leading-snug font-semibold sm:text-sm">Lien de transfert</span>
      </div>
      <div className={cn(panel, "-ml-1 shrink-0 rotate-8 rounded-2xl bg-[#fffefa] p-2.5 sm:p-3.5")}>
        <QRCodeSVG
          value="Private Cloud"
          size={80}
          fgColor="#452282"
          bgColor="#fffefa"
          className="size-[clamp(2.75rem,6vw,5rem)]"
        />
      </div>
    </div>
  );
}

export function DownloadPreview() {
  return (
    <div className={cn(panel, "w-[72%] max-w-[19rem] p-3 sm:p-4")}>
      <span className={cn(tile, "absolute -right-4 -bottom-4 size-12 -rotate-10 bg-primary text-primary-foreground shadow-lg sm:size-14")}>
        <ArrowDownToLine className="size-5 sm:size-6" strokeWidth={1.65} />
      </span>
      <p className="mb-2.5 flex items-center gap-2 text-xs font-semibold text-primary sm:mb-3 sm:text-sm">
        <Check className="size-4" /> Téléchargement terminé
      </p>
      <ExampleFile />
    </div>
  );
}
