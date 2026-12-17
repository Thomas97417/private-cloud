import { Cloud, Database, WalletCards } from "lucide-react";
import type { ReactNode } from "react";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatFileSize } from "@/lib/transfer-format";
import { ReadingStatus, SyncButton, useSyncTime, type Dashboard } from "./sync-status";
import { WorkersQuota } from "./workers-quota";

function amount(value: number | null, currency = "USD") {
  return value === null ? "—" : value.toLocaleString("fr-FR", { style: "currency", currency });
}

function Stat({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex flex-wrap justify-between gap-x-3 gap-y-1 text-sm">
      <span className="text-muted-foreground">{label}</span>
      <strong className="font-medium tabular-nums">{children}</strong>
    </div>
  );
}

export function ProviderReadings({ data }: { data: Dashboard }) {
  const { report, budget } = data;
  const now = useSyncTime();
  const results = report?.results;
  const cf = results?.cloudflare.value;
  const inventory = results?.inventory.value;
  const worker = results?.worker.value;
  const plan = results?.workersPlan;
  const freeWorkers = plan?.value === "free" && !plan.error && plan.at !== undefined &&
    now - plan.at < 2 * 3600_000 && (cf?.workers ?? 0) === 0;
  const usage = results?.convex.value;
  const polar = results?.polar.value;
  const net = polar?.currency === "EUR" ? polar.net : (polar?.net ?? 0) / budget.usdPerEuro;
  const margin = data.cloud.start === data.month.start && polar && !polar.sandbox && polar.filtered && !results?.polar.error &&
    results?.polar.at && now - results.polar.at < 2 * 3600_000;
  return (
    <section aria-labelledby="sync-title" className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 id="sync-title" className="text-xl font-semibold tracking-tight">Relevés des fournisseurs</h2>
          <p className="mt-1 text-sm text-muted-foreground">Collecte chaque heure · cycles en cours, heures UTC</p>
        </div>
        <SyncButton report={report} now={now} />
      </div>
      {report && !report.finishedAt && now - report.startedAt >= 150_000 && (
        <p role="alert" className="text-sm text-destructive">Collecte interrompue. Relancez la synchronisation.</p>
      )}
      <div className="grid gap-4 lg:grid-cols-3">
        <Card>
          <CardHeader><CardTitle className="flex items-center gap-2"><Cloud aria-hidden className="size-5 text-primary" /> Cloudflare</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            <Stat label="Stockage R2 finalisé">{inventory ? formatFileSize(inventory.bytes) : "—"}</Stat>
            {inventory && <Stat label="Objets R2">{inventory.objects.toLocaleString("fr-FR")}</Stat>}
            <ReadingStatus reading={results?.inventory} setup="Vérifier la lecture du bucket de transfert." />
            <Stat label={worker ? worker.name + " · requêtes sur 24 h" : "Requêtes Worker sur 24 h"}>
              {worker ? worker.requests.toLocaleString("fr-FR") : "—"}
            </Stat>
            {worker && <Stat label="Erreurs sur 24 h">{worker.errors.toLocaleString("fr-FR")}</Stat>}
            <ReadingStatus reading={results?.worker} setup="Accès Analytics en lecture requis." />
            <div className="space-y-2 border-t pt-3">
              <Stat label="Coût variable du compte">{amount(cf?.total ?? null)}</Stat>
              {cf && <Stat label="Dont R2">{amount(cf.r2)}</Stat>}
              {(cf || freeWorkers) && (
                <Stat label="Dont Workers">{freeWorkers ? "Forfait gratuit · 0 $" : amount(cf?.workers ?? null)}</Stat>
              )}
              {freeWorkers && results && <WorkersQuota worker={results.worker} now={now} />}
              {plan?.error && <ReadingStatus reading={plan} setup="Impossible de vérifier le forfait Workers." />}
              {cf && <>
                <p className="text-xs text-muted-foreground">
                  {cf.apiVersion && `API ${cf.apiVersion} · `}Données jusqu’au {cf.through.split("-").reverse().join("/")}.
                </p>
                {((cf.workers === null && !freeWorkers) || cf.r2 === null) && (
                  <p className="text-xs text-muted-foreground">— indique que Cloudflare n’a fourni aucune ligne pour ce service.</p>
                )}
              </>}
              <ReadingStatus reading={results?.cloudflare} setup="Vérifier l’accès en lecture à la facturation Cloudflare (Billing Read)." />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle className="flex items-center gap-2"><Database aria-hidden className="size-5 text-primary" /> Convex</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            <Stat label="Appels du déploiement">{usage ? usage.calls.toLocaleString("fr-FR") : "—"}</Stat>
            <Stat label="Calcul des actions">{usage ? usage.gbHours.toLocaleString("fr-FR") + " Go·h" : "—"}</Stat>
            <Stat label="Lectures et écritures">{usage ? formatFileSize(Math.round(usage.dbGB * 1e9)) : "—"}</Stat>
            <Stat label="Données sortantes">{usage ? formatFileSize(Math.round(usage.egressGB * 1e9)) : "—"}</Stat>
            <div className="space-y-2 border-t pt-3">
              <Stat label="Coût estimé sur ces mesures">{amount(usage?.estimatedUSD ?? null)}</Stat>
              <p className="text-xs leading-relaxed text-muted-foreground">
                Hypothèse Starter en Irlande, hors stockage et autres déploiements de l’équipe.
              </p>
              <ReadingStatus reading={results?.convex} setup="Un jeton de lecture est nécessaire pour la collecte automatique." />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle className="flex items-center gap-2"><WalletCards aria-hidden className="size-5 text-primary" />
            Polar {polar?.sandbox && <span className="text-sm text-accent-foreground">Simulation · sandbox</span>}
          </CardTitle></CardHeader>
          <CardContent className="space-y-3">
            <Stat label="Commandes">{polar?.orders.toLocaleString("fr-FR") ?? "—"}</Stat>
            <Stat label="Revenus">{amount(polar?.revenue ?? null, polar?.currency)}</Stat>
            <Stat label="Revenus nets">{amount(polar?.net ?? null, polar?.currency)}</Stat>
            {polar && <p className="text-xs text-muted-foreground">{polar.filtered ? "Produits configurés" : "Toute l’organisation Polar"}</p>}
            <ReadingStatus reading={results?.polar} setup="Vérifier le jeton Polar et le droit metrics:read." />
            <div className="space-y-2 border-t pt-3">
              <Stat label="Marge variable estimée">{margin ? amount(net - budget.total, "EUR") : "—"}</Stat>
              <p className="text-xs leading-relaxed text-muted-foreground">
                {margin ? "Revenus nets moins les dépenses retenues pour le budget. Hors frais fixes." :
                  "Calcul disponible lorsque les périodes coïncident et que le relevé de production est récent et limité à Fugace."}
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </section>
  );
}
