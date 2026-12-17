"use node";

import { v } from "convex/values";

import { internal } from "../_generated/api";
import { internalAction } from "../_generated/server";
import { monitored } from "../sentry";
import { readBill } from "./cloudflare";
import { readConvex } from "./convexUsage";
import { cloudflareCycle } from "./cycle";
import { readOperations } from "./operations";
import { readInventory } from "./inventory";
import { readPolar } from "./polarMetrics";
import { cycleFields } from "./records";
import { capture } from "./request";
import { readWorker, readWorkersPlan } from "./workers";

export const collect = internalAction({
  args: { startedAt: v.number(), cycle: v.optional(cycleFields) },
  handler: (ctx, { startedAt, cycle }) => monitored(ctx, "finance/sync:collect", async () => {
    const day = new Date(startedAt).toISOString().slice(0, 10);
    const [inventory, cloudflare, worker, workersPlan, convex, polar] = await Promise.all([
      capture(readInventory), capture(() => readBill(day, cycle)), capture(() => readWorker(startedAt)),
      capture(readWorkersPlan), capture(readConvex), capture(() => readPolar(day)),
    ]);
    const cloudCycle = cloudflareCycle(day, cloudflare.value?.cycle ?? cycle);
    const operations = await capture(() => readOperations(cloudCycle.start, startedAt));
    await ctx.runMutation(internal.finance.store.finish, {
      startedAt, results: { cloudCycle, operations, inventory, cloudflare, worker, workersPlan, convex, polar },
    });
  }),
});
