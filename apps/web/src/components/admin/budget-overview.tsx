import { r2Included } from "@private-cloud/backend/shared/infrastructure";
import { ChartNoAxesCombined, Database } from "lucide-react";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { QuotaMeter } from "./quota-meter";
import { ReadingStatus, type Dashboard } from "./sync-status";

const eur = new Intl.NumberFormat("fr-FR", { style: "currency", currency: "EUR" });
const date = new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "short", timeZone: "UTC" });
const short = (day: string) => date.format(new Date(day));

export function BudgetOverview({ data }: { data: Dashboard }) {
  const { costs, cloud, month, settings, measured, report, forecast, threshold } = data;
  const readings = report?.results;
  const over = forecast - settings.budgetEUR;
  const operations = measured?.account ?? { a: costs.writes, b: costs.reads };
  return (
    <section aria-label="Suivi du budget" className="grid gap-4 md:grid-cols-2">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <ChartNoAxesCombined className="size-5 text-primary" aria-hidden /> Projection en fin de cycle
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 text-sm">
          <div className="flex flex-wrap items-baseline gap-2 tabular-nums">
            <strong className="text-3xl font-semibold tracking-tight">{eur.format(forecast)}</strong>
            <span className={over > 0 ? "text-destructive" : "text-muted-foreground"}>
              {eur.format(Math.abs(over))} {over > 0 ? "au-dessus du budget" : "de marge sur le budget"}
            </span>
          </div>
          <p className="text-muted-foreground">
            Estimation au rythme moyen actuel, hors frais fixes. Renouvellement Cloudflare le {short(cloud.end)},
            Convex le {short(month.end)} à minuit UTC.
          </p>
          <p className="rounded-lg bg-accent px-3 py-2 text-accent-foreground">
            {threshold > 0 && <strong>Seuil de {threshold} % atteint. </strong>}
            {data.alertsEnabled ? "Alertes e-mail à 50, 75, 90 et 100 % du budget et au seuil d’urgence."
              : "Alertes e-mail à configurer dans Convex."}
          </p>
          {data.deviations.map(gap => (
            <p key={gap.service} role="status" className="text-destructive">
              Écart {gap.service} au {short(gap.through)} · {eur.format(gap.observed)} sur relevé contre {eur.format(gap.local)} estimés.
            </p>
          ))}
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Database className="size-5 text-primary" aria-hidden /> Franchises R2 Standard
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 text-sm">
          <p className="text-muted-foreground">
            {measured ? "Compte entier · opérations réussies" : "Estimation locale Fugace"} depuis le {short(cloud.start)}
            {!readings?.cloudflare.value?.confirmed && " · cycle estimé"}
          </p>
          {(["a", "b"] as const).map(key => (
            <div className="space-y-1" key={key}>
              <div className="flex flex-wrap justify-between gap-1">
                <strong className="font-medium">Classe {key.toUpperCase()}</strong>
                {measured && <span className="text-muted-foreground">dont Fugace · {measured.bucket[key].toLocaleString("fr-FR")}</span>}
              </div>
              <QuotaMeter label={"Franchise R2 classe " + key.toUpperCase()} used={operations[key]} limit={r2Included[key]} />
            </div>
          ))}
          <ReadingStatus reading={readings?.operations} setup="Vérifier l’accès Analytics au compte et au bucket R2." />
        </CardContent>
      </Card>
    </section>
  );
}
