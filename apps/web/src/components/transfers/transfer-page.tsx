import { Tabs } from "@base-ui/react/tabs";
import { useConvexAuth } from "convex/react";

import { HeroBackdrop } from "@/components/hero-backdrop";
import { cn } from "@/lib/utils";
import { ReceiveTransfer } from "./receive-transfer";
import { SendTransferPanel } from "./send-transfer-panel";
import { TransferModeSwitch } from "./transfer-mode-switch";
import "./transfer-page.css";

type TransferMode = "envoyer" | "recevoir";

const panelClass =
  "inert:hidden motion-safe:transition-[translate,opacity] motion-safe:duration-200 motion-safe:ease-out motion-safe:starting:opacity-70";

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
      className="relative isolate grid min-h-svh flex-1 grid-cols-1 overflow-hidden bg-hero text-hero-foreground"
    >
      <HeroBackdrop className="opacity-75" />
      <h1 className="sr-only">Transfert</h1>
      <Tabs.Root
        value={mode}
        onValueChange={(next) => {
          if (next === "envoyer" || next === "recevoir") onModeChange(next);
        }}
        className="site-container relative row-start-2"
      >
        <TransferModeSwitch />
        <Tabs.Panel
          value="envoyer"
          keepMounted
          className={cn(panelClass, "motion-safe:starting:-translate-x-2")}
        >
          <SendTransferPanel isAuthenticated={isAuthenticated} isLoading={isLoading} />
        </Tabs.Panel>
        <Tabs.Panel
          value="recevoir"
          className={cn(
            panelClass,
            "mx-auto grid max-w-[50rem] grid-cols-1 motion-safe:starting:translate-x-2",
            isAuthenticated ? "min-h-120" : "min-h-92 sm:min-h-88",
          )}
        >
          <ReceiveTransfer />
        </Tabs.Panel>
      </Tabs.Root>
    </main>
  );
}
