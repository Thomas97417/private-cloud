"use node";

import { v } from "convex/values";

import { internal } from "../_generated/api";
import { internalAction } from "../_generated/server";
import { readBill } from "./cloudflare";
import { readConvex } from "./convexUsage";
import { readInventory } from "./inventory";
import { readPolar } from "./polarMetrics";
import { capture } from "./request";
import { readWorker, readWorkersPlan } from "./workers";

export const collect = internalAction({
  args: { startedAt: v.number() },
  handler: async (ctx, { startedAt }) => {
    const day = new Date(startedAt).toISOString().slice(0, 10);
    const [inventory, cloudflare, worker, workersPlan, convex, polar] = await Promise.all([
      capture(readInventory), capture(() => readBill(day)), capture(() => readWorker(startedAt)),
      capture(readWorkersPlan), capture(readConvex), capture(() => readPolar(day)),
    ]);
    await ctx.runMutation(internal.finance.store.finish, {
      startedAt, results: { inventory, cloudflare, worker, workersPlan, convex, polar },
    });
  },
});
