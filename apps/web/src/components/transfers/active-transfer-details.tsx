import { api } from "@private-cloud/backend/convex/_generated/api";
import type { Id } from "@private-cloud/backend/convex/_generated/dataModel";
import { useAction } from "convex/react";
import { Loader2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import { useExpired } from "@/hooks/use-expired";
import { formatExpiry, transferError, transferUrl } from "@/lib/transfer-format";
import { ActiveTransferFiles } from "./active-transfer-files";
import { TransferCode, TransferQrCode, TransferShareControls } from "./transfer-share-controls";
import { useActiveTransferFiles } from "./use-active-transfer-files";

type LinkState =
  | { kind: "loading" }
  | { kind: "error"; message: string }
  | { kind: "ready"; token: string; expiresAt: number };

export function ActiveTransferDetails({ id, expanded }: { id: Id<"transfers">; expanded: boolean }) {
  const share = useAction(api.transferDownloads.share);
  const content = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<LinkState>({ kind: "loading" });
  const [attempt, setAttempt] = useState(0);
  const expired = useExpired(state.kind === "ready" ? state.expiresAt : undefined);
  const { files, retryFiles } = useActiveTransferFiles(
    state.kind === "ready" && !expired ? state.token : undefined,
  );
  const hasFiles = Boolean(files?.length);

  useEffect(() => {
    let active = true;
    void share({ transferId: id }).then(
      ({ token, expiresAt }) => {
        if (active) setState({ kind: "ready", token, expiresAt });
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

  useEffect(() => {
    if (expanded && !hasFiles) content.current?.scrollIntoView({ block: "nearest" });
  }, [expanded, hasFiles, state.kind]);

  if (!expanded) return null;

  if (state.kind === "loading") {
    return (
      <div ref={content} role="status" className="flex items-center gap-2 text-sm text-muted-foreground">
        <Loader2 aria-hidden="true" className="size-4 motion-safe:animate-spin" />
        Ouverture du lien de partage…
      </div>
    );
  }

  if (state.kind === "error") {
    return (
      <div ref={content} className="space-y-3">
        <p role="alert" className="text-sm text-destructive">
          {state.message}
        </p>
        <Button
          type="button"
          variant="outline"
          size="sm"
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

  const url = transferUrl(state.token);
  return (
    <div className="space-y-3">
      <div
        ref={content}
        className="grid items-center gap-3 rounded-xl bg-accent/35 p-2.5 @min-[22rem]:grid-cols-[minmax(0,1fr)_auto]"
      >
        <div className="min-w-0 space-y-2">
          <TransferCode token={state.token} />
          <TransferShareControls url={url} layout="inline" />
          <p className="text-xs leading-relaxed text-muted-foreground">
            Disponible jusqu’à{" "}
            <time
              dateTime={new Date(state.expiresAt).toISOString()}
              className="font-medium text-card-foreground tabular-nums"
            >
              {formatExpiry(state.expiresAt)}
            </time>
          </p>
        </div>
        <TransferQrCode url={url} className="size-28 border-transparent p-1.5 [&>svg]:size-full" />
      </div>
      <ActiveTransferFiles key={state.token} token={state.token} files={files} onRetry={retryFiles} />
    </div>
  );
}
