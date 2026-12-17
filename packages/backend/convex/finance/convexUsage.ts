import { z } from "zod";

import { convexCostUSD } from "../../shared/infrastructure";
import type { Reading } from "./records";
import { fetchJson, required, SyncError } from "./request";

const metric = (unit: string) => z.object({
  unit: z.literal(unit), usage: z.object({ current_month: z.number().nonnegative() }),
});
const usage = z.object({
  seedStatus: z.string(),
  metrics: z.object({
    functionCalls: metric("calls"),
    databaseIoGb: metric("GB"),
    dataEgressGb: metric("GB"),
    actionComputeNodeJsGbHours: metric("GB-hours"),
    actionComputeConvexGbHours: metric("GB-hours"),
  }),
});

export function parseUsage(input: unknown): Reading<"convex"> {
  const result = usage.safeParse(input);
  if (!result.success) throw new SyncError("format");
  if (result.data.seedStatus !== "complete") throw new SyncError("partial");
  const m = result.data.metrics;
  const calls = m.functionCalls.usage.current_month;
  const dbGB = m.databaseIoGb.usage.current_month;
  const egressGB = m.dataEgressGb.usage.current_month;
  const gbHours = m.actionComputeConvexGbHours.usage.current_month +
    m.actionComputeNodeJsGbHours.usage.current_month;
  return { calls, dbGB, egressGB, gbHours, estimatedUSD: convexCostUSD(calls, gbHours, dbGB, egressGB, true) };
}

export async function readConvex() {
  const key = required(process.env.FUGACE_CONVEX_USAGE_TOKEN);
  const url = new URL(required(process.env.CONVEX_CLOUD_URL));
  if (url.protocol !== "https:" || !url.hostname.endsWith(".convex.cloud") || url.port) {
    throw new SyncError("config");
  }
  return parseUsage(await fetchJson(url.origin + "/api/v1/get_current_usage", "Convex " + key));
}
