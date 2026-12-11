import type { TransferLimits } from "@private-cloud/backend/shared/plans";
import { TRANSFER_LIFETIME_MS } from "@private-cloud/backend/shared/transfers";
import { Clock3, Files, Plus, Upload } from "lucide-react";
import { useId, useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import { formatFileSize } from "@/lib/transfer-format";
import { cn } from "@/lib/utils";

export function FileDropzone({
  limits,
  onSelect,
}: {
  limits: TransferLimits;
  onSelect: (files: File[]) => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  const hint = useId();
  const [dragging, setDragging] = useState(false);

  return (
    <section
      aria-label="Sélection des fichiers"
      className="overflow-hidden rounded-[1.65rem] border bg-card"
    >
      <input
        ref={input}
        type="file"
        multiple
        hidden
        aria-label="Sélectionner les fichiers à envoyer"
        onChange={(event) => {
          const files = Array.from(event.currentTarget.files ?? []);
          event.currentTarget.value = "";
          if (files.length) onSelect(files);
        }}
      />
      <div className="p-3 sm:p-4">
        <div
          className={cn(
            "group relative isolate flex min-h-69 w-full flex-col items-center justify-center gap-4 overflow-hidden rounded-xl border border-dashed border-primary/40 bg-[radial-gradient(ellipse_at_center,var(--accent),transparent_85%)] px-4 py-8 text-center transition-colors hover:border-primary hover:bg-accent/70 sm:min-h-78",
            dragging && "border-primary bg-accent",
          )}
          onDragOver={(event) => {
            if (!event.dataTransfer.types.includes("Files")) return;
            event.preventDefault();
            event.dataTransfer.dropEffect = "copy";
            setDragging(true);
          }}
          onDragLeave={(event) => {
            if (
              event.relatedTarget instanceof Node &&
              event.currentTarget.contains(event.relatedTarget)
            )
              return;
            setDragging(false);
          }}
          onDrop={(event) => {
            event.preventDefault();
            setDragging(false);
            const files = Array.from(event.dataTransfer.files);
            if (files.length) onSelect(files);
          }}
        >
          <img
            src="/images/transfer-ribbon.webp"
            alt=""
            width={1600}
            height={534}
            className="pointer-events-none absolute -left-[14%] top-6 -z-10 h-40 w-[128%] max-w-none -rotate-8 object-fill opacity-19 dark:opacity-30 sm:top-5 sm:h-48"
          />
          <span className="grid size-15 place-items-center rounded-2xl border border-primary/20 bg-card text-primary shadow-md transition-transform motion-safe:group-hover:-translate-y-0.5">
            <Upload aria-hidden="true" className="size-6" strokeWidth={1.75} />
          </span>
          <div className="space-y-1">
            <h2 className="text-xl font-semibold tracking-tight sm:text-2xl">
              {dragging ? "Relâchez pour envoyer" : "Déposez vos fichiers ici"}
            </h2>
            <p
              id={hint}
              className="text-sm leading-relaxed text-muted-foreground"
            >
              L’envoi démarre dès la sélection.
            </p>
          </div>
          <Button
            type="button"
            aria-describedby={hint}
            data-upload-focus=""
            className="mt-1 after:absolute after:inset-0"
            onClick={() => input.current?.click()}
          >
            <Plus aria-hidden="true" /> Choisir des fichiers
          </Button>
        </div>
      </div>
      <div className="flex flex-wrap justify-between gap-x-4 gap-y-2 border-t px-4 py-3.5 text-xs text-muted-foreground sm:px-5 sm:text-sm">
        <span className="flex items-center gap-2">
          <Files aria-hidden="true" className="size-4 shrink-0 text-primary" />
          {limits.maxFiles} fichiers max. · {formatFileSize(limits.maxBytes)} au total
        </span>
        <span className="flex items-center gap-2">
          <Clock3 aria-hidden="true" className="size-4 shrink-0 text-primary" />
          Lien valable {TRANSFER_LIFETIME_MS / 3_600_000} heures
        </span>
      </div>
    </section>
  );
}
