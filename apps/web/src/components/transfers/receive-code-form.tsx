import { ArrowRight, X } from "lucide-react";
import { useId } from "react";

import { Button } from "@/components/ui/button";
import { CardContent } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import { TransferCodeInput } from "./transfer-code-input";
import { useTransferCode, type TransferOpenHandler } from "./use-transfer-code";

interface ReceiveCodeFormProps {
  token?: string;
  onOpen: TransferOpenHandler;
  onCancel?: () => void;
}

export function ReceiveCodeForm({ token = "", onOpen, onCancel }: ReceiveCodeFormProps) {
  const id = useId();
  const inline = Boolean(onCancel);
  const { input, value, error, pending, submit, update, showError } = useTransferCode(token, onOpen);

  const form = (
    <form
      className={inline
        ? "absolute inset-x-0 inset-y-(--receive-inset) grid grid-cols-2 content-center items-center gap-2 px-3 sm:grid-cols-[auto_1fr_auto] sm:gap-3 sm:px-2"
        : "space-y-5 text-center sm:space-y-6"}
      onKeyDown={(event) => {
        if (event.key === "Escape" && !event.nativeEvent.isComposing) onCancel?.();
      }}
      onSubmit={(event) => {
        event.preventDefault();
        void submit();
      }}
    >
      <div className={inline ? "absolute inset-x-0 top-full mt-3" : "space-y-1.5"}>
        <Label htmlFor={id} className={inline ? "sr-only" : "justify-center text-xl font-semibold tracking-tight sm:text-2xl"}>
          Code de transfert
        </Label>
        <div className="grid items-center text-sm">
          <p
            id={`${id}-hint`}
            className={cn(
              "col-start-1 row-start-1",
              inline ? "text-hero-muted" : "text-muted-foreground",
              error && "invisible",
            )}
          >
            {inline ? "Saisissez le code ou collez le lien." : "Saisissez les 16 caractères du code ou collez le lien reçu."}
          </p>
          <p
            id={`${id}-error`}
            role="alert"
            className={cn("col-start-1 row-start-1", inline ? "text-rose-200" : "text-destructive")}
          >
            {error}
          </p>
        </div>
      </div>
      <TransferCodeInput
        ref={input}
        id={id}
        value={value}
        invalid={Boolean(error)}
        inline={inline}
        onChange={update}
        onError={showError}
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
      <Button
        type="submit"
        size={inline ? "default" : "lg"}
        aria-disabled={pending}
        aria-busy={pending}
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
  return <CardContent className="mx-auto w-full max-w-96 py-6 sm:max-w-[43rem]">{form}</CardContent>;
}
