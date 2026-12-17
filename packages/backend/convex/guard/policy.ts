import { ConvexError, v } from "convex/values";

export const limitFields = {
  storageGB: v.number(),
  dailyTransfers: v.number(),
  freePercent: v.number(),
  budgetEUR: v.number(),
  emergencyPercent: v.optional(v.number()),
};

export const defaults = {
  storageGB: 1_000,
  dailyTransfers: 3_000,
  freePercent: 80,
  budgetEUR: 25,
  emergencyPercent: 150,
  paused: false,
  revision: 0,
};

export function validateLimits(limits: Omit<typeof defaults, "paused" | "revision">) {
  for (const [field, value] of Object.entries(limits)) {
    const min = field === "emergencyPercent" ? 100 : 1;
    const max = field === "freePercent" ? 100 : field === "emergencyPercent" ? 1000 : 1_000_000;
    if (!Number.isSafeInteger(value) || value < min || value > max) {
      throw new ConvexError("Choisissez des entiers positifs dans les limites indiquées.");
    }
  }
}

export function isAdmin(userId: string) {
  return process.env.FUGACE_ADMIN_USER_IDS?.split(",").some((id) => id.trim() === userId) ?? false;
}

export function availability(
  limits: typeof defaults,
  bytes: number,
  count: number,
  cost: number,
  incoming?: number,
) {
  const capacity = limits.storageGB * 1e9;
  const full = (used: number, max: number, extra: number) =>
    used >= max || (incoming !== undefined && used + extra > max);
  if (limits.paused) return "paused";
  if (cost >= limits.budgetEUR * limits.emergencyPercent / 100) return "emergency";
  if (full(bytes, capacity, incoming ?? 0)) return "storage";
  if (full(count, limits.dailyTransfers, 1)) return "count";
  if (cost >= limits.budgetEUR) return "budget";
  if (full(bytes, capacity / 100 * limits.freePercent, incoming ?? 0) ||
      full(count, Math.ceil(limits.dailyTransfers * limits.freePercent / 100), 1)) return "reserve";
  return "open";
}

export const pauseMessage = "Les nouveaux envois sont temporairement suspendus. Les liens existants restent accessibles.";
