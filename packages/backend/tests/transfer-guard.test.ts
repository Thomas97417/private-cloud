import assert from "node:assert/strict";
import { afterEach, beforeEach, test } from "node:test";
import { defineSchema, mutationGeneric, queryGeneric } from "convex/server";
import { convexTest } from "convex-test";

import { api, internal } from "../convex/_generated/api";
import { admit } from "../convex/guard/admission";
import { defaults } from "../convex/guard/policy";
import { dayKey, updateDay } from "../convex/guard/usage";
import schema from "../convex/schema";

const previous = process.env.FUGACE_ADMIN_USER_IDS;
beforeEach(() => { process.env.FUGACE_ADMIN_USER_IDS = "other, operator"; });
afterEach(() => {
  if (previous === undefined) delete process.env.FUGACE_ADMIN_USER_IDS;
  else process.env.FUGACE_ADMIN_USER_IDS = previous;
});

function fixture() {
  const t = convexTest(schema, {
    "./_generated/api.js": () => import("../convex/_generated/api"),
    "./admin.ts": () => import("../convex/admin"),
    "./billing.ts": () => import("../convex/billing"),
    "./auth.ts": () => import("../convex/auth"),
    "./transfers.ts": () => import("../convex/transfers"),
    "./transferState.ts": () => import("../convex/transferState"),
    "./transferCleanupDb.ts": () => import("../convex/transferCleanupDb"),
    "./finance/alerts.ts": () => import("../convex/finance/alerts"),
    "./finance/store.ts": () => import("../convex/finance/store"),
    "./guard/bootstrap.ts": () => import("../convex/guard/bootstrap"),
  });
  t.registerComponent("betterAuth", defineSchema({}), {
    "./_generated/api.js": async () => ({}),
    "./adapter.ts": async () => ({
      findOne: queryGeneric((_ctx, { where }) => ({ _id: where[0].value })),
    }),
  });
  t.registerComponent("polar", defineSchema({}), {
    "./_generated/api.js": async () => ({}),
    "./lib.ts": async () => ({ getCustomerByUserId: queryGeneric(() => null) }),
  });
  t.registerComponent("rateLimiter", defineSchema({}), {
    "./_generated/api.js": async () => ({}),
    "./lib.ts": async () => ({ resetRateLimit: mutationGeneric(() => null) }),
  });
  const admin = t.withIdentity({ subject: "operator", sessionId: "op" });
  const user = t.withIdentity({ subject: "member", sessionId: "m" });
  const dashboard = () => admin.query(api.admin.dashboard, {});
  const send = (id: number, size = 1) => user.mutation(api.transfers.create, {
    files: [{ name: "test", size }], shareHash: id.toString(16).padStart(64, "0"),
  });
  return { t, admin, user, dashboard, send };
}

const limits = { storageGB: 1, dailyTransfers: 10, freePercent: 80, budgetEUR: 10, revision: 0 };

test("only allowlisted IDs can read costs and change protections", async () => {
  const { t, admin, user, dashboard } = fixture();
  for (const actor of [t, user]) {
    await assert.rejects(actor.query(api.admin.dashboard, {}), /réservé/);
    await assert.rejects(actor.mutation(api.admin.syncNow, {}), /réservé/);
    await assert.rejects(actor.mutation(api.admin.setPaused, { paused: true }), /réservé/);
    await assert.rejects(actor.mutation(api.admin.setLimits, limits), /réservé/);
  }
  assert.deepEqual((await dashboard()).settings, defaults);
  assert.equal((await admin.query(api.auth.getCurrentUser, {}))?.isAdmin, true);
  assert.equal((await user.query(api.auth.getCurrentUser, {}))?.isAdmin, false);
  await assert.rejects(admin.mutation(api.admin.setLimits, { ...limits, freePercent: 101 }), /entiers/);
  await assert.rejects(admin.mutation(api.admin.setLimits, { ...limits, budgetEUR: NaN }), /entiers/);
  await admin.mutation(api.admin.setLimits, limits);
  await assert.rejects(admin.mutation(api.admin.setLimits, limits), /changé/);
  delete process.env.FUGACE_ADMIN_USER_IDS;
  await assert.rejects(dashboard(), /réservé/);
});

test("pause blocks new sends, preserves retries, ZIP downloads and manual resume", async () => {
  const { t, admin, user, send, dashboard } = fixture();
  const id = await send(1, 123);
  await admin.mutation(api.admin.setPaused, { paused: true });
  await admin.mutation(api.admin.setLimits, limits);
  assert.equal((await user.query(api.billing.getAccount, {}))?.uploadsPaused, true);
  assert.equal(await send(1, 123), id);
  await assert.rejects(send(2), /suspendus/);
  await t.run(ctx => ctx.db.patch(id, { state: "ready" }));
  assert.equal(await t.mutation(internal.transferState.claimDownload, { transferId: id, archive: true }), true);
  const snapshot = await dashboard();
  assert.equal(snapshot.state, "paused");
  assert.equal(snapshot.bytes, 123);
  assert.equal(snapshot.today.transfers, 1);
  assert.equal(snapshot.today.archives, 1);
  await admin.mutation(api.admin.setPaused, { paused: false });
  await send(2);
  assert.equal((await dashboard()).today.freeTransfers, 2);
});

