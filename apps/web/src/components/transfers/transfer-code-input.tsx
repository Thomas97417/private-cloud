import {
  normalizeShareCode,
  SHARE_CODE_GROUP_SIZE,
  SHARE_CODE_LENGTH,
} from "@private-cloud/backend/shared/share-code";
import { REGEXP_ONLY_DIGITS_AND_CHARS } from "input-otp";
import type { Ref } from "react";

import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp";
import { cn } from "@/lib/utils";

interface TransferCodeInputProps {
  ref: Ref<HTMLInputElement>;
  id: string;
  value: string;
  invalid: boolean;
  onChange: (value: string) => void;
  onError: (message: string) => void;
  inline: boolean;
}

export function TransferCodeInput({
  ref, id, value, invalid, onChange, onError, inline,
}: TransferCodeInputProps) {
  return (
    <InputOTP
      id={id}
      ref={ref}
      value={value}
      onChange={onChange}
      maxLength={SHARE_CODE_LENGTH}
      pattern={REGEXP_ONLY_DIGITS_AND_CHARS}
      inputMode="text"
      autoCapitalize="characters"
      autoCorrect="off"
      enterKeyHint="go"
      aria-invalid={invalid}
      aria-describedby={`${id}-hint ${id}-error`}
      onPasteCapture={(event) => {
        const text = event.clipboardData.getData("text/plain").trim();
        if (text.length < SHARE_CODE_LENGTH && !text.includes("#")) return;
        event.preventDefault();
        event.stopPropagation();
        const code = normalizeShareCode(text.slice(text.lastIndexOf("#") + 1));
        if (code) onChange(code.replaceAll("-", ""));
        else onError("Collez un code de 16 caractères ou son lien.");
      }}
      pasteTransformer={(text) => text.replace(/[- ]/g, "")}
      containerClassName={cn("min-w-0", inline && "col-span-2 sm:col-span-1")}
    >
      <InputOTPGroup
        className={cn(
          "w-full overflow-hidden border font-mono text-base font-semibold uppercase has-data-active:ring-2",
          inline
            ? "h-10 rounded-[0.75rem] border-hero-accent/25 bg-hero/75 text-hero-foreground has-data-active:border-hero-accent/60 has-data-active:ring-hero-accent/10 sm:text-lg"
            : "h-13 rounded-2xl border-input bg-background has-data-active:border-ring has-data-active:ring-ring/25 sm:h-16 sm:text-xl",
        )}
      >
        {Array.from({ length: SHARE_CODE_LENGTH }, (_, index) => (
          <InputOTPSlot
            key={index}
            index={index}
            className={cn(
              "h-full min-w-0 flex-1 border-l first:border-l-0",
              index % SHARE_CODE_GROUP_SIZE === 0 ? "border-current/35" : "border-current/12",
              inline
                ? "data-active:bg-hero-accent/15 data-active:text-hero-accent"
                : "data-active:bg-primary/10 data-active:text-primary",
            )}
          />
        ))}
      </InputOTPGroup>
    </InputOTP>
  );
}
