import { ConvexError, v } from "convex/values";

import { internal } from "../_generated/api";
import { internalMutation, type MutationCtx, type QueryCtx } from "../_generated/server";
import { dayKey } from "../guard/usage";
import { parseUsage } from "./convexUsage";
import { reports, syncTimeout, type Reports } from "./records";

export function currentReport(ctx: QueryCtx, now = Date.now()) {
  const month = dayKey(now).slice(0, 7);
  return ctx.db.query("financeReports").withIndex("by_month", q => q.eq("month", month)).unique();
}

export async function begin(ctx: MutationCtx, manual: boolean) {
  const startedAt = Date.now();
  const current = await currentReport(ctx, startedAt);
  const wait = current?.finishedAt ? 60_000 : syncTimeout;
  if (current && startedAt - current.startedAt < wait) {
    if (manual) throw new ConvexError("Synchronisation récente ou en cours. Patientez avant de réessayer.");
    return;
  }
  if (current) await ctx.db.patch(current._id, { startedAt, finishedAt: undefined });
  else await ctx.db.insert("financeReports", { startedAt, month: dayKey(startedAt).slice(0, 7) });
  await ctx.scheduler.runAfter(0, internal.finance.sync.collect, { startedAt });
}

export const hourly = internalMutation({ args: {}, handler: ctx => begin(ctx, false) });

function keepLast<T extends { error?: string; at?: number }>(next: T, previous?: T) {
  if (!next.error || !previous?.at) return next;
  if (next.error === "missing" && previous.error === "manual") return previous;
  return { ...previous, error: next.error };
}

export function merge(next: Reports, previous?: Reports): Reports {
  return {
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
    const current = await currentReport(ctx);
    if (!current || current.startedAt !== startedAt || current.finishedAt) return;
    await ctx.db.patch(current._id, { finishedAt: Date.now(), results: merge(results, current.results) });
  },
});

// Import alternatif par un opérateur Convex sans clé de déploiement dans l’application.
export const importUsage = internalMutation({
  args: { day: v.string(), usage: v.any() },
  handler: async (ctx, { day, usage }) => {
    const at = Date.now();
    const current = await currentReport(ctx, at);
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
