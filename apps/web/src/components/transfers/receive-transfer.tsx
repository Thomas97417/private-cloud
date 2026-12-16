import { api } from "@private-cloud/backend/convex/_generated/api";
import {
  isShareToken,
  type SharedTransfer,
} from "@private-cloud/backend/shared/transfers";
import { useAction } from "convex/react";
import { FileQuestion } from "lucide-react";
import { useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useExpired } from "@/hooks/use-expired";
import { transferError } from "@/lib/transfer-format";
import { ReceiveCodeForm } from "./receive-code-form";
import { ReceivedAttachments } from "./received-attachments";

type View =
  | { kind: "loading" }
  | { kind: "entry"; token: string }
  | { kind: "error"; message: string }
  | {
      kind: "ready";
      transfer: SharedTransfer;
      token: string;
      localDeadline: number;
    };

export function ReceiveTransfer() {
  const open = useAction(api.transferDownloads.open);
  const [view, setView] = useState<View>({ kind: "loading" });
  const [retry, setRetry] = useState(0);
  const expired = useExpired(
    view.kind === "ready" ? view.localDeadline : undefined,
  );

  useEffect(() => {
    let request = 0;
    async function load() {
      const current = ++request;
      const token = window.location.hash.slice(1);
      if (!isShareToken(token)) {
        setView({ kind: "entry", token });
        return;
      }

      setView({ kind: "loading" });
      try {
        const transfer = await open({ token });
        if (current !== request) return;
        if (!transfer) {
          setView({ kind: "entry", token });
          return;
        }
        setView({
          kind: "ready",
          transfer,
          token,
          localDeadline: Date.now() + transfer.expiresAt - transfer.serverTime,
        });
      } catch (error) {
        if (current === request) {
          setView({ kind: "error", message: transferError(error, "Vérifiez votre connexion, puis réessayez.") });
        }
      }
    }
    void load();
    window.addEventListener("hashchange", load);
    return () => {
      request += 1;
      window.removeEventListener("hashchange", load);
    };
  }, [open, retry]);

  if (view.kind === "loading") {
    return (
      <Card aria-busy="true">
        <CardContent className="flex items-center gap-3">
          <Skeleton className="size-10 rounded-lg" />
          <p role="status" className="text-sm text-muted-foreground">
            Ouverture du transfert…
          </p>
        </CardContent>
      </Card>
    );
  }

  if (view.kind === "entry" || (view.kind === "ready" && expired)) {
    return (
      <ReceiveCodeForm
        key={view.token}
        token={view.token}
        onOpen={(code) => {
          if (window.location.hash === `#${code}`) setRetry((value) => value + 1);
          else window.location.hash = code;
        }}
      />
    );
  }

  return (
    <div className="flex flex-col gap-4">
      {view.kind === "ready" ? (
        <ReceivedAttachments
          key={view.token}
          token={view.token}
          transfer={view.transfer}
          onUnavailable={() => setView({ kind: "entry", token: view.token })}
        />
      ) : (
        <Card className="mx-auto max-w-lg">
          <CardHeader>
            <span className="mb-2 grid size-12 place-items-center rounded-xl bg-accent text-accent-foreground">
              <FileQuestion aria-hidden="true" className="size-5" />
            </span>
            <CardTitle>Impossible d’ouvrir le transfert</CardTitle>
            <CardDescription>{view.message}</CardDescription>
          </CardHeader>
          <CardContent>
            <Button type="button" variant="outline" onClick={() => setRetry((value) => value + 1)}>
              Réessayer
            </Button>
          </CardContent>
        </Card>
      )}
      <Button
        type="button"
        variant="outline"
        className="self-center rounded-full text-card-foreground"
        onClick={() => { window.location.hash = ""; }}
      >
        Saisir un autre code
      </Button>
    </div>
  );
}
