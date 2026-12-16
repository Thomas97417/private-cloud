import { Tabs } from "@base-ui/react/tabs";
import { Check, CircleAlert, Clock3, Download, Loader2, Upload } from "lucide-react";
import { useId } from "react";

import type { TransferPhase } from "@/hooks/use-transfer-upload";
import { cn } from "@/lib/utils";
import "./transfer-mode-switch.css";

type SendStatus = TransferPhase | "cancelling" | "expired";

function SendIcon({ status }: { status: SendStatus }) {
  if (status === "processing" || status === "cancelling") {
    return <Loader2 className="motion-safe:animate-spin" />;
  }
  if (status === "paused") return <CircleAlert />;
  if (status === "expired") return <Clock3 />;
  if (status === "ready") return <Check className="folder-uploaded" strokeWidth={2.5} />;
  return <Upload className={status === "sending" ? "folder-uploading overflow-visible" : undefined} />;
}

export function TransferModeSwitch({ sendStatus }: { sendStatus: SendStatus }) {
  const modes = [
    { value: "envoyer", label: "Envoyer", icon: <SendIcon status={sendStatus} /> },
    { value: "recevoir", label: "Recevoir", icon: <Download /> },
  ];

  return (
    <Tabs.List
      aria-label="Sens du transfert"
      className="folder-tabs relative isolate -mb-5 grid shrink-0 grid-cols-2 overflow-clip pb-5 sm:-mb-6 sm:pb-6"
    >
      <span aria-hidden="true" className="folder-sheets absolute inset-x-5 bottom-0 -z-2 h-7 rounded-t-xl sm:inset-x-7 sm:h-8" />
      <FolderTab />
      {modes.map(({ value, label, icon }) => (
        <Tabs.Tab
          key={value}
          value={value}
          className={cn(
            "group flex h-19 cursor-pointer items-center justify-center text-sm font-semibold tracking-[-0.015em] select-none sm:h-22 sm:text-base",
            "text-hero-action hover:text-hero-foreground data-active:text-foreground motion-safe:transition-colors",
            "focus-visible:outline-none",
          )}
        >
          <span className="flex items-center gap-2 rounded-full group-focus-visible:outline-2 group-focus-visible:outline-offset-4 group-focus-visible:outline-hero-accent group-data-active:group-focus-visible:outline-ring sm:gap-3">
            <span
              aria-hidden="true"
              className={cn(
                "grid size-8 shrink-0 place-items-center rounded-full bg-hero-accent/15 text-hero-accent sm:size-9",
                "group-hover:bg-hero-accent/25 group-data-active:bg-foreground group-data-active:text-accent motion-safe:transition-colors",
                "[&>svg]:size-4 sm:[&>svg]:size-4.5",
              )}
            >
              {icon}
            </span>
            {label}
          </span>
        </Tabs.Tab>
      ))}
    </Tabs.List>
  );
}

function FolderTab() {
  const gradient = useId();
  return (
    <Tabs.Indicator
      renderBeforeHydration
      className="folder-tab absolute inset-y-0 left-0 -z-1 w-(--active-tab-width) motion-safe:transition-transform motion-safe:duration-200 motion-safe:ease-out"
    >
      <svg
        aria-hidden="true"
        viewBox="0 0 156 112"
        preserveAspectRatio="none"
        className="absolute -left-[28%] h-full w-[156%]"
      >
        <defs>
          <linearGradient id={gradient} x2="0" y2="78%">
            <stop stopColor="var(--folder-top)" />
            <stop offset="1" stopColor="var(--accent)" />
          </linearGradient>
        </defs>
        <path
          fill={`url(#${gradient})`}
          d="M0 112V88Q5 88 8 72L20 16Q23 0 28 0H128Q133 0 136 16L148 72Q151 88 156 88V112Z"
        />
      </svg>
    </Tabs.Indicator>
  );
}
