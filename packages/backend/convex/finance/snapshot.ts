import type { QueryCtx } from "../_generated/server";
import { cycleUsage } from "../guard/usage";
import { budgetBasis, bucketCost } from "./budget";
import { cloudflareCycle, dayKey } from "./cycle";
import { currentReport } from "./store";

// Même calcul pour les admissions, l’administrateur et les notifications.
export async function snapshot(ctx: QueryCtx, bytes: number) {
  const day = dayKey(Date.now());
  const report = await currentReport(ctx);
  const bill = report?.results?.cloudflare.value;
  const cloud = cloudflareCycle(day, report?.results?.cloudCycle ?? bill?.cycle);
  const usage = await cycleUsage(ctx, bytes, day, cloud);
  const operations = report?.results?.operations;
  const measured = operations?.value?.start === cloud.start ? operations.value : null;
  const { costs } = usage;
  const budget = budgetBasis({ ...costs, r2: bucketCost(costs, measured) }, report?.results);
  return { ...usage, budget, report, measured };
}
