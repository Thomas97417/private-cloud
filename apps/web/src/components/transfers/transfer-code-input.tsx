import {
  normalizeShareCode,
  SHARE_CODE_GROUP_SIZE,
  SHARE_CODE_GROUPS,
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
      containerClassName={cn(
        "grid min-w-0 grid-cols-4 gap-1.5 font-mono font-semibold uppercase",
        inline ? "col-span-2 sm:col-span-1 sm:gap-2" : "sm:gap-3",
      )}
    >
      {Array.from({ length: SHARE_CODE_GROUPS }, (_, group) => (
        <InputOTPGroup
          key={group}
          className={cn(
            "rounded-xl border has-data-active:ring-2",
            inline
              ? "h-10 border-hero-accent/15 bg-hero/75 text-lg has-data-active:border-hero-accent/85 has-data-active:ring-hero-accent/15"
              : "h-13 border-input bg-background text-lg has-data-active:border-ring has-data-active:ring-ring/25 sm:h-16 sm:text-2xl",
          )}
        >
          {Array.from({ length: SHARE_CODE_GROUP_SIZE }, (_, slot) => (
            <InputOTPSlot
              key={slot}
              index={group * SHARE_CODE_GROUP_SIZE + slot}
              className={cn(
                "w-[1.15ch] rounded-xs",
                inline
                  ? "text-hero-foreground data-active:bg-hero-accent/15 data-active:text-hero-accent"
                  : "data-active:bg-primary/15 data-active:text-primary",
              )}
            />
          ))}
        </InputOTPGroup>
      ))}
    </InputOTP>
  );
}