test("concurrent reservations cannot cross the daily cap or consume a personal slot on refusal", async () => {
  const { t, admin, send, dashboard } = fixture();
  await admin.mutation(api.admin.setLimits, { ...limits, dailyTransfers: 2, freePercent: 100 });
  const results = await Promise.allSettled([send(1), send(2), send(3)]);
  assert.equal(results.filter(r => r.status === "fulfilled").length, 2);
  assert.equal((await dashboard()).state, "count");
  assert.equal((await t.run(ctx => ctx.db.query("transferReservations").collect())).length, 2);
  await assert.rejects(t.run(ctx => admit(ctx, "pro", [], 1)), /capacité/);
});

test("storage is reserved up front and released only once after successful cleanup", async () => {
  const { t, admin, send, dashboard } = fixture();
  await admin.mutation(api.admin.setLimits, { ...limits, freePercent: 30 });
  await assert.rejects(send(1, 300_000_001), /gratuits/);
  const id = await send(1, 300_000_000);
  assert.equal((await dashboard()).state, "reserve");
  await t.run(ctx => admit(ctx, "plus", [{ name: "paid", size: 700_000_000 }], 700_000_000));
  assert.equal((await dashboard()).state, "storage");
  await assert.rejects(t.run(ctx => admit(ctx, "plus", [], 1)), /capacité/);
  const purge = async (succeeded: boolean) => {
    await t.run(ctx => ctx.db.patch(id, { purgeAt: 1, state: "revoked" }));
    await t.mutation(internal.transferCleanupDb.recordPurge, { transferId: id, purgeAt: 1, succeeded });
  };
  await purge(false);
  assert.equal((await dashboard()).bytes, 1e9);
  await purge(true);
  await t.mutation(internal.transferCleanupDb.recordPurge, { transferId: id, purgeAt: 1, succeeded: true });
  assert.equal((await dashboard()).bytes, 700_000_000);
  assert.equal((await dashboard()).today.peakBytes, 1e9);
});

test("budget suspends free accounts for the current UTC month only", async () => {
  const { t, admin, send, dashboard } = fixture();
  await admin.mutation(api.admin.setLimits, { ...limits, budgetEUR: 1, emergencyPercent: 500 });
  await t.run(ctx => updateDay(ctx, row => { row.writes = 1_000_001; }));
  assert.equal((await dashboard()).state, "budget");
  await assert.rejects(send(1), /gratuits/);
  await t.run(ctx => admit(ctx, "pro", [{ name: "file", size: 1 }], 1));
  await t.run(async ctx => {
    const row = await ctx.db.query("transferUsage").unique();
    await ctx.db.patch(row!._id, { day: dayKey(0) });
  });
  await send(1);
  assert.equal((await dashboard()).today.transfers, 1);
  assert.equal((await dashboard()).costs.total, 0);
});

test("pre-existing transfers and daily reservations are imported once", async () => {
  const { t, send, dashboard } = fixture();
  await t.run(async ctx => {
    await ctx.db.insert("transferReservations", { ownerId: "old", bytes: 42 });
    await ctx.db.insert("transfers", {
      ownerId: "old", shareHash: "old", files: [{ name: "a", size: 42 }],
      state: "ready", expiresAt: 100, purgeAt: 100,
    });
  });
  await assert.rejects(send(1), /quotas/);
  await t.mutation(internal.guard.bootstrap.initialize, {});
  await t.mutation(internal.guard.bootstrap.initialize, {});
  await send(1, 2);
  assert.equal((await dashboard()).bytes, 44);
  assert.equal((await dashboard()).today.transfers, 2);
});

test("the free reserve keeps the last daily slots available to paid accounts", async () => {
  const { t, admin, dashboard, send } = fixture();
  await admin.mutation(api.admin.setLimits, { ...limits, dailyTransfers: 2, freePercent: 50 });
  await send(1);
  assert.equal((await dashboard()).state, "reserve");
  await assert.rejects(send(2), /gratuits/);
  await t.run(ctx => admit(ctx, "plus", [{ name: "paid", size: 1 }], 1));
  assert.equal((await dashboard()).state, "count");
  assert.equal((await dashboard()).today.freeTransfers, 1);
});

test("UTC rollover resets daily admissions and keeps the monthly cost and storage peak", async () => {
  const { t, dashboard, send } = fixture();
  await send(1, 200);
  const yesterday = dayKey(Date.now() - 86_400_000);
  await t.run(async ctx => {
    const row = await ctx.db.query("transferUsage").unique();
    await ctx.db.patch(row!._id, { day: yesterday, writes: 1_000_001 });
  });
  await t.mutation(internal.guard.bootstrap.initialize, {});
  const { today, costs, history } = await dashboard();
  assert.equal(today.transfers, 0);
  assert.equal(today.peakBytes, 200);
  const sameMonth = yesterday.slice(0, 7) === today.day.slice(0, 7);
  assert.equal(costs.total > 0, sameMonth);
  assert.equal(history.length, sameMonth ? 2 : 1);
  assert.equal(history[0]?.cumulative, costs.total);
});

