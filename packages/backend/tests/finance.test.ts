import assert from "node:assert/strict";
import { test } from "node:test";

import { budgetBasis } from "../convex/finance/budget";
import { parseBill, readBill } from "../convex/finance/cloudflare";
import { parseUsage, readConvex } from "../convex/finance/convexUsage";
import { inventory } from "../convex/finance/inventory";
import { readPolar } from "../convex/finance/polarMetrics";
import type { Reports } from "../convex/finance/records";
import { capture } from "../convex/finance/request";
import { merge } from "../convex/finance/store";
import { readWorker, readWorkersPlan } from "../convex/finance/workers";
import { usdPerEuro } from "../shared/infrastructure";

const fallback = { cycle: { start: "2026-12-01", end: "2027-01-01" }, confirmed: false };
const day = "2026-12-17";
const charge = {
  BilledCost: 1.5, BillingCurrency: "USD", ChargePeriodStart: day + "T00:00:00Z",
  x_ProductFamilyId: "workers", x_BillableMetricId: "workers_standard_requests",
};
const bill = { success: true, result: [
  charge, { ...charge, BilledCost: -0.5 },
  { ...charge, x_ProductFamilyId: "r2", x_BillableMetricId: "r2_a", BilledCost: 3 },
  { ...charge, x_ProductFamilyId: "other", x_BillableMetricId: "other", BilledCost: 10 },
] };
const metric = (unit: string, value: number) => ({ unit, usage: { current_month: value } });
const usage = { seedStatus: "complete", metrics: {
  functionCalls: metric("calls", 2_000_000), databaseIoGb: metric("GB", 2), dataEgressGb: metric("GB", 1),
  actionComputeConvexGbHours: metric("GB-hours", 15), actionComputeNodeJsGbHours: metric("GB-hours", 6),
} };
const missing = { error: "missing" };
const empty: Reports = { inventory: missing, convex: missing, polar: missing, worker: missing, cloudflare: missing };

test("Cloudflare sums adjustments, isolates services and distinguishes missing from zero", () => {
  assert.deepEqual(parseBill(bill, day), { ...fallback, apiVersion: "v2", total: 14, workers: 1, r2: 3, through: day });
  assert.equal(parseBill({ success: true, result: [charge] }, day).r2, null);
  assert.throws(() => parseBill({ success: true, result: [] }, day), /empty/);
  assert.throws(() => parseBill(bill, "2027-01-01"), /empty/);
  assert.throws(() => parseBill({ success: true, result: [{ ...charge, BillingCurrency: "EUR" }] }, day), /format/);
});

test("Cloudflare v1 filters billing cycles to UTC month and keeps a zero distinct from no service", () => {
  const row = { BilledCost: 0, BillingCurrency: "USD", ServiceFamilyName: "R2",
    ChargePeriodStart: "2026-12-01T00:00:00Z" };
  const old = { ...row, BilledCost: 50, ChargePeriodStart: "2026-11-30T00:00:00Z" };
  const parse = (...result: typeof row[]) => parseBill({ success: true, result }, day, "v1");
  assert.deepEqual(parse(old, row), {
    ...fallback, apiVersion: "v1", total: 0, workers: null, r2: 0, through: "2026-12-01",
  });
  assert.deepEqual(parse(old, { ...row, BilledCost: 3 },
    { ...row, ServiceFamilyName: "Workers", BilledCost: 1.5 },
    { ...row, ServiceFamilyName: "Other", BilledCost: 2 }),
    { ...fallback, apiVersion: "v1", total: 6.5, workers: 1.5, r2: 3, through: "2026-12-01" });
  assert.throws(() => parse(old), /empty/);
  assert.throws(() => parse({ ...row, ChargePeriodStart: "2026-12-18T00:00:00Z" }), /period/);
  assert.throws(() => parse({ ...row, BillingCurrency: "EUR" }), /format/);
});

