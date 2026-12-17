import { z } from "zod";

import { cloudflareCycle, dayKey, daysBetween, monthlyCycle, type Cycle } from "./cycle";
import type { Reading } from "./records";
import { fetchJson, required, SyncError } from "./request";

export function accountId() {
  const account = process.env.CLOUDFLARE_ACCOUNT_ID?.trim() ||
    process.env.R2_TRANSFERS_ENDPOINT?.match(/^https:\/\/([a-f0-9]{32})\./i)?.[1];
  if (!account || !/^[a-f0-9]{32}$/i.test(account)) throw new SyncError("account");
  return account;
}

const billing = z.object({
  success: z.literal(true),
  result: z.array(z.object({
    BilledCost: z.number(),
    BillingCurrency: z.literal("USD"),
    BillingPeriodStart: z.string().nullish(),
    BillingPeriodEnd: z.string().nullish(),
    ChargePeriodStart: z.string(),
    ServiceFamilyName: z.string().nullish(),
    x_ProductFamilyId: z.string().nullish(),
    x_BillableMetricId: z.string().nullish(),
  })),
});

export function parseBill(input: unknown, day: string, apiVersion: "v1" | "v2" = "v2", priorCycle?: Cycle): Reading<"cloudflare"> {
  const parsed = billing.safeParse(input);
  if (!parsed.success) throw new SyncError("format");
  const periods = new Set<string>();
  let cycle = cloudflareCycle(day, priorCycle);
  for (const row of parsed.data.result) {
    const relevant = [row.x_ProductFamilyId, row.ServiceFamilyName, row.x_BillableMetricId]
      .some(value => value && /^(r2|workers)/i.test(value));
    if (!row.BillingPeriodStart || !relevant) continue;
    const start = row.BillingPeriodStart.slice(0, 10);
    if (!Number.isFinite(Date.parse(start))) throw new SyncError("period");
    const end = row.BillingPeriodEnd?.slice(0, 10) ??
      (cycle.start === start ? cycle.end : monthlyCycle(start, Number(start.slice(-2))).end);
    const length = daysBetween(start, end);
    if (!(length > 0 && length <= 31)) throw new SyncError("period");
    if (start > day || end <= day) continue;
    periods.add(start + "/" + end);
    cycle = { start, end };
  }
  // Ne jamais additionner des abonnements aux cycles incompatibles.
  if (periods.size > 1) throw new SyncError("period");
  let r2: number | null = null;
  let workers: number | null = null;
  let total = 0, through = "";
  for (const row of parsed.data.result) {
    const timestamp = Date.parse(row.ChargePeriodStart);
    if (!Number.isFinite(timestamp)) throw new SyncError("format");
    const date = dayKey(timestamp);
    if (date < cycle.start) continue;
    if (row.BillingPeriodEnd && row.BillingPeriodEnd.slice(0, 10) <= day) continue;
    if (date > day) throw new SyncError("period");
    if (date > through) through = date;
    const metric = row.x_BillableMetricId?.toLowerCase() ?? "";
    const family = (row.x_ProductFamilyId || row.ServiceFamilyName)?.trim().toLowerCase();
    total += row.BilledCost;
    if (family === "r2" || metric.startsWith("r2_")) r2 = (r2 ?? 0) + row.BilledCost;
    else if (family === "workers" || family === "workers standard" || metric.startsWith("workers_standard_")) {
      workers = (workers ?? 0) + row.BilledCost;
    }
  }
  if (!through) throw new SyncError("empty");
  return { apiVersion, r2, workers, total, through, cycle, confirmed: periods.size === 1 };
}

export async function readBill(day: string, priorCycle?: Cycle) {
  const auth = "Bearer " + required(process.env.CLOUDFLARE_BILLING_TOKEN);
  const base = "https://api.cloudflare.com/client/v4/accounts/" + accountId();
  const first = dayKey(Date.parse(day) - 30 * 86_400_000);
  try {
    const response = await fetchJson(base + "/billable/usage", auth, {
      Metric: "cost",
      TimePeriod: {
        From: first + "T00:00:00Z",
        To: new Date(Date.parse(day) + 86_400_000).toISOString(),
      },
    });
    return parseBill(response, day, "v2", priorCycle);
  } catch (error) {
    // Respecter les quotas et ne pas masquer une devise ou une période invalide.
    if (error instanceof SyncError && !/^(denied|empty|http-(404|405|410|5\d\d))$/.test(error.message)) {
      throw error;
    }
  }
  // La v1 sélectionne les cycles par date de début.
  const from = day.slice(0, 8) + "01";
  const previous = new Date(from);
  const prior = dayKey(previous.setUTCMonth(previous.getUTCMonth() - 1));
  const response = await fetchJson(base + "/billable-usage?from=" + prior + "&to=" + day, auth);
  return parseBill(response, day, "v1", priorCycle);
}