test("dashboard and admission use the same reported cost and ignore stale or overlapping runs", async () => {
  const { t, dashboard, admin, send } = fixture();
  const startedAt = Date.now();
  const month = dayKey(startedAt).slice(0, 7);
  const missing = { error: "missing" };
  const results = {
    inventory: missing, polar: missing, worker: missing, cloudflare: missing,
    convex: { at: startedAt, value: { calls: 11_000_000, gbHours: 0, dbGB: 0, egressGB: 0, estimatedUSD: 28.6 } },
  };
  const id = await t.run(ctx => ctx.db.insert("financeReports", { month, startedAt }));
  await assert.rejects(admin.mutation(api.admin.syncNow, {}), /cours/);
  await t.mutation(internal.finance.store.finish, { startedAt: startedAt - 1, results });
  assert.equal((await dashboard()).report?.results, undefined);
  await t.mutation(internal.finance.store.finish, { startedAt, results });
  assert.equal((await dashboard()).state, "budget");
  await assert.rejects(send(1), /gratuits/);
  await t.run(ctx => ctx.db.patch(id, { month: "2001-01" }));
  assert.equal((await dashboard()).state, "open");
  assert.equal((await dashboard()).report, null);
  await send(2);
});

test("emergency suspends every plan and an admin can adjust it without losing reservations", async () => {
  const { t, admin, dashboard, send } = fixture();
  const id = await send(1);
  await assert.rejects(admin.mutation(api.admin.setLimits, { ...limits, emergencyPercent: 99 }), /entiers/);
  await admin.mutation(api.admin.setLimits, { ...limits, budgetEUR: 3, emergencyPercent: 135 });
  await t.run(ctx => updateDay(ctx, row => { row.writes = 1_000_001; }));
  assert.equal((await dashboard()).state, "emergency");
  assert.equal(await send(1), id);
  for (const plan of ["free", "plus", "pro"] as const) {
    await assert.rejects(t.run(ctx => admit(ctx, plan, [], 1)), /suspendus/);
  }
  await admin.mutation(api.admin.setLimits, { ...limits, budgetEUR: 3, emergencyPercent: 150, revision: 1 });
  assert.equal((await dashboard()).state, "budget");
  await t.run(ctx => admit(ctx, "plus", [], 1));
  assert.equal((await dashboard()).today.transfers, 2);
});

test("shared account operations never block Fugace, measured bucket operations can", async () => {
  const { t, admin, dashboard, send } = fixture();
  await admin.mutation(api.admin.setLimits, { ...limits, budgetEUR: 2 });
  const startedAt = Date.now();
  const day = dayKey(startedAt);
  const start = day.slice(0, 8) + "01";
  const missing = { error: "missing" };
  const results = {
    inventory: missing, polar: missing, worker: missing, convex: missing,
    cloudflare: { at: startedAt, value: { r2: 100, workers: 30, total: 130, through: day } },
    operations: { at: startedAt, value: { start, account: { a: 10_000_000, b: 0 }, bucket: { a: 8, b: 0 } } },
  };
  const id = await t.run(ctx => ctx.db.insert("financeReports", { month: day.slice(0, 7), startedAt, results }));
  assert.equal((await dashboard()).budget.total, 0);
  assert.deepEqual((await dashboard()).deviations, []);
  results.operations.value.bucket.a = 1_000_001;
  await t.run(ctx => ctx.db.patch(id, { results }));
  assert.equal((await dashboard()).state, "emergency");
  await assert.rejects(send(1), /suspendus/);
  results.operations.value.start = "2001-01-01";
  await t.run(ctx => ctx.db.patch(id, { results }));
  assert.equal((await dashboard()).state, "open");
});

test("alerts queue once at the highest crossed threshold, including concurrent checks", async () => {
  const { t } = fixture();
  const env = process.env;
  const subjects: string[] = [];
  t.registerComponent("resend", defineSchema({}), {
    "./_generated/api.js": async () => ({}),
    "./lib.ts": async () => ({ sendEmail: mutationGeneric((_ctx, args) => {
      subjects.push(args.subject);
      return "mock";
    }) }),
  });
  try {
    process.env = { ...env, FUGACE_BUDGET_EMAIL: "operator@example.com", EMAIL_FROM: "test@example.com", RESEND_API_KEY: "mock" };
    const check = () => t.mutation(internal.finance.alerts.check, {});
    for (const writes of [3_100_000, 4_100_000, 5_100_000, 6_100_000, 9_100_000]) {
      await t.run(ctx => updateDay(ctx, row => { row.writes = writes; row.peakBytes = 4_200_000_000_000; }));
      await Promise.all([check(), check()]);
    }
    assert.deepEqual(subjects.map(s => Number(s.match(/(\d+) %/)![1])), [50, 75, 90, 100, 150]);
    assert.equal((await t.run(ctx => ctx.db.query("budgetAlerts").collect())).length, 1);
  } finally {
    process.env = env;
  }
});
