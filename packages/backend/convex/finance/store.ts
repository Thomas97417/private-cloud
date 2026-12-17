import { ConvexError, v } from "convex/values";

import { internal } from "../_generated/api";
import { internalMutation, type MutationCtx, type QueryCtx } from "../_generated/server";
import { reportFailure } from "../sentry";
import { cloudflareCycle, dayKey } from "./cycle";
import { parseUsage } from "./convexUsage";
import { reports, syncTimeout, type Reports } from "./records";

function monthReport(ctx: QueryCtx, now = Date.now()) {
  const month = dayKey(now).slice(0, 7);
  return ctx.db.query("financeReports").withIndex("by_month", q => q.eq("month", month)).unique();
}

// Les relevés Convex et Polar changent au 1er UTC. Un cycle Cloudflare
// peut encore être actif avant la première collecte du nouveau mois.
export async function currentReport(ctx: QueryCtx, now = Date.now()) {
  const day = dayKey(now);
  const current = await monthReport(ctx, now);
  const last = current?.results?.cloudCycle || current?.results?.cloudflare.value
    ? null : await monthReport(ctx, Date.parse(day.slice(0, 8) + "01") - 1);
  const source = current ?? last;
  const previous = current?.results?.cloudflare.value ? current.results : last?.results;
  const cycle = cloudflareCycle(day, current?.results?.cloudCycle ?? previous?.cloudCycle ?? previous?.cloudflare.value?.cycle);
  const bill = previous?.cloudflare.value;
  const active = bill && bill.through >= cycle.start &&
    (bill.cycle?.start ?? bill.through.slice(0, 8) + "01") === cycle.start;
  const operations = current?.results?.operations ?? previous?.operations;
  const activeOperations = operations?.value?.start === cycle.start;
  if (!source || (!current?.results && !active && !activeOperations)) return current;
  const missing = { error: "missing" };
  const results: Reports = {
    inventory: missing, polar: missing, worker: missing, convex: missing,
    ...current?.results, cloudCycle: cycle,
    cloudflare: active ? { ...previous.cloudflare, error: current?.results?.cloudflare.error ?? previous.cloudflare.error }
      : bill ? { error: "period" } : current?.results?.cloudflare ?? missing,
  };
  if (activeOperations) results.operations = operations;
  else if (operations?.value) results.operations = { error: "period" };
  return { ...source, results };
}

export async function begin(ctx: MutationCtx, manual: boolean) {
  const startedAt = Date.now();
  const current = await monthReport(ctx, startedAt);
  const wait = current?.finishedAt ? 60_000 : syncTimeout;
  if (current && startedAt - current.startedAt < wait) {
    if (manual) throw new ConvexError("Synchronisation récente ou en cours. Patientez avant de réessayer.");
    return;
  }
  if (current) await ctx.db.patch(current._id, { startedAt, finishedAt: undefined });
  else await ctx.db.insert("financeReports", { startedAt, month: dayKey(startedAt).slice(0, 7) });
  const cycle = (await currentReport(ctx, startedAt))?.results?.cloudCycle;
  await ctx.scheduler.runAfter(0, internal.finance.sync.collect, { startedAt, cycle });
}

export const hourly = internalMutation({ args: {}, handler: ctx => begin(ctx, false) });

function keepLast<T extends { error?: string; at?: number }>(next: T, previous?: T) {
  if (!next.error || !previous?.at) return next;
  if (next.error === "missing" && previous.error === "manual") return previous;
  return { ...previous, error: next.error };
}

export function merge(next: Reports, previous?: Reports): Reports {
  return {
    cloudCycle: next.cloudCycle ?? next.cloudflare.value?.cycle ?? previous?.cloudCycle,
    operations: next.operations && keepLast(next.operations, previous?.operations),
    inventory: keepLast(next.inventory, previous?.inventory),
    worker: keepLast(next.worker, previous?.worker),
    workersPlan: next.workersPlan,
    cloudflare: keepLast(next.cloudflare, previous?.cloudflare),
    convex: keepLast(next.convex, previous?.convex),
    polar: keepLast(next.polar, previous?.polar),
  };
}

export const finish = internalMutation({
  args: { startedAt: v.number(), results: reports },
  handler: async (ctx, { startedAt, results }) => {
    const current = await monthReport(ctx);
    if (!current || current.startedAt !== startedAt || current.finishedAt) return;
    const previous = await currentReport(ctx);
    await ctx.db.patch(current._id, { finishedAt: Date.now(), results: merge(results, previous?.results) });
    // Report only new failures. An unconfigured provider is not an incident.
    for (const source of ["inventory", "cloudflare", "worker", "workersPlan", "convex", "polar", "operations"] as const) {
      const error = results[source]?.error;
      if (!error || error === "missing" || error === current.results?.[source]?.error) continue;
      await reportFailure(ctx, `finance/store:finish.${source}`, error);
    }
  },
});

// Import alternatif par un opérateur Convex sans clé de déploiement dans l’application.
export const importUsage = internalMutation({
  args: { day: v.string(), usage: v.any() },
  handler: async (ctx, { day, usage }) => {
    const at = Date.now();
    const current = await monthReport(ctx, at);
    if (day !== dayKey(at)) throw new ConvexError("Relancez la collecte pour la journée UTC en cours.");
    if (!current?.results || !current.finishedAt) throw new ConvexError("Lancez d’abord la synchronisation mensuelle.");
    const value = parseUsage(usage);
    const error = process.env.FUGACE_CONVEX_USAGE_TOKEN ? {} : { error: "manual" };
    await ctx.db.patch(current._id, {
      results: { ...current.results, convex: { at, value, ...error } },
    });
    return value;
  },
});
