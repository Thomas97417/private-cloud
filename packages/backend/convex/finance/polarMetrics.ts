import { z } from "zod";

import { billingIntervals, paidPlans } from "../../shared/plans";
import { polarProductId } from "../billing/polar";
import type { Reading } from "./records";
import { fetchJson, required, SyncError } from "./request";

const metrics = z.object({
  totals: z.object({ revenue: z.int(), net_revenue: z.int(), orders: z.int().nonnegative() }),
});

export async function readPolar(day: string): Promise<Reading<"polar">> {
  const token = required(process.env.POLAR_METRICS_TOKEN || process.env.POLAR_ORGANIZATION_TOKEN);
  const server = process.env.POLAR_SERVER ?? "sandbox";
  if (server !== "sandbox" && server !== "production") throw new SyncError("config");
  const sandbox = server === "sandbox";
  const url = new URL("/v1/metrics/", sandbox ? "https://sandbox-api.polar.sh" : "https://api.polar.sh");
  const params = url.searchParams;
  params.set("start_date", day.slice(0, 8) + "01");
  params.set("end_date", day);
  params.set("timezone", "UTC");
  params.set("interval", "day");
  for (const name of ["revenue", "net_revenue", "orders"]) params.append("metrics", name);
  const products = paidPlans.flatMap(plan => billingIntervals.map(interval => polarProductId(plan, interval)));
  for (const product of products) if (product) params.append("product_id", product);

  const response = await fetchJson(url.href, "Bearer " + token);
  const parsed = metrics.safeParse(response);
  if (!parsed.success) throw new SyncError("format");
  const { revenue, net_revenue, orders } = parsed.data.totals;
  // Metrics renvoie des centimes dans la devise de règlement de l'organisation.
  const currency = (process.env.POLAR_SETTLEMENT_CURRENCY || "USD").trim().toUpperCase();
  if (currency !== "USD" && currency !== "EUR") throw new SyncError("config");
  return { revenue: revenue / 100, net: net_revenue / 100, orders, sandbox,
    currency, filtered: params.has("product_id") };
}
