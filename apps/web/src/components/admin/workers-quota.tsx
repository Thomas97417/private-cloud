import { QuotaMeter } from "./quota-meter";
import type { Dashboard } from "./sync-status";

type Results = NonNullable<NonNullable<Dashboard["report"]>["results"]>;
const dailyLimit = 100_000;
export function WorkersQuota({ worker, now }: { worker: Results["worker"]; now: number }) {
  const daily = worker.value?.daily;
  if (!daily || daily.day !== new Date(now).toISOString().slice(0, 10)) {
    return <p className="text-xs text-muted-foreground">En attente du relevé du jour.</p>;
  }

  const used = daily.requests;
  return (
    <div className="space-y-1.5">
      <QuotaMeter label="Quota quotidien Workers du compte" used={used} limit={dailyLimit} />
      <p className="text-xs leading-relaxed text-muted-foreground">
        {used >= dailyLimit && <strong className="text-destructive">Quota atteint. </strong>}
        Tous les Workers du compte · remise à zéro à minuit UTC
      </p>
    </div>
  );
}
