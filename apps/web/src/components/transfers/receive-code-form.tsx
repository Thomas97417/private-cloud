import {
  normalizeShareCode,
  SHARE_CODE_GROUP_SIZE,
  SHARE_CODE_GROUPS,
  SHARE_CODE_LENGTH,
} from "@private-cloud/backend/shared/share-code";
import { OTPInput, REGEXP_ONLY_DIGITS_AND_CHARS, type RenderProps } from "input-otp";
import { ArrowRight } from "lucide-react";
import { useId, useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

function CodeGroups({ slots }: RenderProps) {
  return Array.from({ length: SHARE_CODE_GROUPS }, (_, index) => {
    const start = index * SHARE_CODE_GROUP_SIZE;
    const group = slots.slice(start, start + SHARE_CODE_GROUP_SIZE);
    return (
      <span
        key={index}
        aria-hidden="true"
        className={cn(
          "flex h-13 items-center justify-center rounded-xl border border-input bg-background font-mono text-lg font-semibold uppercase sm:h-16 sm:text-2xl",
          group.some((slot) => slot.isActive) && "border-ring ring-2 ring-ring/25",
        )}
      >
        {group.map(({ char, isActive }, position) => (
          <span
            key={position}
            className={cn(
              "w-[1.15ch] rounded-xs text-center",
              !char && "text-muted-foreground/50",
              isActive && "bg-primary/15 text-primary",
            )}
          >
            {char ?? "·"}
          </span>
        ))}
      </span>
    );
  });
}

export function ReceiveCodeForm({
  token,
  onOpen,
}: {
  token: string;
  onOpen: (code: string) => void;
}) {
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const [value, setValue] = useState(() => normalizeShareCode(token)?.replaceAll("-", "") ?? "");
  const [error, setError] = useState(token ? "Ce lien ou ce code est invalide, a expiré ou a été révoqué." : "");

  return (
    <Card className="mx-auto max-w-lg rounded-[1.65rem]">
      <CardContent>
        <form
          className="space-y-5"
          onSubmit={(event) => {
            event.preventDefault();
            const code = normalizeShareCode(value);
            if (code) return onOpen(code);
            setError(value.length < SHARE_CODE_LENGTH
              ? "Saisissez les 16 caractères du code."
              : "Vérifiez le code. Les caractères 0, 1, I, L et O ne sont pas utilisés.");
            input.current?.focus();
          }}
        >
          <div className="space-y-1.5">
            <Label htmlFor={id} className="text-lg font-semibold tracking-tight">Code de transfert</Label>
            <p id={`${id}-hint`} className="text-sm text-muted-foreground">
              Saisissez les 16 caractères ou collez le code ou le lien.
            </p>
          </div>
          <OTPInput
            id={id}
            ref={input}
            value={value}
            onChange={(next) => {
              setValue(next);
              setError("");
            }}
            maxLength={SHARE_CODE_LENGTH}
            pattern={REGEXP_ONLY_DIGITS_AND_CHARS}
            inputMode="text"
            autoCapitalize="characters"
            autoCorrect="off"
            enterKeyHint="go"
            aria-invalid={Boolean(error)}
            aria-describedby={`${id}-hint ${id}-error`}
            onPasteCapture={(event) => {
              const text = event.clipboardData.getData("text/plain").trim();
              if (text.length < SHARE_CODE_LENGTH && !text.includes("#")) return;
              event.preventDefault();
              event.stopPropagation();
              const code = normalizeShareCode(text.slice(text.lastIndexOf("#") + 1));
              if (!code) {
                setError("Vérifiez le code à coller. Il doit contenir 16 caractères.");
                return;
              }
              setValue(code.replaceAll("-", ""));
              setError("");
            }}
            pasteTransformer={(text) => text.replace(/[- ]/g, "")}
            containerClassName="grid grid-cols-4 gap-1.5 sm:gap-3"
            render={CodeGroups}
          />
          <p id={`${id}-error`} role="alert" className="text-sm text-destructive empty:hidden">
            {error}
          </p>
          <Button type="submit" size="lg" className="w-full rounded-full">
            Ouvrir le transfert <ArrowRight aria-hidden="true" />
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
