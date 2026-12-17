import { expect, test } from "bun:test";
import { ConvexError } from "convex/values";
import * as Sentry from "@sentry/browser";

import { errorOptions, safeEvent } from "../src/lib/sentry/events.ts";

const secret = "report.pdf?email=private@example.org#abcd-2345-6789-efgh";
const url = "https://objects.invalid/" + secret;
const bundle = "https://fugace.link/assets/transfer-Fn9k2z_1.js";
const debugId = crypto.randomUUID();

test("only app frames and matching debug metadata survive sanitization", () => {
  const clean = safeEvent("browser", {
    tags: { operation: "transfer.upload", http_status: 403, token: secret },
    exception: { values: [{ type: secret, value: secret, stacktrace: { frames: [
      { filename: url }, { filename: url + "/assets/malicious-D9frY2D8.js" },
      { filename: bundle, function: secret, vars: { file: secret }, lineno: 5, colno: 9 },
    ] } }] },
    debug_meta: { images: [
      { code_file: url, debug_id: debugId, type: "sourcemap" },
      { code_file: bundle, debug_id: debugId, type: "sourcemap" },
    ] },
    user: { email: secret }, request: { url }, message: secret, transaction: secret,
    contexts: { app: { secret } }, breadcrumbs: [{ message: secret }], extra: { secret },
  }, {});
  const filename = "app:///assets/transfer-Fn9k2z_1.js";
  expect(clean.tags).toEqual({ runtime: "browser", operation: "transfer.upload", http_status: 403 });
  expect(clean.exception.values[0].stacktrace.frames).toEqual([{ filename, lineno: 5, colno: 9, in_app: true }]);
  expect(clean.debug_meta.images).toEqual([{ type: "sourcemap", code_file: filename, debug_id: debugId }]);
  expect(JSON.stringify(clean)).not.toMatch(/report\.pdf|private@|abcd-2345|objects\.invalid/);
});

test("browser SDK drops business errors, aborts and unrelated scripts before transport", async () => {
  const bodies = [];
  const client = Sentry.init({
    ...errorOptions("browser"),
    dsn: "https://public@sentry.invalid/123",
    transport: options => Sentry.makeFetchTransport(options, async (_, init) => {
      bodies.push(init.body);
      return new Response("{}");
    }),
  });
  try {
    const tags = { operation: "page.render" };
    Sentry.captureException(new ConvexError(secret), { tags });
    Sentry.captureException(new DOMException(secret, "AbortError"), { tags });
    Sentry.captureException(new Error(secret));
    const error = new TypeError(secret);
    error.stack = "TypeError: " + secret + "\n    at render (" + bundle + ":42:10)";
    Sentry.captureException(error, { user: { email: secret }, extra: { secret } });
    await client.flush(2000);
    expect(bodies).toHaveLength(1);
    expect(bodies[0]).toContain("browser.unhandled");
    expect(bodies[0]).toContain("TypeError");
    const payload = JSON.parse(bodies[0].split("\n")[2]);
    expect(payload.user).toEqual({ ip_address: null });
    expect(payload.sdk.settings.infer_ip).toBe("never");
    expect(bodies[0]).not.toMatch(/report\.pdf|private@|abcd-2345/);
  } finally {
    await client.close();
  }
});
