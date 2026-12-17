import { ConvexError } from "convex/values";

import type { TransferPlan } from "../../shared/plans";
import type { TransferFile } from "../../shared/transfers";
import type { Doc } from "../_generated/dataModel";
import type { MutationCtx, QueryCtx } from "../_generated/server";
import { snapshot } from "../finance/snapshot";
import { availability, defaults, pauseMessage } from "./policy";
import { addUpload, recordPeak, updateDay } from "./usage";

export async function controls(ctx: QueryCtx): Promise<typeof defaults | (Doc<"transferControls"> & { emergencyPercent: number })> {
  const row = await ctx.db.query("transferControls").unique();
  return row ? { ...row, emergencyPercent: row.emergencyPercent ?? defaults.emergencyPercent } : defaults;
}

export async function capacity(ctx: QueryCtx) {
  const current = await ctx.db.query("transferCapacity").unique();
  if (current) return current;
  const legacy = await ctx.db.query("transfers").first() ?? await ctx.db.query("transferReservations").first();
  return { bytes: 0, ready: !legacy };
}

// Cette opération et l'insertion du brouillon partagent la même transaction Convex.
export async function admit(ctx: MutationCtx, plan: TransferPlan, files: TransferFile[], bytes: number) {
  const limits = await controls(ctx);
  if (limits.paused) throw new ConvexError(pauseMessage);
  const storage = await capacity(ctx);
  if (!storage.ready) throw new ConvexError("Mise à jour des quotas en cours. Réessayez dans quelques minutes.");
  const { today, budget } = await snapshot(ctx, storage.bytes);
  const state = availability(limits, storage.bytes, today.transfers, budget.total, bytes);
  if (state === "emergency") throw new ConvexError(pauseMessage);
  if (state === "storage" || state === "count") {
    throw new ConvexError("La capacité d’envoi du service est atteinte. Réessayez plus tard.");
  }
  if (state !== "open" && plan === "free") {
    throw new ConvexError("La capacité des envois gratuits est atteinte. Réessayez plus tard.");
  }
  const total = storage.bytes + bytes;
  if ("_id" in storage) await ctx.db.patch(storage._id, { bytes: total });
  else await ctx.db.insert("transferCapacity", { bytes: total, ready: true });
  await updateDay(ctx, day => addUpload(day, files, plan === "free", total));
}

export async function release(ctx: MutationCtx, bytes: number | undefined) {
  if (bytes === undefined) return; // Ancien transfert pas encore comptabilisé.
  const storage = await ctx.db.query("transferCapacity").unique();
  if (!storage || storage.bytes < bytes) throw new Error("Capacité réservée incohérente");
  await recordPeak(ctx, storage.bytes);
  await ctx.db.patch(storage._id, { bytes: storage.bytes - bytes });
}
