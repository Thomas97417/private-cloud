import { useNavigate } from "@tanstack/react-router";
import { Download, Upload } from "lucide-react";
import { useRef, useState } from "react";

import { ReceiveCodeForm } from "@/components/transfers/receive-code-form";
import { TransferLink } from "@/components/transfers/transfer-link";
import { Button, buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import "./transfer-actions.css";

const transferAction = cn(
  "group h-auto min-h-14 w-full max-w-(--action-width) justify-start gap-3 rounded-full py-2 pr-6 pl-2",
  "text-left text-[0.9375rem] tracking-[-0.015em] whitespace-normal",
  "focus-visible:ring-hero-accent focus-visible:ring-offset-4 focus-visible:ring-offset-hero",
);

const iconFrame = "grid size-9.5 shrink-0 place-items-center rounded-full";

export function TransferActions() {
  const [receiving, setReceiving] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const navigate = useNavigate();

  function cancel() {
    setReceiving(false);
    requestAnimationFrame(() => trigger.current?.focus({ preventScroll: true }));
  }

  return (
    <div
      className="home-actions relative mx-auto mt-10 mb-5 grid w-full max-w-88 justify-items-center gap-(--action-gap) sm:mt-9 sm:mb-0 sm:max-w-none sm:grid-cols-2"
      data-receiving={receiving || undefined}
    >
      <TransferLink
        inert={receiving}
        className={cn(
          buttonVariants({ size: "lg" }),
          transferAction,
          "border-white/45 bg-hero-action bg-linear-to-b from-white/45 to-transparent text-hero-action-foreground sm:justify-self-end",
          "shadow-[0_6px_26px_-8px] shadow-hero-accent/35 hover:bg-white hover:shadow-hero-accent/55",
        )}
      >
        <span className={cn(iconFrame, "bg-hero-action-foreground text-hero-action")}>
          <Upload
            aria-hidden="true"
            className="size-4.5 motion-safe:transition-transform motion-safe:group-hover:-translate-y-0.5"
          />
        </span>
        Envoyer des fichiers
      </TransferLink>
      <div
        aria-hidden="true"
        className="home-receive-surface pointer-events-none absolute bottom-0 rounded-[1.75rem] border border-hero-accent/30 bg-hero-action/8 bg-linear-to-b from-white/5 to-transparent backdrop-blur-md"
      />
      <Button
        ref={trigger}
        type="button"
        variant="ghost"
        size="lg"
        inert={receiving}
        aria-expanded={receiving}
        className={cn(transferAction, "relative text-hero-foreground hover:border-hero-accent/40 hover:bg-hero-action/8 sm:justify-self-start")}
        onClick={() => setReceiving(true)}
      >
        <span className={cn(iconFrame, "bg-hero-accent/15 text-hero-accent")}>
          <Download
            aria-hidden="true"
            className="size-4.5 motion-safe:transition-transform motion-safe:group-hover:translate-y-0.5"
          />
        </span>
        Recevoir des fichiers
      </Button>
      {receiving && (
        <ReceiveCodeForm
          onCancel={cancel}
          onOpen={(code) => void navigate({ to: "/t", hash: code })}
        />
      )}
    </div>
  );
}
