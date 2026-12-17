import { Resend } from "@convex-dev/resend";

import { components } from "../_generated/api";
import { internalMutation } from "../_generated/server";
import { capacity, controls } from "../guard/admission";
import { forecast } from "./insights";
import { snapshot } from "./snapshot";

export function alertsEnabled() {
  return Boolean(process.env.FUGACE_BUDGET_EMAIL?.trim() && process.env.RESEND_API_KEY && process.env.EMAIL_FROM);
}

export function reachedThreshold(total: number, budget: number, emergency: number) {
  return [emergency, 100, 90, 75, 50].find(percent => total >= budget * percent / 100) ?? 0;
}

export const check = internalMutation({
  args: {},
  handler: async ctx => {
    if (!alertsEnabled()) return;
    const settings = await controls(ctx);
    const data = await snapshot(ctx, (await capacity(ctx)).bytes);
    const { budget, cloud, month } = data;
    const threshold = reachedThreshold(budget.total, settings.budgetEUR, settings.emergencyPercent);
    if (!threshold) return;
    const previous = await ctx.db.query("budgetAlerts").withIndex("by_cycle",
      q => q.eq("cycleStart", cloud.start)).unique();
    if (previous && previous.threshold >= threshold) return;
    const effect = threshold >= settings.emergencyPercent ? "Tous les nouveaux envois sont suspendus."
      : threshold >= 100 ? "Les nouveaux envois gratuits sont suspendus." : "Vérifiez les dépenses dans Administration.";
    const resend = new Resend(components.resend, { testMode: false });
    await resend.sendEmail(ctx, {
      from: process.env.EMAIL_FROM!, to: process.env.FUGACE_BUDGET_EMAIL!.trim(),
      subject: "Fugace · Seuil de " + threshold + " % du budget atteint",
      text: [
        "Dépenses variables retenues : " + budget.total.toFixed(2) + " € sur " + settings.budgetEUR + " €.",
        "Projection en fin de cycle : " + forecast(data).toFixed(2) + " € hors frais fixes.",
        "Renouvellements UTC : Cloudflare le " + cloud.end + ", Convex le " + month.end + ".",
        effect,
      ].join("\n"),
    });
    // La mise en file Resend et le marquage du palier sont atomiques.
    const record = { threshold, queuedAt: Date.now() };
    if (previous) await ctx.db.patch(previous._id, record);
    else await ctx.db.insert("budgetAlerts", { cycleStart: cloud.start, ...record });
  },
});
