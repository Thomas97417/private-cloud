import assert from "node:assert/strict";
import { test } from "node:test";
import { ConvexError } from "convex/values";
import { convexTest } from "convex-test";

import { api, components, internal } from "../convex/_generated/api";
import schema from "../convex/schema";
import { monitored, reportFailure } from "../convex/sentry";
import { modules, testEnvironment } from "./security-fixture";

async function fixture() {
  const t = convexTest(schema, modules(new URL("../convex/", import.meta.url)));
  const directory = new URL("./component/", import.meta.resolve("convex-sentry/test"));
  const component = await import(new URL("schema.ts", directory).href);
  t.registerComponent("convexSentry", component.default, modules(directory));
  const events = async () => {
    await t.finishAllScheduledFunctions(() => {});
    return t.run(ctx => ctx.runQuery(components.convexSentry.lib.listEvents, {}));
  };
  return { t, events };
}

test("failure of a real action persists locally even when the caller receives the original error", async () => {
  const restore = testEnvironment({ SENTRY_LOCAL_ONLY: "true", TRANSFER_DOWNLOAD_SECRET: "" });
  try {
    const { t, events } = await fixture();
    const request = { fileIndex: 0, token: "secret-token", proof: "0".repeat(64), issuedAt: Date.now() };
    await assert.rejects(t.action(api.transferDownloads.download, request), /Missing transfer download secret/);
    await assert.rejects(t.action(api.transferDownloads.download, { ...request, proof: "" }), /non autorisé/);
    const stored = await events();
    assert.equal(stored.length, 1);
    assert.equal(stored[0].status, "local");
    assert.equal(stored[0].functionName, "transferDownloads:download");
    assert.equal(stored[0].handled, false);
    assert.doesNotMatch(JSON.stringify(stored), /secret-token|Missing transfer download secret/);
    await t.mutation(internal.sentry.cleanup, {});
    assert.equal((await events()).length, 1);
  } finally {
    restore();
  }
});

test("component deduplicates sanitized events before sending to Sentry", async () => {
  const restore = testEnvironment({
    SENTRY_LOCAL_ONLY: "false", SENTRY_DSN: "https://public@sentry.invalid/123", SENTRY_ENVIRONMENT: "testing",
  });
  const original = globalThis.fetch;
  const deliveries: string[] = [];
  globalThis.fetch = (async (input, init) => {
    assert.equal(String(input), "https://sentry.invalid/api/123/envelope/");
    deliveries.push(String(init?.body));
    return new Response("{}");
  }) as typeof fetch;
  try {
    const { t, events } = await fixture();
    const secret = "sensitive@example.org/report.pdf#abcd-2345-6789-efgh";
    const failure = Object.assign(new Error(secret, { cause: new ConvexError(secret) }), {
      name: secret, stack: secret, $metadata: { httpStatusCode: 503, requestId: secret },
    });
    for (let i = 0; i < 2; i++) {
      await t.run(ctx => reportFailure(ctx, "transferUploads:finish", failure));
      await events();
    }
    const stored = await events();
    assert.deepEqual(stored.map(event => event.status).sort(), ["sent", "suppressed"]);
    assert.equal(deliveries.length, 1);
    assert.doesNotMatch(JSON.stringify([stored, deliveries]), /sensitive|report\.pdf|abcd-2345/);
    const payload = JSON.parse(deliveries[0].split("\n")[2]);
    assert.equal(payload.environment, "testing");
    assert.equal(payload.tags.http_status, "503");
    assert.equal(payload.tags.function, "transferUploads:finish");
  } finally {
    globalThis.fetch = original;
    restore();
  }
});

test("disabled or invalid Sentry configuration cannot mask failures", async () => {
  const { t, events } = await fixture();
  for (const dsn of ["", "invalid"]) {
    const restore = testEnvironment({ SENTRY_LOCAL_ONLY: "false", SENTRY_DSN: dsn });
    try {
      await t.run(async ctx => {
        const original = new Error("storage failure");
        await assert.rejects(monitored(ctx, "transferUploads:finish", async () => { throw original; }),
          error => error === original);
      });
      assert.deepEqual(await events(), []);
    } finally {
      restore();
    }
  }
});

test("the finance mutation reports a new provider failure only once and ignores missing credentials", async () => {
  const restore = testEnvironment({ SENTRY_LOCAL_ONLY: "true" });
  try {
    const { t, events } = await fixture();
    const startedAt = Date.now();
    const month = new Date(startedAt).toISOString().slice(0, 7);
    const id = await t.run(ctx => ctx.db.insert("financeReports", { startedAt, month }));
    const missing = { error: "missing" };
    const results = {
      cloudflare: missing, polar: missing, inventory: missing, worker: missing, convex: { error: "http-503" },
    };
    await t.mutation(internal.finance.store.finish, { startedAt, results });
    await t.run(ctx => ctx.db.patch(id, { startedAt: startedAt + 1, finishedAt: undefined }));
    await t.mutation(internal.finance.store.finish, { startedAt: startedAt + 1, results });
    const stored = await events();
    assert.equal(stored.length, 1);
    assert.equal(stored[0].functionName, "finance/store:finish.convex");
    assert.equal(JSON.parse(stored[0].payload).tags.http_status, "503");
  } finally {
    restore();
  }
});
