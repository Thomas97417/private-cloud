import type { TransferLimits } from "@private-cloud/backend/shared/plans";
import { Plus, Upload } from "lucide-react";
import { useId, useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import { UploadCardContent } from "./upload-card-layout";
import { UploadPlanSummary } from "./upload-plan-summary";

export function FileDropzone({
  limits,
  planName,
  limitsUnavailable,
  disabled,
  error,
  onSelect,
}: {
  limits?: TransferLimits;
  planName?: string;
  limitsUnavailable: boolean;
  disabled: boolean;
  error: string;
  onSelect: (files: File[]) => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  const hint = useId();
  const [dragging, setDragging] = useState(false);

  return (
    <>
      <UploadCardContent
        role="region"
        aria-label="Sélection des fichiers"
        className="flex flex-col p-0 sm:p-0"
      >
        <input
          ref={input}
          type="file"
          multiple
          hidden
          disabled={disabled}
          aria-label="Sélectionner les fichiers à envoyer"
          onChange={(event) => {
            const files = Array.from(event.currentTarget.files ?? []);
            event.currentTarget.value = "";
            if (files.length) onSelect(files);
          }}
        />
        <div
          data-dragging={dragging || undefined}
          className="group relative isolate flex min-h-64 flex-1 flex-col items-center justify-center gap-4 px-4 py-7 text-center transition-colors hover:bg-accent/35 data-dragging:bg-accent sm:py-9"
          onDragOver={(event) => {
            if (!event.dataTransfer.types.includes("Files")) return;
            event.preventDefault();
            event.dataTransfer.dropEffect = disabled ? "none" : "copy";
            if (!disabled) setDragging(true);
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
            if (disabled) return;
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
              {disabled ? "Connexion au compte…" : "L’envoi démarre dès la sélection."}
            </p>
          </div>
          <Button
            type="button"
            size="lg"
            aria-describedby={hint}
            data-upload-focus=""
            disabled={disabled}
            className="mt-1 rounded-full px-5 after:absolute after:inset-0 dark:bg-hero-action dark:text-hero-action-foreground dark:hover:bg-white"
            onClick={() => input.current?.click()}
          >
            <Plus aria-hidden="true" /> Choisir des fichiers
          </Button>
        </div>
        {error && (
          <p
            role="alert"
            className="mx-4 mb-4 shrink-0 rounded-lg border border-destructive/25 bg-destructive/10 px-4 py-3 text-sm text-destructive sm:mx-6"
          >
            {error}
          </p>
        )}
      </UploadCardContent>
      <UploadPlanSummary planName={planName} limits={limits} limitsUnavailable={limitsUnavailable} />
    </>
  );
}
