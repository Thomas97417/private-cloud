import { operationCostUSD, usdPerEuro } from "../../shared/infrastructure";
import type { Reading, Reports } from "./records";

type LocalCosts = { r2: number; workers: number; convex: number };

// Les observations et le modèle décrivent les mêmes opérations. Ne pas les additionner.
export function budgetBasis(costs: LocalCosts, results?: Reports) {
  const dedicated = process.env.FUGACE_CLOUDFLARE_DEDICATED === "true";
  const bill = dedicated ? results?.cloudflare.value : undefined;
  const r2 = Math.max(costs.r2, (bill?.r2 ?? 0) / usdPerEuro);
  const workers = Math.max(costs.workers, (bill?.workers ?? 0) / usdPerEuro);
  const convex = Math.max(costs.convex, (results?.convex.value?.estimatedUSD ?? 0) / usdPerEuro);
  return { r2, workers, convex, total: r2 + workers + convex, dedicated, usdPerEuro };
}

// Valoriser une seule fois les opérations communes au modèle et à Analytics.
export function bucketCost(local: { r2: number; writes: number; reads: number },
  operations: Reading<"operations"> | null, factor = 1) {
  if (!operations) return local.r2;
  const writes = Math.max(local.writes, operations.bucket.a * factor);
  const reads = Math.max(local.reads, operations.bucket.b * factor);
  const extra = operationCostUSD(writes, reads) - operationCostUSD(local.writes, local.reads);
  return local.r2 + extra / usdPerEuro;
}