test("Cloudflare prefers v2, retries unavailable data once via v1 and respects quotas", async () => {
  const original = globalThis.fetch;
  const prior = process.env;
  const account = "a".repeat(32);
  const base = "https://api.cloudflare.com/client/v4/accounts/" + account;
  const date = "2027-01-02";
  const data = { success: true, result: [{ ...charge, ChargePeriodStart: date }] };
  try {
    process.env = { ...prior, CLOUDFLARE_BILLING_TOKEN: "test", CLOUDFLARE_ACCOUNT_ID: account };
    for (const status of [200, 403, 404, 503, 429, "empty", "network"]) {
      const calls: string[] = [];
      globalThis.fetch = (async (url: string, init: RequestInit) => {
        calls.push(init.method + " " + url);
        assert.equal(new Headers(init.headers).get("authorization"), "Bearer test");
        if (calls.length > 1) {
          assert.equal(init.body, undefined);
          return Response.json(data);
        }
        if (status === "network") throw new TypeError("fetch failed");
        if (status === "empty") return Response.json({ success: true, result: [] });
        return Response.json(data, { status });
      }) as typeof fetch;
      const result = await capture(() => readBill(date));
      const expected = ["POST " + base + "/billable/usage"];
      if (status === 429) assert.deepEqual(result, { error: "rate" });
      else {
        if (status !== 200) expected.push("GET " + base + "/billable-usage?from=2026-12-01&to=2027-01-02");
        assert.equal(result.value?.apiVersion, status === 200 ? "v2" : "v1");
        assert.equal(result.value?.total, 1.5);
      }
      assert.deepEqual(calls, expected);
    }
  } finally {
    globalThis.fetch = original;
    process.env = prior;
  }
});

test("Convex validates units and backfill before applying monthly allowances once", () => {
  const values = parseUsage(usage);
  assert.equal(values.gbHours, 21);
  assert.ok(Math.abs(values.estimatedUSD - (2.86 + 0.286 + 0.429)) < 1e-8);
  assert.throws(() => parseUsage({ ...usage, seedStatus: "partial" }), /partial/);
  assert.throws(() => parseUsage({ ...usage, metrics: { ...usage.metrics, dataEgressGb: metric("bytes", 100) } }), /format/);
});

test("errors preserve successful readings with their original date and redact raw responses", async () => {
  const failure = await capture(async () => { throw new Error("never expose this"); });
  const result = merge({ ...empty, convex: failure }, {
    ...empty, convex: { at: 123, value: parseUsage(usage) },
  });
  assert.equal(result.convex.error, "unavailable");
  assert.equal(result.convex.at, 123);
  assert.equal(result.convex.value?.calls, 2_000_000);
  assert.equal(result.polar.value, undefined);
});

test("budget takes the larger comparable cost, excluding shared accounts and unrelated services", () => {
  const prior = process.env.FUGACE_CLOUDFLARE_DEDICATED;
  try {
    const reports = { ...empty, convex: { at: 1, value: parseUsage(usage) },
      cloudflare: { at: 1, value: parseBill(bill, day) } };
    const local = { r2: 1, workers: 2, convex: 0 };
    delete process.env.FUGACE_CLOUDFLARE_DEDICATED;
    const shared = budgetBasis(local, reports);
    assert.equal(shared.r2, 1);
    assert.equal(shared.convex, reports.convex.value.estimatedUSD / usdPerEuro);
    process.env.FUGACE_CLOUDFLARE_DEDICATED = "true";
    const own = budgetBasis(local, reports);
    assert.equal(own.total, 3 / usdPerEuro + 2 + shared.convex);
  } finally {
    if (prior === undefined) delete process.env.FUGACE_CLOUDFLARE_DEDICATED;
    else process.env.FUGACE_CLOUDFLARE_DEDICATED = prior;
  }
});

test("R2 inventory follows cursors and does not publish a truncated subtotal", async () => {
  let pages = 0;
  const client = {
    async send({ input }: { input: { Prefix: string; ContinuationToken?: string } }) {
      assert.equal(input.Prefix, "transfers/");
      assert.equal(input.ContinuationToken, pages ? "next" : undefined);
      pages++;
      return { KeyCount: 1, Contents: [{ Size: 17 }], IsTruncated: pages !== 2, NextContinuationToken: "next" };
    },
  };
  assert.deepEqual(await inventory({ client: client as never, bucket: "test" }), { bytes: 34, objects: 2 });
  await assert.rejects(inventory({ client: { send: async () => ({ IsTruncated: true, KeyCount: 0 }) } as never,
    bucket: "test" }), /partial/);
});

