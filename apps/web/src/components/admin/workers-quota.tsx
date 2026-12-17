import type { Dashboard } from "./sync-status";

type Results = NonNullable<NonNullable<Dashboard["report"]>["results"]>;
const dailyLimit = 100_000;
const number = new Intl.NumberFormat("fr-FR");
const percent = new Intl.NumberFormat("fr-FR", { style: "percent", maximumFractionDigits: 3 });

export function WorkersQuota({ worker, now }: { worker: Results["worker"]; now: number }) {
  const daily = worker.value?.daily;
  if (!daily || daily.day !== new Date(now).toISOString().slice(0, 10)) {
    return <p className="text-xs text-muted-foreground">En attente du relevé du jour.</p>;
  }

  const used = daily.requests;
  const ratio = used / dailyLimit;
  const count = number.format(used) + " / " + number.format(dailyLimit);
  return (
    <div className="space-y-1.5">
      <div className="flex flex-wrap justify-between gap-x-2 text-sm tabular-nums">
        <span>{count} requêtes</span>
        <strong className={ratio >= 0.9 ? "text-destructive" : "text-primary"}>{percent.format(ratio)}</strong>
      </div>
      <div role="meter" aria-label="Quota quotidien Workers du compte"
        aria-valuenow={Math.min(used, dailyLimit)} aria-valuemin={0} aria-valuemax={dailyLimit}
        aria-valuetext={count + " requêtes"}
        className="h-2 overflow-hidden rounded-full bg-secondary">
        <div className={ratio >= 0.9 ? "h-full bg-destructive" : "h-full bg-primary"}
          style={{ width: Math.min(ratio * 100, 100) + "%", minWidth: used > 0 ? 2 : 0 }} />
      </div>
      <p className="text-xs leading-relaxed text-muted-foreground">
        {used >= dailyLimit && <strong className="text-destructive">Quota atteint. </strong>}
        Tous les Workers du compte · remise à zéro à minuit UTC
      </p>
    </div>
  );
}
