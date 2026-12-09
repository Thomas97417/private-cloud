import { Link } from "@tanstack/react-router";
import { api } from "@private-cloud/backend/convex/_generated/api";
import {
  SHARE_TOKEN_PATTERN,
  type SharedTransfer,
} from "@private-cloud/backend/shared/transfers";
import { useAction } from "convex/react";
import { ArrowLeft, FileQuestion } from "lucide-react";
import { useEffect, useState } from "react";

import { Button, buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useExpired } from "@/hooks/use-expired";
import { ReceivedAttachments } from "./received-attachments";

type View =
  | { kind: "loading" | "unavailable" | "error" }
  | {
      kind: "ready";
      transfer: SharedTransfer;
      token: string;
      localDeadline: number;
    };

export function ReceiveTransferPage() {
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
      if (!SHARE_TOKEN_PATTERN.test(token)) {
        setView({ kind: "unavailable" });
        return;
      }

      setView({ kind: "loading" });
      try {
        const transfer = await open({ token });
        if (current !== request) return;
        if (!transfer) {
          setView({ kind: "unavailable" });
          return;
        }
        setView({
          kind: "ready",
          transfer,
          token,
          localDeadline: Date.now() + transfer.expiresAt - transfer.serverTime,
        });
      } catch {
        if (current === request) setView({ kind: "error" });
      }
    }
    void load();
    window.addEventListener("hashchange", load);
    return () => {
      request += 1;
      window.removeEventListener("hashchange", load);
    };
  }, [open, retry]);

  return (
    <main className="site-container py-10 sm:py-16">
      <div className="mx-auto max-w-[50rem]">
        <header className="mb-7 text-center sm:mb-10">
          <h1 className="text-[clamp(2.4rem,6.6vw,4.75rem)] leading-[0.98] font-semibold tracking-[-0.065em]">
            Recevoir{" "}
            <em className="inline-block font-serif text-[1.14em] leading-none font-normal tracking-[-0.04em] text-primary">
              des fichiers.
            </em>
          </h1>
          <p className="mx-auto mt-3 max-w-[43ch] text-sm leading-relaxed text-muted-foreground sm:text-base">
            Téléchargez les fichiers sur cet appareil, sans compte.
          </p>
        </header>

        {view.kind === "loading" ? (
          <Card aria-busy="true">
            <CardContent className="flex items-center gap-3">
              <Skeleton className="size-10 rounded-lg" />
              <p role="status" className="text-sm text-muted-foreground">
                Ouverture du transfert…
              </p>
            </CardContent>
          </Card>
        ) : view.kind === "ready" && !expired ? (
          <ReceivedAttachments
            key={view.token}
            token={view.token}
            transfer={view.transfer}
            onUnavailable={() => setView({ kind: "unavailable" })}
          />
        ) : (
          <Card>
            <CardHeader>
              <span className="mb-2 grid size-12 place-items-center rounded-xl bg-accent text-accent-foreground">
                <FileQuestion aria-hidden="true" className="size-5" />
              </span>
              <CardTitle>
                {view.kind === "error"
                  ? "Impossible d’ouvrir le transfert"
                  : "Lien indisponible"}
              </CardTitle>
              <CardDescription>
                {view.kind === "error"
                  ? "Vérifiez votre connexion, puis réessayez."
                  : "Ce lien est invalide, a expiré ou a été révoqué. Demandez un nouveau lien à l’émetteur."}
              </CardDescription>
            </CardHeader>
            <CardContent>
              {view.kind === "error" ? (
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setRetry((value) => value + 1)}
                >
                  Réessayer
                </Button>
              ) : (
                <Link to="/" className={buttonVariants({ variant: "outline" })}>
                  <ArrowLeft aria-hidden="true" /> Retour à l’accueil
                </Link>
              )}
            </CardContent>
          </Card>
        )}
      </div>
    </main>
  );
}
