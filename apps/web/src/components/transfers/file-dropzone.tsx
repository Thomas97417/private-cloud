import { Upload } from "lucide-react";
import { useRef, useState } from "react";

import { cn } from "@/lib/utils";

export function FileDropzone({ onSelect }: { onSelect: (files: File[]) => void }) {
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
          "flex w-full cursor-pointer flex-col items-center gap-3 rounded-xl border border-dashed border-input bg-muted/40 px-4 py-9 text-center transition-colors hover:border-primary hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
          dragging && "border-primary bg-primary/10",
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
        <span className="pointer-events-none grid size-11 place-items-center rounded-xl bg-primary text-primary-foreground">
          <Upload aria-hidden="true" className="size-5" />
        </span>
        <span className="pointer-events-none">
          <span className="block text-sm font-semibold">Choisir des fichiers</span>
          <span className="mt-1 block text-xs text-muted-foreground">ou les déposer ici</span>
        </span>
      </button>
    </>
  );
}
