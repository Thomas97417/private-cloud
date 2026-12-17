import assert from "node:assert/strict";
import { test } from "node:test";

import { transferPlans } from "../../packages/backend/shared/plans";
import { SINGLE_UPLOAD_LIMIT } from "../../packages/backend/shared/transfers";
import { fleetCost, infrastructure, monthlyRevenue, usage } from "./model";

test("annual payment incurs the fixed transaction fee once", () => {
  const annual = monthlyRevenue(60, 12);
  assert.equal(annual.exTax, monthlyRevenue(5, 1).exTax);
  assert.ok(annual.net > monthlyRevenue(5, 1).net);
  assert.ok(Math.abs(annual.net * 12 - monthlyRevenue(60, 1).net) < 1e-10);
});

test("multipart adds the parts, three API writes and grouped URL requests", () => {
  const limits = { maxFiles: 1, dailyTransfers: 1, dailyBytes: 1e9 };
  const single = usage({ ...limits, maxBytes: SINGLE_UPLOAD_LIMIT }, "large");
  const multi = usage({ ...limits, maxBytes: SINGLE_UPLOAD_LIMIT + 1 }, "large");
  assert.equal(single.writes, 30);
  assert.equal(multi.writes, 30 * (5 + 3));
  assert.equal(multi.calls - single.calls, 30);
  assert.equal(multi.reads, single.reads);
});

test("each additional recipient requests every file without adding storage", () => {
  const { limits } = transferPlans.pro;
  const one = usage(limits, "full");
  const two = usage(limits, "full", 2);
  assert.equal(one.peakGB, 50);
  assert.equal(two.peakGB, one.peakGB);
  assert.equal(two.reads - one.reads, limits.dailyTransfers * limits.maxFiles * 30);
  assert.equal(two.calls - one.calls, limits.dailyTransfers * (limits.maxFiles + 1) * 30);
  assert.ok(infrastructure(two).cost > infrastructure(one).cost);
});

test("R2 applies the included million writes and rounds the excess once per fleet", () => {
  const activity = { peakGB: 0, writes: 500_000, reads: 0, gbHours: 0, calls: 0, dailyTransfers: 0 };
  assert.equal(fleetCost([{ users: 2, activity }], true).r2, 0);
  const groups = [{ users: 2, activity }, { users: 1, activity }];
  assert.equal(fleetCost(groups, true).r2, infrastructure({ ...activity, writes: 1e6 }).r2);
});
