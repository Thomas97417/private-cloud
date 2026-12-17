import assert from "node:assert/strict";
import { test } from "node:test";

import { limitsForPlan } from "../convex/billing/catalog";
import { checkDailyQuota, validateManifest } from "../convex/transfers/rules";
import { transferPlans } from "../shared/plans";

const free = transferPlans.free.limits;

test("the free limit applies to the whole selection", () => {
  const files = [200_000_000, 200_000_000, 100_000_000].map((size) => ({ name: "photo", size }));
  assert.equal(validateManifest(files, free).bytes, 500_000_000);
  assert.throws(() => validateManifest([...files, { name: "extra", size: 0 }], free), /3 fichiers/);
  files[0]!.size++;
  assert.throws(() => validateManifest(files, free), /500 Mo/);
});

test("a free account can reach either rolling limit independently", () => {
  checkDailyQuota([], 500_000_000, free);
  assert.throws(() => checkDailyQuota([{ bytes: 500_000_000 }], 1, free), /500 Mo/);
  const previous = [{ bytes: 200_000_000 }, { bytes: 200_000_000 }];
  checkDailyQuota(previous, 100_000_000, free);
  assert.throws(() => checkDailyQuota(previous, 100_000_001, free), /500 Mo/);

  const small = { bytes: 1 };
  assert.throws(() => checkDailyQuota(Array(3).fill(small), 1, free), /3 transferts/);
});

for (const [plan, count, dailyGB, maxGB, maxFiles] of [
  ["plus", 25, 15, 2, 15],
  ["pro", 50, 50, 5, 20],
] as const) {
  test(`${plan} enforces the rolling transfer count and keeps its volume limits`, () => {
    const limits = limitsForPlan(plan);
    assert.equal(limits.maxBytes, maxGB * 1e9);
    assert.equal(limits.maxFiles, maxFiles);

    const small = { bytes: 1 };
    checkDailyQuota(Array(count - 1).fill(small), 1, limits);
    assert.throws(() => checkDailyQuota(Array(count).fill(small), 1, limits), /transferts/);

    const gigabytes = Array(dailyGB - 1).fill({ bytes: 1e9 });
    checkDailyQuota(gigabytes, 1e9, limits);
    assert.throws(() => checkDailyQuota(gigabytes, 1e9 + 1, limits), /Go/);
  });
}

test("a deployment can restrict the free allowance without changing paid plans", () => {
  const previous = process.env.TRANSFER_DAILY_BYTES;
  try {
    delete process.env.TRANSFER_DAILY_BYTES;
    assert.deepEqual(limitsForPlan("free"), free);
    process.env.TRANSFER_DAILY_BYTES = "5000000000";
    assert.deepEqual(limitsForPlan("free"), free);
    process.env.TRANSFER_DAILY_BYTES = "250000000";
    assert.equal(limitsForPlan("free").dailyBytes, 250_000_000);
    assert.equal(limitsForPlan("free").maxBytes, 250_000_000);
    process.env.TRANSFER_DAILY_BYTES = "invalid";
    assert.throws(() => limitsForPlan("free"), /indisponible/);
    assert.equal(limitsForPlan("plus").dailyBytes, 15_000_000_000);
    assert.equal(limitsForPlan("pro").dailyBytes, 50_000_000_000);
  } finally {
    if (previous === undefined) delete process.env.TRANSFER_DAILY_BYTES;
    else process.env.TRANSFER_DAILY_BYTES = previous;
  }
});