test("connectors use the expected period, token type and sandbox, retaining negative Polar net", async () => {
  const settings = { FUGACE_CONVEX_USAGE_TOKEN: "convex-test", CONVEX_CLOUD_URL: "https://demo.convex.cloud",
    POLAR_SERVER: "sandbox", POLAR_METRICS_TOKEN: "polar-test", CLOUDFLARE_BILLING_TOKEN: "cf-test",
    CLOUDFLARE_ANALYTICS_TOKEN: "stats-test", CLOUDFLARE_ACCOUNT_ID: "a".repeat(32) };
  const old = Object.entries(settings).map(([k]) => [k, process.env[k]] as const);
  Object.assign(process.env, settings);
  const original = globalThis.fetch;
  try {
    globalThis.fetch = (async (url: string, init: RequestInit) => {
      const target = new URL(url);
      const auth = new Headers(init.headers).get("authorization");
      assert.equal(init.redirect, "error");
      if (target.host === "demo.convex.cloud") {
        assert.equal(auth, "Convex convex-test");
        assert.equal(target.pathname, "/api/v1/get_current_usage");
        return Response.json(usage);
      }
      if (target.host === "sandbox-api.polar.sh") {
        assert.equal(auth, "Bearer polar-test");
        assert.equal(target.searchParams.get("start_date"), "2026-12-01");
        assert.equal(target.searchParams.get("end_date"), day);
        return Response.json({ totals: { orders: 1, revenue: 590, net_revenue: -25 } });
      }
      assert.equal(target.host, "api.cloudflare.com");
      if (target.pathname.endsWith("/graphql")) {
        assert.equal(auth, "Bearer stats-test");
        const { query, variables } = JSON.parse(String(init.body));
        assert.equal(variables.midnight, day + "T00:00:00Z");
        assert.equal(variables.start, "2026-12-16T15:22:18.000Z");
        assert.equal(variables.end, day + "T15:22:18.000Z");
        assert.doesNotMatch(query.split("today:")[1].split("})")[0], /scriptName/);
        return Response.json({ data: { viewer: { accounts: [{
          today: [{ sum: { requests: 93 } }],
          workersInvocationsAdaptive: [{ sum: { requests: 27, errors: 2 } }],
        }] } } });
      }
      assert.equal(auth, "Bearer cf-test");
      const body = JSON.parse(String(init.body));
      assert.equal(body.TimePeriod.To, "2026-12-18T00:00:00.000Z");
      assert.equal(body.Metric, "cost");
      return Response.json(bill);
    }) as typeof fetch;
    assert.equal((await readConvex()).calls, 2_000_000);
    const worker = await readWorker(Date.parse(day + "T15:22:18Z"));
    assert.equal(worker.errors, 2);
    assert.equal(worker.requests, 27);
    assert.deepEqual(worker.daily, { day, requests: 93 });
    assert.equal((await readBill(day)).workers, 1);
    const polar = await readPolar(day);
    assert.equal(polar.sandbox, true);
    assert.equal(polar.revenue, 5.9);
    assert.equal(polar.net, -0.25);
    globalThis.fetch = (async () => new Response("sensitive", { status: 403 })) as typeof fetch;
    assert.deepEqual(await capture(() => readBill(day)), { error: "denied" });
  } finally {
    globalThis.fetch = original;
    for (const [k, value] of old) {
      if (value === undefined) delete process.env[k];
      else process.env[k] = value;
    }
  }
});

test("Workers Free requires a complete account subscription list without a paid Workers plan", async () => {
  const original = globalThis.fetch;
  const prior = process.env;
  const account = "a".repeat(32);
  const plan = (id: string) => ({ rate_plan: { id, public_name: id } });
  const result = [plan("free"), plan("r2_paid")];
  try {
    process.env = { ...prior, CLOUDFLARE_BILLING_TOKEN: "test", CLOUDFLARE_ACCOUNT_ID: account };
    globalThis.fetch = (async (url: string, init: RequestInit) => {
      assert.equal(url, "https://api.cloudflare.com/client/v4/accounts/" + account + "/subscriptions");
      assert.equal(new Headers(init.headers).get("authorization"), "Bearer test");
      return Response.json({ success: true, result });
    }) as typeof fetch;
    assert.equal(await readWorkersPlan(), "free");
    result.push(plan("workers_paid"));
    assert.equal(await readWorkersPlan(), "subscribed");
    result.splice(0, result.length, plan("enterprise"));
    assert.equal(await readWorkersPlan(), "unknown");
    globalThis.fetch = (async () => Response.json({
      success: true, result: [plan("free")], result_info: { total_count: 2 },
    })) as typeof fetch;
    await assert.rejects(readWorkersPlan(), /partial/);
  } finally {
    globalThis.fetch = original;
    process.env = prior;
  }
});

test("Cloudflare uses the active subscription cycle across months and rejects conflicting anchors", () => {
  const row = { ...charge, BillingPeriodStart: "2026-11-25T00:00:00Z", BillingPeriodEnd: "2026-12-25T00:00:00Z" };
  const prior = { ...row, BillingPeriodStart: "2026-10-25", BillingPeriodEnd: "2026-11-25", ChargePeriodStart: "2026-11-24" };
  const result = parseBill({ success: true, result: [prior, { ...row, ChargePeriodStart: "2026-11-25" }, row] }, day);
  assert.equal(result.workers, 3);
  assert.equal(result.confirmed, true);
  assert.deepEqual(result.cycle, { start: "2026-11-25", end: "2026-12-25" });
  assert.throws(() => parseBill({ success: true, result: [row, { ...row, BillingPeriodStart: "2026-11-26" }] }, day), /period/);
});
