import { transferUrl } from "@/lib/transfer-format";
import { TransferCode, TransferQrCode, TransferShareControls } from "./transfer-share-controls";

export function TransferSharePanel({ token }: { token: string }) {
  const url = transferUrl(token);
  return (
    <div className="transfer-status-panel transfer-share-panel">
      <div className="min-h-0 space-y-3 overflow-clip [overflow-clip-margin:3px]">
        <TransferCode token={token} />
        <div className="grid items-center gap-2 min-[360px]:grid-cols-[minmax(0,1fr)_auto] min-[360px]:gap-3 sm:gap-4">
          <div className="min-w-0 space-y-3">
            <p className="text-sm leading-relaxed text-muted-foreground">
              Téléchargement sans compte.
            </p>
            <TransferShareControls key={url} url={url} buttonSize="sm" />
          </div>
          <TransferQrCode url={url} className="size-32 p-1.5 sm:size-36 [&>svg]:size-full" />
        </div>
      </div>
    </div>
  );
}
