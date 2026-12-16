import { ArrowRight } from "lucide-react";
import { useId } from "react";

import { Button } from "@/components/ui/button";
import { CardContent } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import { TransferCodeInput } from "./transfer-code-input";
import { useTransferCode, type TransferOpenHandler } from "./use-transfer-code";

interface ReceiveCodeFormProps {
  token: string;
  onOpen: TransferOpenHandler;
}

export function ReceiveCodeForm({ token, onOpen }: ReceiveCodeFormProps) {
  const id = useId();
  const { input, value, error, pending, submit, update, showError } = useTransferCode(token, onOpen);

  return (
    <CardContent className="mx-auto w-full max-w-96 py-6 sm:max-w-[43rem]">
      <form
        className="space-y-5 text-center sm:space-y-6"
        onSubmit={(event) => {
          event.preventDefault();
          void submit();
        }}
      >
        <div className="space-y-1.5">
          <Label htmlFor={id} className="justify-center text-xl font-semibold tracking-tight sm:text-2xl">
            Code de transfert
          </Label>
          <div className="grid items-center text-sm">
            <p
              id={`${id}-hint`}
              className={cn("col-start-1 row-start-1 text-muted-foreground", error && "invisible")}
            >
              Saisissez les 16 caractères du code ou collez le lien reçu.
            </p>
            <p id={`${id}-error`} role="alert" className="col-start-1 row-start-1 text-destructive">
              {error}
            </p>
          </div>
        </div>
        <TransferCodeInput
          ref={input}
          id={id}
          value={value}
          invalid={Boolean(error)}
          onChange={update}
          onError={showError}
        />
        <Button
          type="submit"
          size="lg"
          aria-disabled={pending}
          aria-busy={pending}
          className="w-full rounded-full sm:w-auto sm:px-6"
        >
          Ouvrir le transfert
          <ArrowRight aria-hidden="true" />
        </Button>
      </form>
    </CardContent>
  );
}
