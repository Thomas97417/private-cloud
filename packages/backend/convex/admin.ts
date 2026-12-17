import { ConvexError, v } from "convex/values";

import { mutation, query, type QueryCtx } from "./_generated/server";
import { authComponent } from "./auth";
import { begin } from "./finance/store";
import { alertsEnabled, reachedThreshold } from "./finance/alerts";
import { deviations, forecast } from "./finance/insights";
import { snapshot } from "./finance/snapshot";
import { capacity, controls } from "./guard/admission";
import { availability, isAdmin, limitFields, validateLimits } from "./guard/policy";
import { cycleCosts } from "./guard/usage";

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
    const data = await snapshot(ctx, bytes);
    const { today, budget, rows, cloud, month } = data;
    const history = rows.map(({ day, transfers, downloads, peakBytes }, i) => ({
      day, transfers, downloads, peakBytes, cumulative: cycleCosts(rows.slice(0, i + 1), cloud, month).total,
    })).reverse();
    const state = ready ? availability(settings, bytes, today.transfers, budget.total) : "initializing";
    const threshold = reachedThreshold(budget.total, settings.budgetEUR, settings.emergencyPercent);
    const { costs, measured, report } = data;
    return {
      settings, bytes, today, costs, budget, state, history, cloud, month, measured, report,
      threshold, alertsEnabled: alertsEnabled(), forecast: forecast(data), deviations: deviations(data),
    } as const;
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
    const current = await controls(ctx);
    validateLimits({ ...limits, emergencyPercent: limits.emergencyPercent ?? current.emergencyPercent });
    if (current.revision !== revision) {
      throw new ConvexError("Les limites ont changé. Vérifiez les nouvelles valeurs.");
    }
    const next = { ...limits, revision: revision + 1 };
    if ("_id" in current) await ctx.db.patch(current._id, next);
    else await ctx.db.insert("transferControls", { ...next, paused: current.paused });
  },
});
