import { z } from "zod";

import { dayKey } from "../guard/usage";
import { accountId } from "./cloudflare";
import type { Reading } from "./records";
import { fetchJson, required, SyncError } from "./request";

const subscriptions = z.object({
  success: z.literal(true),
  result_info: z.object({ total_count: z.number() }).optional(),
  result: z.array(z.object({
    rate_plan: z.object({ id: z.string(), public_name: z.string(), is_contract: z.boolean().optional() }),
    component_values: z.array(z.object({ name: z.string() })).nullish(),
  })).nonempty(),
});

export async function readWorkersPlan() {
  const token = required(process.env.CLOUDFLARE_BILLING_TOKEN);
  const url = "https://api.cloudflare.com/client/v4/accounts/" + accountId() + "/subscriptions";
  const parsed = subscriptions.safeParse(await fetchJson(url, "Bearer " + token));
  if (!parsed.success) throw new SyncError("format");
  const { result, result_info } = parsed.data;
  if (result_info && result_info.total_count > result.length) throw new SyncError("partial");

  // Workers Free est inclus par défaut. Un abonnement Workers distinct prime
  // sur le forfait général du compte, même si ce dernier est gratuit.
  const hasWorkers = result.some(({ rate_plan, component_values }) =>
    /workers?/i.test(rate_plan.id + " " + rate_plan.public_name) ||
    component_values?.some(c => /^workers?_/.test(c.name)));
  if (hasWorkers) return "subscribed" as const;
  if (result.some(s => s.rate_plan.is_contract) || !result.some(s => s.rate_plan.id === "free")) {
    return "unknown" as const;
  }
  return "free" as const;
}

const analytics = z.object({
  errors: z.array(z.unknown()).max(0).nullish(),
  data: z.object({ viewer: z.object({ accounts: z.array(z.object({
    today: z.array(z.object({ sum: z.object({ requests: z.number().nonnegative() }) })).max(1),
    workersInvocationsAdaptive: z.array(z.object({
      sum: z.object({ requests: z.number().nonnegative(), errors: z.number().nonnegative() }),
    })).max(1),
  })).length(1) }) }),
});

export async function readWorker(now: number): Promise<Reading<"worker">> {
  const token = required(process.env.CLOUDFLARE_ANALYTICS_TOKEN);
  const name = process.env.CLOUDFLARE_WORKER_NAME?.trim() || "private-cloud";
  const day = dayKey(now);
  const result = await fetchJson("https://api.cloudflare.com/client/v4/graphql", "Bearer " + token, {
    query: `query Usage($account: string!, $name: string!, $start: Time!, $midnight: Time!, $end: Time!) {
      viewer { accounts(filter: { accountTag: $account }) {
        today: workersInvocationsAdaptive(limit: 1, filter: {
          datetime_geq: $midnight, datetime_lt: $end
        }) { sum { requests } }
        workersInvocationsAdaptive(limit: 1, filter: {
          scriptName: $name, datetime_geq: $start, datetime_lt: $end
        }) { sum { requests errors } }
      } }
    }`,
    variables: { account: accountId(), name, start: new Date(now - 86_400_000).toISOString(),
      midnight: day + "T00:00:00Z", end: new Date(now).toISOString() },
  });
  const parsed = analytics.safeParse(result);
  if (!parsed.success) throw new SyncError("analytics");
  const account = parsed.data.data.viewer.accounts[0]!;
  const stats = account.workersInvocationsAdaptive[0]?.sum ?? { requests: 0, errors: 0 };
  return { name, ...stats, daily: { day, requests: account.today[0]?.sum.requests ?? 0 } };
}
