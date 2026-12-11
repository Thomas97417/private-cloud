import { api } from "@private-cloud/backend/convex/_generated/api";
import type { Id } from "@private-cloud/backend/convex/_generated/dataModel";
import { useAction } from "convex/react";
import { Clock3, Loader2, QrCode } from "lucide-react";
import { useEffect, useState } from "react";

import { AttachmentAction } from "@/components/ui/attachment";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { useExpired } from "@/hooks/use-expired";
import { formatExpiry, transferError, transferUrl } from "@/lib/transfer-format";
import { TransferQrCode, TransferShareControls } from "./transfer-share-controls";

export function ActiveTransferShare({
  id,
  name,
}: {
  id: Id<"transfers">;
  name: string;
}) {
  return (
    <Dialog>
      <DialogTrigger
        render={<AttachmentAction variant="outline" size="sm" />}
        aria-label={`Partager le transfert ${name}`}
        title="Afficher le lien et le QR code"
      >
        <QrCode aria-hidden="true" />
        <span className="hidden @min-[23rem]:inline">Partager</span>
      </DialogTrigger>
      <DialogContent className="max-w-[35rem]">
        <header className="mb-5 pr-8">
          <span className="mb-3 grid size-10 place-items-center rounded-xl bg-accent text-accent-foreground">
            <QrCode aria-hidden="true" className="size-5" />
          </span>
          <DialogTitle className="text-xl font-semibold tracking-tight">
            Partager le transfert
          </DialogTitle>
          <DialogDescription className="mt-1 wrap-anywhere text-sm text-muted-foreground">
            {name}
          </DialogDescription>
        </header>
        <ShareDetails id={id} />
      </DialogContent>
    </Dialog>
  );
}

type LinkState =
  | { kind: "loading" }
  | { kind: "error"; message: string }
  | { kind: "ready"; url: string; expiresAt: number };

function ShareDetails({ id }: { id: Id<"transfers"> }) {
  const share = useAction(api.transferDownloads.share);
  const [state, setState] = useState<LinkState>({ kind: "loading" });
  const [attempt, setAttempt] = useState(0);
  const expired = useExpired(state.kind === "ready" ? state.expiresAt : undefined);

  useEffect(() => {
    let active = true;
    void share({ transferId: id }).then(
      ({ token, expiresAt }) => {
        if (active) setState({ kind: "ready", url: transferUrl(token), expiresAt });
      },
      (error: unknown) => {
        if (active) {
          setState({
            kind: "error",
            message: transferError(error, "Impossible de récupérer le lien. Réessayez."),
          });
        }
      },
    );
    return () => {
      active = false;
    };
  }, [attempt, id, share]);

  if (state.kind === "loading") {
    return (
      <p role="status" className="flex items-center gap-2 text-sm text-muted-foreground">
        <Loader2 aria-hidden="true" className="size-4 motion-safe:animate-spin" />
        Ouverture du lien de partage…
      </p>
    );
  }

  if (state.kind === "error") {
    return (
      <div className="space-y-3">
        <p role="alert" className="text-sm text-destructive">
          {state.message}
        </p>
        <Button
          type="button"
          variant="outline"
          onClick={() => {
            setState({ kind: "loading" });
            setAttempt((value) => value + 1);
          }}
        >
          Réessayer
        </Button>
      </div>
    );
  }

  if (expired) {
    return (
      <p role="status" className="text-sm text-muted-foreground">
        Ce lien a expiré.
      </p>
    );
  }

  return (
    <div className="grid gap-4 rounded-xl border bg-background/60 p-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center sm:p-4">
      <div className="min-w-0 space-y-3">
        <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <Clock3 aria-hidden="true" className="size-3.5 text-primary" />
          <span>Disponible jusqu’à {formatExpiry(state.expiresAt)}</span>
        </p>
        <TransferShareControls url={state.url} />
      </div>
      <TransferQrCode url={state.url} />
    </div>
  );
}
