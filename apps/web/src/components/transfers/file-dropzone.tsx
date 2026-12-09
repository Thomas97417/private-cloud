import { FilePlus2 } from "lucide-react";
import { useRef, useState } from "react";

import { cn } from "@/lib/utils";

export function FileDropzone({
  onSelect,
  hasFiles,
}: {
  onSelect: (files: File[]) => void;
  hasFiles: boolean;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);

  return (
    <>
      <input
        ref={input}
        type="file"
        multiple
        hidden
        aria-label="Choisir des fichiers"
        onChange={(event) => {
          onSelect(Array.from(event.currentTarget.files ?? []));
          event.currentTarget.value = "";
        }}
      />
      <button
        type="button"
        className={cn(
          "group flex w-full cursor-pointer flex-col items-center justify-center gap-4 rounded-xl border border-dashed border-primary/45 bg-accent/40 px-4 py-6 text-center transition-colors hover:border-primary hover:bg-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
          !hasFiles && "min-h-54 sm:min-h-65",
          hasFiles && "flex-row gap-3 text-left",
          dragging && "border-primary bg-accent",
        )}
        onClick={() => input.current?.click()}
        onDragOver={(event) => {
          event.preventDefault();
          event.dataTransfer.dropEffect = "copy";
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(event) => {
          event.preventDefault();
          setDragging(false);
          onSelect(Array.from(event.dataTransfer.files));
        }}
      >
        <span
          className={cn(
            "pointer-events-none grid shrink-0 place-items-center rounded-xl border border-primary/14 bg-card text-primary shadow-sm transition-transform motion-safe:group-hover:-translate-y-0.5",
            hasFiles ? "size-9" : "size-14",
          )}
        >
          <FilePlus2
            aria-hidden="true"
            className={hasFiles ? "size-4.5" : "size-6"}
            strokeWidth={1.7}
          />
        </span>
        <span className="pointer-events-none">
          <span
            className={cn(
              "block font-semibold tracking-tight",
              hasFiles ? "text-sm" : "text-lg",
            )}
          >
            {hasFiles ? "Ajouter des fichiers" : "Choisir des fichiers"}
          </span>
          <span className="mt-1 block text-sm text-muted-foreground">
            ou les déposer ici
          </span>
        </span>
      </button>
    </>
  );
}
