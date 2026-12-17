import { internal } from "../_generated/api";
import { internalMutation } from "../_generated/server";
import { dayKey, recordPeak, updateDay } from "./usage";

// Reprise bornée des réservations antérieures au déploiement. Les liens restent
// lisibles pendant le comptage. Une purge peut intervenir entre deux lots.
export const initialize = internalMutation({
  args: {},
  handler: async (ctx) => {
    const current = await ctx.db.query("transferCapacity").unique();
    if (current?.ready) return recordPeak(ctx, current.bytes);
    const start = Date.parse(dayKey(Date.now()) + "T00:00:00Z");
    const transfers = await ctx.db.query("transfers")
      .withIndex("by_reserved_bytes", q => q.eq("reservedBytes", undefined)).take(64);
    const reservations = await ctx.db.query("transferReservations")
      .withIndex("by_counted", q => q.eq("counted", undefined).gte("_creationTime", start)).take(250);
    let bytes = current?.bytes ?? 0;
    for (const transfer of transfers) {
      const reservedBytes = transfer.files.reduce((sum, file) => sum + file.size, 0);
      await ctx.db.patch(transfer._id, { reservedBytes });
      bytes += reservedBytes;
    }
    for (const row of reservations) await ctx.db.patch(row._id, { counted: true });
    const ready = transfers.length < 64 && reservations.length < 250;
    if (current) await ctx.db.patch(current._id, { bytes, ready });
    else await ctx.db.insert("transferCapacity", { bytes, ready });
    if (bytes || reservations.length) {
      await updateDay(ctx, day => {
        day.transfers += reservations.length;
        day.peakBytes = Math.max(day.peakBytes, bytes);
      });
    }
    if (!ready) await ctx.scheduler.runAfter(0, internal.guard.bootstrap.initialize, {});
  },
});
