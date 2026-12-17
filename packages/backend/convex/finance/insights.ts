import { convexCostUSD, operationCostUSD, usdPerEuro } from "../../shared/infrastructure";
import { cycleCosts, estimate } from "../guard/usage";
import { bucketCost } from "./budget";
import { daysBetween } from "./cycle";
import type { snapshot } from "./snapshot";

type Snapshot = Awaited<ReturnType<typeof snapshot>>;

export function forecast({ rows, cloud, month, today, budget, report, measured: operations }: Snapshot) {
  const local = cycleCosts(rows, cloud, month, today.day);
  const measured = report?.results?.convex.value;
  const scale = daysBetween(month.start, month.end) / (daysBetween(month.start, today.day) + 1);
  const convex = measured ? convexCostUSD(measured.calls * scale, measured.gbHours * scale,
    measured.dbGB * scale, measured.egressGB * scale, true) / usdPerEuro : 0;
  const rate = daysBetween(cloud.start, cloud.end) / (daysBetween(cloud.start, today.day) + 1);
  // Les tarifs par paliers s’appliquent après extrapolation des volumes.
  return Math.max(budget.r2, bucketCost(local, operations, rate)) + Math.max(budget.workers, local.workers) +
    Math.max(budget.convex, local.convex, convex);
}

export function deviations({ rows, cloud, budget, costs, report, measured }: Snapshot) {
  const results = report?.results;
  const gaps: { service: string; local: number; observed: number; through: string }[] = [];
  function compare(service: string, local: number, usd: number | null, through: string) {
    if (usd === null) return;
    const observed = usd / usdPerEuro;
    if (Math.abs(observed - local) >= Math.max(1, local * 0.25)) {
      gaps.push({ service, local, observed, through });
    }
  }
  const fresh = (reading?: { at?: number; error?: string }) =>
    reading?.at && (!reading.error || reading.error === "manual") && Date.now() - reading.at < 7_200_000;
  const cf = results?.cloudflare.value;
  if (budget.dedicated && cf && fresh(results?.cloudflare)) {
    const local = estimate(rows.filter(r => r.day >= cloud.start && r.day <= cf.through),
      daysBetween(cloud.start, cloud.end));
    compare("R2", local.r2, cf.r2, cf.through);
    compare("Workers", local.workers, cf.workers, cf.through);
  }
  const operations = results?.operations;
  if (!budget.dedicated && measured && operations?.at && fresh(operations)) {
    compare("Opérations R2 du bucket", operationCostUSD(costs.writes, costs.reads) / usdPerEuro,
      operationCostUSD(measured.bucket.a, measured.bucket.b), new Date(operations.at).toISOString().slice(0, 10));
  }
  const convex = results?.convex;
  if (convex?.value && fresh(convex)) {
    compare("Convex", costs.convex, convex.value.estimatedUSD, new Date(convex.at!).toISOString().slice(0, 10));
  }
  return gaps;
}
