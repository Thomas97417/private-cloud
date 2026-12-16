import {
  normalizeShareCode,
  SHARE_CODE_GROUP_SIZE,
  SHARE_CODE_LENGTH,
} from "@private-cloud/backend/shared/share-code";
import { REGEXP_ONLY_DIGITS_AND_CHARS } from "input-otp";
import { useRef, type MouseEvent, type Ref } from "react";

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
  const grid = useRef<HTMLSpanElement>(null);

  // The native input stays on one line even when the visible slots wrap.
  function selectSlot({ currentTarget: input, clientX, clientY, detail }: MouseEvent<HTMLInputElement>) {
    if (detail !== 1 || !grid.current) return;
    if ((input.selectionEnd ?? 0) - (input.selectionStart ?? 0) > 1) return;
    const index = Array.from(grid.current.children).findIndex((slot) => {
      const { left, right, top, bottom } = slot.getBoundingClientRect();
      return clientX >= left && clientX < right && clientY >= top && clientY < bottom;
    });
    if (index >= 0) input.setSelectionRange(index, index + 1);
  }

  return (
    <InputOTP
      id={id}
      ref={ref}
      value={value}
      onChange={onChange}
      onClick={selectSlot}
      maxLength={SHARE_CODE_LENGTH}
      pattern={REGEXP_ONLY_DIGITS_AND_CHARS}
      inputMode="text"
      autoCapitalize="characters"
      autoCorrect="off"
      enterKeyHint="go"
      aria-invalid={invalid}
      aria-describedby={`${id}-${invalid ? "error" : "hint"}`}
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
        ref={grid}
        className={cn(
          "grid w-full grid-cols-8 overflow-hidden rounded-xl border font-mono text-xl leading-none font-semibold uppercase has-data-active:ring-2 sm:grid-cols-16",
          inline
            ? "border-hero-accent/25 bg-hero/75 text-hero-foreground has-data-active:border-hero-accent/60 has-data-active:ring-hero-accent/10"
            : "border-input bg-background has-data-active:border-ring has-data-active:ring-ring/25",
          invalid && (inline
            ? "border-rose-300 has-data-active:border-rose-300 has-data-active:ring-rose-300/20"
            : "border-destructive has-data-active:border-destructive has-data-active:ring-destructive/15"),
        )}
      >
        {Array.from({ length: SHARE_CODE_LENGTH }, (_, index) => (
          <InputOTPSlot
            key={index}
            index={index}
            className={cn(
              "aspect-square w-full min-w-0 border-l first:border-l-0",
              index % SHARE_CODE_GROUP_SIZE === 0 ? "border-l-current/35" : "border-l-current/12",
              index >= SHARE_CODE_LENGTH / 2 && "max-sm:border-t max-sm:border-t-current/25",
              index === SHARE_CODE_LENGTH / 2 && "max-sm:border-l-0",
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
