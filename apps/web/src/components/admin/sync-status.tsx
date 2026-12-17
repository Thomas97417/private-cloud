import { api } from "@private-cloud/backend/convex/_generated/api";
import { useMutation } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import { RefreshCw } from "lucide-react";
import { useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import { notify } from "@/lib/notify";
import { transferError } from "@/lib/transfer-format";

export type Dashboard = FunctionReturnType<typeof api.admin.dashboard>;
const date = new Intl.DateTimeFormat("fr-FR", {
  day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "UTC",
});
const errors: Record<string, string> = {
  missing: "À configurer",
  manual: "Import manuel",
  account: "Identifiant du compte manquant",
  config: "Configuration invalide",
  denied: "Accès refusé",
  rate: "Quota de requêtes atteint",
  format: "Réponse incompatible",
  empty: "Aucun relevé disponible",
  partial: "Relevé incomplet",
  period: "Période inattendue",
  analytics: "Statistiques indisponibles",
};

export function ReadingStatus({ reading, setup }: {
  reading?: { at?: number; error?: string }; setup: string;
}) {
  const error = reading?.error;
  const retained = reading?.at && error === "missing";
  const stale = reading?.at && Date.now() - reading.at > 2 * 3600_000;
  return (
    <p className="text-xs leading-relaxed text-muted-foreground">
      {reading?.at && <span>{date.format(reading.at)} UTC</span>}
      {reading?.at && (error || stale) && " · "}
      {error && <span className="text-accent-foreground">{retained ? "Dernier relevé conservé" :
        errors[error] ?? (error.startsWith("http-") ? "Erreur HTTP " + error.slice(5) : "Échec de la collecte")}</span>}
      {stale && !error && "Relevé ancien"}
      {!reading && "En attente de collecte"}
      {error && <span className="mt-1 block break-words">{setup}</span>}
    </p>
  );
}

export function useSyncTime() {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 5000);
    return () => clearInterval(id);
  }, []);
  return now;
}

export function SyncButton({ report, now }: { report: Dashboard["report"]; now: number }) {
  const sync = useMutation(api.admin.syncNow);
  const [pending, setPending] = useState(false);
  const running = report && !report.finishedAt && now - report.startedAt < 150_000;
  async function refresh() {
    setPending(true);
    try {
      await sync({});
      notify.info("Collecte lancée", "Les résultats s’afficheront automatiquement.");
    } catch (e) {
      notify.error("Collecte impossible", transferError(e, "Réessayez plus tard."));
    } finally {
      setPending(false);
    }
  }
  return (
    <Button size="sm" variant="outline" disabled={pending || Boolean(running)} onClick={refresh}>
      <RefreshCw aria-hidden className={running ? "motion-safe:animate-spin" : ""} />
      {running ? "Collecte en cours…" : "Synchroniser"}
    </Button>
  );
}
