import { api } from "@private-cloud/backend/convex/_generated/api";
import { useQuery } from "convex/react";
import { ArrowUpFromLine, HardDrive, ReceiptEuro, ShieldCheck, Wallet, type LucideIcon } from "lucide-react";

import Loader from "@/components/loader";
import { PageHeading } from "@/components/page-heading";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatFileSize } from "@/lib/transfer-format";
import { BudgetOverview } from "./budget-overview";
import { ProviderReadings } from "./provider-readings";
import { UsageHistory } from "./usage-history";
import { LimitsForm } from "./limits-form";
import { PauseButton } from "./pause-button";

const number = new Intl.NumberFormat("fr-FR");
const eur = new Intl.NumberFormat("fr-FR", { style: "currency", currency: "EUR" });
const status = {
  initializing: "Comptage des transferts existants en cours. Les nouveaux envois reprendront ensuite.",
  open: "Envois ouverts sur toutes les offres",
  paused: "Nouveaux envois suspendus manuellement pour toutes les offres",
  storage: "Stockage saturé. Reprise automatique après la suppression des fichiers.",
  count: "Plafond quotidien atteint pour toutes les offres. Reprise à minuit UTC.",
  budget: "Gratuit suspendu. Budget estimé atteint.",
  emergency: "Seuil d’urgence atteint. Tous les nouveaux envois sont suspendus.",
  reserve: "Gratuit suspendu. La capacité restante est réservée à Plus et Pro.",
};

function Metric({ title, icon: Icon, value, limit, ratio, hint }: {
  title: string; icon: LucideIcon; value: string; limit: string; ratio: number; hint: string;
}) {
  return (
    <Card size="sm">
      <CardContent className="space-y-3">
        <h2 className="flex items-center gap-2 text-sm font-medium">
          <Icon className="size-4 text-primary" aria-hidden /> {title}
        </h2>
        <div className="flex flex-wrap items-baseline gap-x-2 tabular-nums">
          <strong className="text-3xl font-semibold tracking-tight">{value}</strong>
          <span className="text-sm text-muted-foreground">/ {limit}</span>
        </div>
        <div aria-hidden className="h-1.5 overflow-hidden rounded-full bg-secondary">
          <div className={ratio >= 1 ? "h-full bg-destructive" : "h-full bg-primary"}
            style={{ width: Math.min(100, ratio * 100) + "%" }} />
        </div>
        <p className="text-xs text-muted-foreground">{hint}</p>
      </CardContent>
    </Card>
  );
}

export function AdminDashboard() {
  const data = useQuery(api.admin.dashboard);
  if (!data) return <Loader />;
  const { bytes, settings, state, costs, today, budget } = data;
  const breakdown = [
    ["Cloudflare R2", budget.r2], ["Cloudflare Workers", budget.workers], ["Convex", budget.convex],
  ] as const;
  return (
    <main className="site-container space-y-6 py-9 sm:py-12">
      <div className="flex flex-wrap items-center justify-between gap-5">
        <PageHeading title="Administration" />
        <PauseButton key={String(settings.paused)} paused={settings.paused} />
      </div>
      <p role="status" className="flex items-center gap-2 text-sm font-medium text-accent-foreground">
        <ShieldCheck aria-hidden className="size-5 shrink-0" /> {status[state]}
      </p>
      <div className="grid gap-4 md:grid-cols-3">
        <Metric title="Dépenses variables estimées" icon={Wallet} value={eur.format(budget.total)}
          limit={eur.format(settings.budgetEUR)} ratio={budget.total / settings.budgetEUR}
          hint={"Seuil d’urgence à " + eur.format(settings.budgetEUR * settings.emergencyPercent / 100)} />
        <Metric title="Stockage réservé" icon={HardDrive} value={formatFileSize(bytes)}
          limit={number.format(settings.storageGB) + " Go"} ratio={bytes / (settings.storageGB * 1e9)}
          hint={"Pic du jour de " + formatFileSize(today.peakBytes)} />
        <Metric title="Transferts du jour" icon={ArrowUpFromLine} value={number.format(today.transfers)}
          limit={number.format(settings.dailyTransfers)} ratio={today.transfers / settings.dailyTransfers}
          hint={number.format(today.freeTransfers) + " sur le gratuit · remise à zéro à 00 h UTC"} />
      </div>
      <BudgetOverview data={data} />
      <ProviderReadings data={data} />
      <div className="grid items-start gap-5 lg:grid-cols-[1fr_1.2fr]">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <ReceiptEuro aria-hidden className="size-5 text-primary" /> Dépenses retenues pour le budget
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <dl className="divide-y text-sm">
              {breakdown.map(([name, cost]) => (
                <div className="flex justify-between gap-2 py-3 first:pt-0" key={name}>
                  <dt>{name}</dt><dd className="font-semibold tabular-nums">{eur.format(cost)}</dd>
                </div>
              ))}
            </dl>
            <p className="rounded-lg bg-accent px-3 py-2.5 text-sm text-accent-foreground">
              {number.format(costs.transfers)} envois réservés · {number.format(costs.downloads)} téléchargements autorisés
            </p>
            <p className="text-sm leading-relaxed text-muted-foreground">
              Pour chaque service, le montant le plus élevé entre estimation locale et relevé comparable est retenu.
              {!budget.dedicated && " Compte partagé, seuls les volumes du bucket Fugace peuvent relever l’estimation R2."}
              {" "}Hors abonnements fixes. Taux indicatif de {budget.usdPerEuro.toLocaleString("fr-FR", { maximumFractionDigits: 4 })} $ pour 1 €.
              Les factures peuvent dépasser ce montant.
            </p>
          </CardContent>
        </Card>
        <LimitsForm key={settings.revision} settings={settings} />
      </div>
      <UsageHistory rows={data.history} />
    </main>
  );
}
