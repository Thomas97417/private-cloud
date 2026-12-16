import { Tabs } from "@base-ui/react/tabs";
import { Download, Upload } from "lucide-react";

import { cn } from "@/lib/utils";

const modes = [
  { value: "envoyer", label: "Envoyer", Icon: Upload },
  { value: "recevoir", label: "Recevoir", Icon: Download },
] as const;

export function TransferModeSwitch() {
  return (
    <Tabs.List
      aria-label="Sens du transfert"
      className={cn(
        "relative isolate mx-auto mb-5 grid max-w-90 grid-cols-2 rounded-full border border-hero-accent/20 p-1.5 sm:mb-6",
        "bg-hero-action/8 bg-linear-to-b from-white/5 to-transparent shadow-lg shadow-black/15 backdrop-blur-md",
      )}
    >
      <Tabs.Indicator
        renderBeforeHydration
        className={cn(
          "absolute inset-y-1.5 left-0 -z-10 w-(--active-tab-width) translate-x-(--active-tab-left) rounded-full",
          "bg-hero-action bg-linear-to-b from-white/45 to-transparent shadow-[0_3px_15px_-5px] shadow-hero-accent/45",
          "motion-safe:transition-transform motion-safe:duration-300 motion-safe:ease-[cubic-bezier(0.22,1,0.36,1)]",
        )}
      />
      {modes.map(({ value, label, Icon }) => (
        <Tabs.Tab
          key={value}
          value={value}
          className={cn(
            "group relative flex h-12 cursor-pointer items-center justify-center gap-2 rounded-full pr-2 text-sm font-semibold tracking-[-0.015em] select-none sm:h-13 sm:gap-2.5 sm:pr-3 sm:text-[0.9375rem]",
            "text-hero-muted hover:text-hero-foreground data-active:text-hero-action-foreground motion-safe:transition-colors",
            "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-hero-accent",
          )}
        >
          <span
            aria-hidden="true"
            className={cn(
              "grid size-8 shrink-0 place-items-center rounded-full bg-hero-accent/10 text-hero-accent sm:size-9",
              "group-hover:bg-hero-accent/20 group-data-active:bg-hero-action-foreground group-data-active:text-hero-action motion-safe:transition-colors",
            )}
          >
            <Icon
              className={cn(
                "size-4 motion-safe:transition-transform sm:size-4.5",
                value === "envoyer" ? "motion-safe:group-hover:-translate-y-0.5" : "motion-safe:group-hover:translate-y-0.5",
              )}
            />
          </span>
          {label}
        </Tabs.Tab>
      ))}
    </Tabs.List>
  );
}
