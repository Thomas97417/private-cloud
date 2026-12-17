import assert from "node:assert/strict";
import { test } from "node:test";
import { convexTest } from "convex-test";

import { cloudflareCycle, monthlyCycle } from "../convex/finance/cycle";
import { readOperations } from "../convex/finance/operations";
import { currentReport } from "../convex/finance/store";
import { cycleCosts, type Day } from "../convex/guard/usage";
import schema from "../convex/schema";

const cloud = { start: "2026-12-15", end: "2027-01-15" };
const month = { start: "2027-01-01", end: "2027-02-01" };
const usage: Day = {
  day: "2026-12-31", peakBytes: 0, transfers: 0, freeTransfers: 0, files: 0, signatures: 0,
  writes: 600_000, downloads: 0, downloadFiles: 0, archives: 0,
};

test("a short month clamps the boundary without losing the original anchor", () => {
  const prior = monthlyCycle("2028-02-01", 31);
  assert.deepEqual(prior, { start: "2028-01-31", end: "2028-02-29" });
  assert.deepEqual(cloudflareCycle("2028-02-29", prior), { start: "2028-02-29", end: "2028-03-31" });
});

test("separate allowances and forecasting use volumes before rounding", () => {
  const rows = [{ ...usage, signatures: 1e6 }, { ...usage, day: "2027-01-01", writes: 100_000 }];
  const current = cycleCosts(rows, cloud, month);
  assert.equal(current.writes, 700_000);
  assert.equal(current.convex, 0);
  assert.equal(current.r2, 0);
  const projected = cycleCosts(rows, cloud, month, "2027-01-01");
  assert.ok(projected.r2 > 4);
  assert.equal(projected.convex, 0);
  assert.equal(cycleCosts(rows, cloud, month, "2027-01-14").r2, 0);
});

test("an active bill survives New Year without carrying Polar or Convex balances", async () => {
  const t = convexTest(schema, { "./_generated/api.js": () => import("../convex/_generated/api") });
  const missing = { error: "missing" };
  const at = Date.parse("2026-12-31T23:37:00Z");
  await t.run(ctx => ctx.db.insert("financeReports", {
    month: "2026-12", startedAt: at, finishedAt: at,
    results: {
      inventory: missing, worker: missing, polar: missing,
      convex: { at, value: { calls: 10, egressGB: 0, dbGB: 0, gbHours: 0, estimatedUSD: 50 } },
      cloudflare: { at, value: { cycle: cloud, workers: null, r2: 12, total: 12, through: "2026-12-31" } },
      operations: { at, value: { start: cloud.start, bucket: { a: 12, b: 0 }, account: { a: 50, b: 0 } } },
    },
  }));
  const read = (day: string) => t.run(ctx => currentReport(ctx, Date.parse(day)));
  const active = (await read("2027-01-01"))?.results;
  assert.equal(active?.cloudflare.value?.r2, 12);
  assert.equal(active?.operations?.value?.bucket.a, 12);
  assert.equal(active?.convex.value, undefined);
  assert.equal(await read("2027-01-15"), null);
});

test("R2 analytics separates the bucket and the account and ignores free deletes", async () => {
  const original = globalThis.fetch;
  const env = process.env;
  const group = (actionType: string, requests: number) => ({ dimensions: { actionType }, sum: { requests } });
  try {
    process.env = { ...env, CLOUDFLARE_ACCOUNT_ID: "a".repeat(32), CLOUDFLARE_ANALYTICS_TOKEN: "mock", R2_TRANSFERS_BUCKET: "test" };
    globalThis.fetch = (async (_url, init) => {
      const body = JSON.parse(String(init?.body));
      assert.equal(body.variables.start, "2026-12-15T00:00:00Z");
      assert.equal(body.variables.bucket, "test");
      return Response.json({ data: { viewer: { accounts: [{
        account: [group("PutObject", 200), group("GetObject", 10)],
        bucket: [group("DeleteObject", 5), group("UploadPart", 4), group("HeadObject", 3)],
      }] } } });
    }) as typeof fetch;
    assert.deepEqual(await readOperations(cloud.start, Date.parse("2026-12-16")), {
      start: cloud.start, account: { a: 200, b: 10 }, bucket: { a: 4, b: 3 },
    });
  } finally {
    globalThis.fetch = original;
    process.env = env;
  }
});
