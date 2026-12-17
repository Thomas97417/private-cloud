import { ConvexError, v } from "convex/values";

import { mutation, query, type QueryCtx } from "./_generated/server";
import { authComponent } from "./auth";
import { begin, currentReport } from "./finance/store";
import { budgetBasis } from "./finance/budget";
import { capacity, controls } from "./guard/admission";
import { availability, isAdmin, limitFields, validateLimits } from "./guard/policy";
import { estimate, monthUsage } from "./guard/usage";

async function requireAdmin(ctx: QueryCtx) {
  const user = await authComponent.safeGetAuthUser(ctx);
  if (!user || !isAdmin(user._id)) throw new ConvexError("Accès réservé à l’administration.");
}

export const dashboard = query({
  args: {},
  handler: async (ctx) => {
    await requireAdmin(ctx);
    const settings = await controls(ctx);
    const { bytes, ready } = await capacity(ctx);
    const { today, costs, rows, length } = await monthUsage(ctx, bytes);
    const history = rows.map(({ day, transfers, downloads, peakBytes }, i) => ({
      day, transfers, downloads, peakBytes, cumulative: estimate(rows.slice(0, i + 1), length).total,
    })).reverse();
    const report = await currentReport(ctx);
    const budget = budgetBasis(costs, report?.results);
    const state = ready ? availability(settings, bytes, today.transfers, budget.total) : "initializing";
    return { settings, bytes, today, costs, state, history, budget, report } as const;
  },
});

export const syncNow = mutation({
  args: {},
  handler: async (ctx) => {
    await requireAdmin(ctx);
    await begin(ctx, true);
  },
});

// Le bouton d'urgence ne réécrit jamais les seuils en cours d'édition.
export const setPaused = mutation({
  args: { paused: v.boolean() },
  handler: async (ctx, { paused }) => {
    await requireAdmin(ctx);
    const current = await controls(ctx);
    if ("_id" in current) await ctx.db.patch(current._id, { paused });
    else await ctx.db.insert("transferControls", { ...current, paused });
  },
});

export const setLimits = mutation({
  args: { ...limitFields, revision: v.number() },
  handler: async (ctx, { revision, ...limits }) => {
    await requireAdmin(ctx);
    validateLimits(limits);
    const current = await controls(ctx);
    if (current.revision !== revision) {
      throw new ConvexError("Les limites ont changé. Vérifiez les nouvelles valeurs.");
    }
    const next = { ...limits, revision: revision + 1 };
    if ("_id" in current) await ctx.db.patch(current._id, next);
    else await ctx.db.insert("transferControls", { ...next, paused: current.paused });
  },
});
