import { normalizeShareCode, SHARE_CODE_LENGTH } from "@private-cloud/backend/shared/share-code";
import { ArrowRight, Download, X } from "lucide-react";
import { useId, useLayoutEffect, useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import { TransferCodeInput } from "./transfer-code-input";
import { TransferEntryCard } from "./transfer-entry-card";

interface ReceiveCodeFormProps {
  token?: string;
  onOpen: (code: string) => void;
  onCancel?: () => void;
}

export function ReceiveCodeForm({ token = "", onOpen, onCancel }: ReceiveCodeFormProps) {
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const inline = Boolean(onCancel);
  const [value, setValue] = useState(() => normalizeShareCode(token)?.replaceAll("-", "") ?? "");
  const [error, setError] = useState(token ? "Ce lien ou ce code est invalide, a expiré ou a été révoqué." : "");

  useLayoutEffect(() => {
    if (!token) input.current?.focus({ preventScroll: true });
  }, [token]);

  const form = (
    <form
      className={inline
        ? "absolute inset-x-0 inset-y-(--receive-inset) grid grid-cols-2 content-center items-center gap-2 px-3 sm:grid-cols-[auto_1fr_auto] sm:gap-3 sm:px-2"
        : "space-y-5"}
      onKeyDown={(event) => {
        if (event.key === "Escape" && !event.nativeEvent.isComposing) onCancel?.();
      }}
      onSubmit={(event) => {
        event.preventDefault();
        const code = normalizeShareCode(value);
        if (code) return onOpen(code);
        setError(value.length < SHARE_CODE_LENGTH
          ? "Saisissez les 16 caractères du code."
          : "Les caractères 0, 1, I, L et O sont exclus.");
        input.current?.focus();
      }}
    >
      <div className={inline ? "absolute inset-x-0 top-full mt-3" : "space-y-1.5"}>
        <Label htmlFor={id} className={inline ? "sr-only" : "justify-center text-xl font-semibold tracking-tight sm:text-2xl"}>
          Code de transfert
        </Label>
        <p
          id={`${id}-hint`}
          className={cn(
            "text-sm",
            inline ? "text-hero-muted" : "text-muted-foreground [@media(height<22rem)]:sr-only",
            inline && error && "sr-only",
          )}
        >
          {inline ? "Saisissez le code ou collez le lien." : "Saisissez les 16 caractères du code ou collez le lien reçu."}
        </p>
      </div>
      <TransferCodeInput
        ref={input}
        id={id}
        value={value}
        invalid={Boolean(error)}
        inline={inline}
        onChange={(next) => {
          setValue(next);
          setError("");
        }}
        onError={setError}
      />
      {onCancel && (
        <Button
          type="button"
          variant="ghost"
          title="Annuler"
          className="rounded-full text-hero-muted hover:bg-hero-action/15 hover:text-hero-foreground focus-visible:ring-hero-accent sm:col-start-1 sm:row-start-1 sm:size-10 sm:px-0"
          onClick={onCancel}
        >
          <X className="size-4.5" aria-hidden="true" />
          <span className="sm:sr-only">Annuler</span>
        </Button>
      )}
      <p
        id={`${id}-error`}
        role="alert"
        className={cn(
          "text-sm empty:hidden",
          inline ? "absolute inset-x-0 top-full mt-3 text-rose-200" : "text-destructive",
        )}
      >
        {error}
      </p>
      <Button
        type="submit"
        size={inline ? "default" : "lg"}
        aria-label="Ouvrir le transfert"
        title={inline ? "Ouvrir le transfert" : undefined}
        className={cn(
          "w-full rounded-full sm:w-auto sm:px-6",
          inline && "bg-hero-action text-hero-action-foreground hover:bg-white focus-visible:ring-hero-accent sm:size-10 sm:px-0",
        )}
      >
        {inline ? <span className="sm:hidden">Ouvrir</span> : "Ouvrir le transfert"}
        <ArrowRight aria-hidden="true" className={inline ? "size-5" : undefined} />
      </Button>
    </form>
  );

  if (inline) return form;
  return (
    <TransferEntryCard icon={<Download strokeWidth={1.65} />}>
      {form}
    </TransferEntryCard>
  );
}
