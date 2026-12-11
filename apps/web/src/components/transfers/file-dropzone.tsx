import type { TransferLimits } from "@private-cloud/backend/shared/plans";
import { TRANSFER_LIFETIME_MS } from "@private-cloud/backend/shared/transfers";
import { Link } from "@tanstack/react-router";
import { ArrowUpRight, Clock3, Files, Plus, Upload } from "lucide-react";
import { useId, useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import { formatFileSize } from "@/lib/transfer-format";

export function FileDropzone({
  limits,
  planName,
  error,
  onSelect,
}: {
  limits: TransferLimits;
  planName: string;
  error: string;
  onSelect: (files: File[]) => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  const hint = useId();
  const [dragging, setDragging] = useState(false);

  return (
    <section
      aria-label="Sélection des fichiers"
      className="overflow-hidden rounded-[1.65rem] border bg-card text-card-foreground shadow-2xl shadow-black/30"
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
      <div
        data-dragging={dragging || undefined}
        className="group relative isolate flex min-h-64 flex-col items-center justify-center gap-4 bg-[radial-gradient(ellipse_at_50%_0%,var(--accent),transparent_78%)] px-4 py-7 text-center transition-colors hover:bg-accent/35 data-dragging:bg-accent sm:min-h-76 sm:py-9"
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
        <span className="grid size-16 place-items-center rounded-[1.25rem] border border-primary/20 bg-card/85 text-primary shadow-lg shadow-primary/10 motion-safe:transition-transform motion-safe:group-hover:-translate-y-0.5 motion-safe:group-data-dragging:-translate-y-1">
          <Upload aria-hidden="true" className="size-7" strokeWidth={1.65} />
        </span>
        <div className="space-y-1">
          <h2 className="text-xl font-semibold tracking-tight sm:text-2xl">
            {dragging ? "Relâchez pour envoyer" : "Déposez vos fichiers ici"}
          </h2>
          <p id={hint} className="text-sm leading-relaxed text-muted-foreground">
            L’envoi démarre dès la sélection.
          </p>
        </div>
        <Button
          type="button"
          size="lg"
          aria-describedby={hint}
          data-upload-focus=""
          className="mt-1 rounded-full px-5 after:absolute after:inset-0 dark:bg-hero-action dark:text-hero-action-foreground dark:hover:bg-white"
          onClick={() => input.current?.click()}
        >
          <Plus aria-hidden="true" /> Choisir des fichiers
        </Button>
      </div>
      {error && (
        <p role="alert" className="mx-4 mb-4 rounded-lg border border-destructive/25 bg-destructive/10 px-4 py-3 text-sm text-destructive sm:mx-6">
          {error}
        </p>
      )}
      <div className="divide-y border-t bg-background/50 px-4 text-xs text-muted-foreground sm:px-6 sm:text-sm">
        <ul className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 py-3">
          <li className="flex items-center gap-2">
            <Files aria-hidden="true" className="size-4 shrink-0 text-primary" />
            {limits.maxFiles} fichiers max. · {formatFileSize(limits.maxBytes)} au total
          </li>
          <li className="flex items-center gap-2">
            <Clock3 aria-hidden="true" className="size-4 shrink-0 text-primary" />
            Lien valable {TRANSFER_LIFETIME_MS / 3_600_000} heures
          </li>
        </ul>
        <div className="flex flex-wrap items-center justify-between gap-x-3">
          <span>Forfait <strong className="font-medium text-card-foreground">{planName}</strong></span>
          <Link to="/pricing" className="inline-flex min-h-11 items-center gap-1.5 rounded-sm font-medium text-primary underline-offset-4 hover:underline">
            Voir les offres <ArrowUpRight aria-hidden="true" className="size-3.5" />
          </Link>
        </div>
      </div>
    </section>
  );
}
