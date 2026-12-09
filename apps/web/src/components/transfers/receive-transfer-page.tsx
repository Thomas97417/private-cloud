import { Link } from "@tanstack/react-router";
import { api } from "@private-cloud/backend/convex/_generated/api";
import {
  SHARE_TOKEN_PATTERN,
  type SharedTransfer,
} from "@private-cloud/backend/shared/transfers";
import { useAction } from "convex/react";
import {
  ArrowLeft,
  Clock3,
  Download,
  FileQuestion,
  Loader2,
} from "lucide-react";
import { useEffect, useState } from "react";

import { Button, buttonVariants } from "@/components/ui/button";
import { PageHeading } from "@/components/page-heading";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useExpired } from "@/hooks/use-expired";
import { formatExpiry, transferError } from "@/lib/transfer-format";
import { FileRow } from "./file-row";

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
  const download = useAction(api.transferDownloads.download);
  const [view, setView] = useState<View>({ kind: "loading" });
  const [retry, setRetry] = useState(0);
  const [downloading, setDownloading] = useState<number>();
  const [error, setError] = useState("");
  const expired = useExpired(
    view.kind === "ready" ? view.localDeadline : undefined,
  );

  useEffect(() => {
    let request = 0;
    async function load() {
      const current = ++request;
      const token = window.location.hash.slice(1);
      setError("");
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

  async function getFile(fileIndex: number) {
    if (view.kind !== "ready") return;
    const { token } = view;
    setDownloading(fileIndex);
    setError("");
    try {
      const url = await download({ token, fileIndex });
      if (window.location.hash !== `#${token}`) return;
      if (url) window.location.assign(url);
      else setView({ kind: "unavailable" });
    } catch (failure) {
      setError(
        transferError(
          failure,
          "Impossible de télécharger le fichier. Réessayez.",
        ),
      );
    } finally {
      setDownloading(undefined);
    }
  }

  return (
    <main className="mx-auto w-full max-w-[48rem] space-y-6 px-5 py-9 sm:space-y-8 sm:px-8 sm:py-13">
      <PageHeading title="Recevoir des fichiers" />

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
        <Card>
          <CardHeader>
            <CardTitle>Fichiers disponibles</CardTitle>
            <CardDescription className="flex items-center gap-1.5">
              <Clock3 aria-hidden="true" className="size-4 text-primary" />
              Disponible jusqu’à {formatExpiry(view.transfer.expiresAt)}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <ul className="divide-y overflow-hidden rounded-xl border">
              {view.transfer.files.map((file, index) => (
                <li key={index}>
                  <FileRow file={file}>
                    <Button
                      type="button"
                      size="sm"
                      className="shrink-0"
                      disabled={downloading !== undefined}
                      aria-label={`Télécharger ${file.name}`}
                      onClick={() => void getFile(index)}
                    >
                      {downloading === index ? (
                        <Loader2 aria-hidden="true" className="animate-spin" />
                      ) : (
                        <Download aria-hidden="true" />
                      )}
                      <span className="hidden min-[380px]:inline">
                        Télécharger
                      </span>
                    </Button>
                  </FileRow>
                </li>
              ))}
            </ul>
            {error && (
              <p role="alert" className="text-sm text-destructive">
                {error}
              </p>
            )}
          </CardContent>
        </Card>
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
    </main>
  );
}
