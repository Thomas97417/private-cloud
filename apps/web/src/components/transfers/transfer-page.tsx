import { Tabs } from "@base-ui/react/tabs";
import { useConvexAuth } from "convex/react";
import { Download, Upload } from "lucide-react";

import { HeroBackdrop } from "@/components/hero-backdrop";
import { cn } from "@/lib/utils";
import { ReceiveTransfer } from "./receive-transfer";
import { SendTransferPanel } from "./send-transfer-panel";

type TransferMode = "envoyer" | "recevoir";

const tabClass =
  "relative flex h-11 cursor-pointer items-center justify-center gap-2 rounded-full text-sm font-semibold text-hero-muted transition-colors hover:text-hero-foreground focus-visible:outline-2 focus-visible:outline-hero-accent data-active:text-hero-action-foreground";

export function TransferPage({
  mode,
  onModeChange,
}: {
  mode: TransferMode;
  onModeChange: (mode: TransferMode) => void;
}) {
  const { isAuthenticated, isLoading } = useConvexAuth();

  return (
    <main
      id="transfer-hero"
      className="relative isolate flex min-h-svh flex-1 items-center overflow-hidden bg-hero pt-(--site-header-height) text-hero-foreground"
    >
      <HeroBackdrop className="opacity-75" />
      <h1 className="sr-only">Transfert</h1>
      <Tabs.Root
        value={mode}
        onValueChange={(next) => {
          if (next === "envoyer" || next === "recevoir") onModeChange(next);
        }}
        className="site-container relative py-9 sm:py-12"
      >
        <Tabs.List
          aria-label="Sens du transfert"
          className="relative isolate mx-auto mb-6 grid max-w-78 grid-cols-2 rounded-full border border-hero-accent/25 bg-white/5 p-1 backdrop-blur-md"
        >
          <Tabs.Indicator
            renderBeforeHydration
            className="absolute inset-y-1 left-0 -z-10 w-(--active-tab-width) translate-x-(--active-tab-left) rounded-full bg-hero-action motion-safe:transition-transform motion-safe:duration-200"
          />
          <Tabs.Tab value="envoyer" className={tabClass}>
            <Upload aria-hidden="true" className="size-4" /> Envoyer
          </Tabs.Tab>
          <Tabs.Tab value="recevoir" className={tabClass}>
            <Download aria-hidden="true" className="size-4" /> Recevoir
          </Tabs.Tab>
        </Tabs.List>
        <Tabs.Panel value="envoyer" keepMounted>
          <SendTransferPanel isAuthenticated={isAuthenticated} isLoading={isLoading} />
        </Tabs.Panel>
        <Tabs.Panel
          value="recevoir"
          className={cn("mx-auto max-w-[50rem]", isAuthenticated ? "min-h-120" : "min-h-92 sm:min-h-88")}
        >
          <ReceiveTransfer />
        </Tabs.Panel>
      </Tabs.Root>
    </main>
  );
}
