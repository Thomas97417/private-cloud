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
      className="relative isolate grid shrink-0 grid-cols-2 bg-hero bg-linear-to-b from-hero-action/15 to-hero-action/8"
    >
      <Tabs.Indicator
        renderBeforeHydration
        className={cn(
          "absolute inset-y-0 left-0 -z-10 w-(--active-tab-width) translate-x-(--active-tab-left) rounded-t-[1.55rem] bg-accent",
          "motion-safe:transition-transform motion-safe:duration-200 motion-safe:ease-out",
        )}
      />
      {modes.map(({ value, label, Icon }) => (
        <Tabs.Tab
          key={value}
          value={value}
          className={cn(
            "group flex h-16 cursor-pointer items-center justify-center gap-2 text-sm font-semibold tracking-[-0.015em] select-none sm:h-18 sm:gap-3 sm:text-base",
            "text-hero-muted hover:text-hero-foreground data-active:text-foreground motion-safe:transition-colors",
            "focus-visible:rounded-t-[1.55rem] focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-hero-accent data-active:focus-visible:outline-ring",
          )}
        >
          <span
            aria-hidden="true"
            className={cn(
              "grid size-8 shrink-0 place-items-center rounded-full bg-hero-accent/10 text-hero-accent sm:size-9",
              "group-hover:bg-hero-accent/20 group-data-active:bg-foreground group-data-active:text-accent motion-safe:transition-colors",
            )}
          >
            <Icon className="size-4 sm:size-4.5" />
          </span>
          {label}
        </Tabs.Tab>
      ))}
    </Tabs.List>
  );
}
