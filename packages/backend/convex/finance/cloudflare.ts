import { z } from "zod";

import { dayKey } from "../guard/usage";
import type { Reading } from "./records";
import { fetchJson, required, SyncError } from "./request";

function accountId() {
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
    ChargePeriodStart: z.string(),
    ServiceFamilyName: z.string().nullish(),
    x_ProductFamilyId: z.string().optional(),
    x_BillableMetricId: z.string().optional(),
  })),
});

export function parseBill(input: unknown, day: string, apiVersion: "v1" | "v2" = "v2"): Reading<"cloudflare"> {
  const parsed = billing.safeParse(input);
  if (!parsed.success) throw new SyncError("format");
  const first = day.slice(0, 8) + "01";
  let r2: number | null = null;
  let workers: number | null = null;
  let total = 0, through = "";
  for (const row of parsed.data.result) {
    const timestamp = Date.parse(row.ChargePeriodStart);
    if (!Number.isFinite(timestamp)) throw new SyncError("format");
    const date = dayKey(timestamp);
    if (apiVersion === "v1" && date < first) continue;
    if (date < first || date > day) throw new SyncError("period");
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
  return { apiVersion, r2, workers, total, through };
}

export async function readBill(day: string) {
  const auth = "Bearer " + required(process.env.CLOUDFLARE_BILLING_TOKEN);
  const base = "https://api.cloudflare.com/client/v4/accounts/" + accountId();
  const first = day.slice(0, 8) + "01";
  try {
    const response = await fetchJson(base + "/billable/usage", auth, {
      Metric: "cost",
      TimePeriod: {
        From: first + "T00:00:00Z",
        To: new Date(Date.parse(day) + 86_400_000).toISOString(),
      },
    });
    return parseBill(response, day, "v2");
  } catch (error) {
    // Respecter les quotas et ne pas masquer une devise ou une période invalide.
    if (error instanceof SyncError && !/^(denied|empty|http-(404|405|410|5\d\d))$/.test(error.message)) {
      throw error;
    }
  }
  // La v1 sélectionne les cycles par date de début. Inclure le cycle à cheval
  // sur deux mois, puis ne sommer que les jours du mois civil UTC.
  const previous = new Date(first);
  const from = dayKey(previous.setUTCMonth(previous.getUTCMonth() - 1));
  const response = await fetchJson(base + "/billable-usage?from=" + from + "&to=" + day, auth);
  return parseBill(response, day, "v1");
}

const analytics = z.object({
  errors: z.array(z.unknown()).max(0).nullish(),
  data: z.object({ viewer: z.object({ accounts: z.array(z.object({
    workersInvocationsAdaptive: z.array(z.object({
      sum: z.object({ requests: z.number().nonnegative(), errors: z.number().nonnegative() }),
    })).max(1),
  })).length(1) }) }),
});

export async function readWorker(now: number): Promise<Reading<"worker">> {
  const token = required(process.env.CLOUDFLARE_ANALYTICS_TOKEN);
  const name = process.env.CLOUDFLARE_WORKER_NAME?.trim() || "private-cloud";
  const result = await fetchJson("https://api.cloudflare.com/client/v4/graphql", "Bearer " + token, {
    query: `query Usage($account: string!, $name: string!, $start: Time!, $end: Time!) {
      viewer { accounts(filter: { accountTag: $account }) {
        workersInvocationsAdaptive(limit: 1, filter: {
          scriptName: $name, datetime_geq: $start, datetime_lt: $end
        }) { sum { requests errors } }
      } }
    }`,
    variables: { account: accountId(), name, start: new Date(now - 86_400_000).toISOString(),
      end: new Date(now).toISOString() },
  });
  const parsed = analytics.safeParse(result);
  if (!parsed.success) throw new SyncError("analytics");
  const stats = parsed.data.data.viewer.accounts[0]?.workersInvocationsAdaptive[0]?.sum;
  if (!stats) throw new SyncError("empty");
  return { name, ...stats };
}
