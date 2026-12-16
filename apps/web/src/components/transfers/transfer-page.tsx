import { Tabs } from "@base-ui/react/tabs";
import { useConvexAuth } from "convex/react";

import { HeroBackdrop } from "@/components/hero-backdrop";
import { useTransferUpload } from "@/hooks/use-transfer-upload";
import { cn } from "@/lib/utils";
import { ActiveTransfers } from "./active-transfers";
import { ReceiveTransfer } from "./receive-transfer";
import { SendTransferPanel } from "./send-transfer-panel";
import { TransferCard, transferPanelClass } from "./transfer-card";
import { TransferModeSwitch } from "./transfer-mode-switch";
import "./transfer-page.css";

type TransferMode = "envoyer" | "recevoir";

const folderPanelClass = cn(transferPanelClass, "relative overflow-hidden rounded-t-3xl bg-card");

export function TransferPage({
  mode,
  onModeChange,
}: {
  mode: TransferMode;
  onModeChange: (mode: TransferMode) => void;
}) {
  const { isAuthenticated, isLoading } = useConvexAuth();
  const upload = useTransferUpload();
  const sendStatus = upload.cancelling ? "cancelling" : upload.expired ? "expired" : upload.phase;

  return (
    <main
      id="transfer-hero"
      className="relative isolate grid min-h-svh flex-1 grid-cols-1 overflow-hidden bg-hero text-hero-foreground"
    >
      <HeroBackdrop className="opacity-75" />
      <h1 className="sr-only">Transfert</h1>
      <div className="site-container relative row-start-2">
        <div
          className={cn(
            "mx-auto grid max-w-96 grid-cols-1 items-start gap-5 sm:max-w-[43rem] sm:gap-6",
            "lg:has-[>aside]:max-w-[70rem] lg:has-[>aside]:grid-cols-[minmax(0,43rem)_minmax(19rem,1fr)]",
          )}
        >
          <Tabs.Root
            value={mode}
            onValueChange={(next) => {
              if (next === "envoyer" || next === "recevoir") onModeChange(next);
            }}
            className={cn("min-w-0", isAuthenticated && "[--panel-height:24rem]")}
          >
            <TransferCard folder>
              <TransferModeSwitch sendStatus={sendStatus} />
              <Tabs.Panel value="envoyer" keepMounted className={folderPanelClass}>
                <SendTransferPanel isAuthenticated={isAuthenticated} isLoading={isLoading} upload={upload} />
              </Tabs.Panel>
              <Tabs.Panel value="recevoir" className={folderPanelClass}>
                <ReceiveTransfer />
              </Tabs.Panel>
            </TransferCard>
          </Tabs.Root>
          {isAuthenticated && <ActiveTransfers currentId={upload.transferId} />}
        </div>
      </div>
    </main>
  );
}
