import { expect, test } from "bun:test";

import worker from "../../dist/sentry-test/server/index.js";

test("Worker reports a failed download once without sending any request or storage details", async () => {
  const original = globalThis.fetch;
  const previous = process.env.TRANSFER_DOWNLOAD_SECRET;
  const envelopes = [];
  const token = "abcd-2345-6789-efgh";
  const storage = "https://storage.invalid/private.pdf?X-Amz-Signature=confidential";
  process.env.TRANSFER_DOWNLOAD_SECRET = crypto.randomUUID();
  globalThis.fetch = async (input, init) => {
    if (new URL(input).hostname === "sentry.invalid") {
      envelopes.push(init.body);
      return new Response("{}");
    }
    if (input === storage) throw new Error(storage);
    return Response.json({ status: "success", value: { url: storage, files: [{ name: "private.pdf", size: 2 }] } });
  };
  const pending = [];
  async function download(code) {
    const request = new Request("https://fugace.link/api/transfers/file?test=confidential", {
      method: "POST", body: new URLSearchParams({ token: code, fileIndex: "0" }),
      headers: { Cookie: "auth=confidential", Authorization: "Bearer confidential" },
    });
    const res = await worker.fetch(request, {}, { waitUntil: p => pending.push(p) });
    await res.text();
    await Promise.all(pending);
    return res.status;
  }
  try {
    expect(await download("invalid")).toBe(404);
    expect(await download(token)).toBe(502);
    expect(envelopes).toHaveLength(1);
    expect(envelopes[0]).not.toMatch(/abcd-2345|private\.pdf|confidential|storage\.invalid|X-Amz/);
    const payload = JSON.parse(envelopes[0].split("\n")[2]);
    expect(payload.environment).toBe("testing");
    expect(payload.sdk.settings.infer_ip).toBe("never");
    expect(payload.user).toEqual({ ip_address: null });
    expect(payload.exception.values[0].stacktrace.frames.at(-1).filename).toStartWith("app:///assets/");
    expect(payload.tags).toEqual({ runtime: "worker", operation: "download.file", http_status: 502 });
  } finally {
    globalThis.fetch = original;
    if (previous === undefined) delete process.env.TRANSFER_DOWNLOAD_SECRET;
    else process.env.TRANSFER_DOWNLOAD_SECRET = previous;
  }
});

test("late ZIP errors reach Sentry, revocation and quota errors do not", async () => {
  const original = globalThis.fetch;
  const previous = process.env.TRANSFER_DOWNLOAD_SECRET;
  const stream = globalThis.FixedLengthStream;
  const envelopes = [];
  const files = [{ name: "private.pdf", size: 2 }, { name: "secret.pdf", size: 2 }];
  let failure;
  globalThis.FixedLengthStream = class extends TransformStream {
    constructor() { super(); }
  };
  process.env.TRANSFER_DOWNLOAD_SECRET = crypto.randomUUID();
  globalThis.fetch = async (input, init) => {
    if (new URL(input).hostname === "sentry.invalid") {
      envelopes.push(init.body);
      return new Response("{}");
    }
    if (input === "https://objects.invalid/0") return new Response("ok");
    if (input === "https://objects.invalid/1") throw new Error("secret.pdf could not be read");
    const { path, args: [args] } = JSON.parse(init.body);
    if (path === "transferReads:releaseArchive" || (args.fileIndex && failure === "revoked")) {
      return Response.json({ status: "success", value: null });
    }
    if (failure === "quota") {
      return Response.json({ status: "error", errorMessage: "quota", errorData: "TRANSFER_DOWNLOAD_EXHAUSTED" },
        { status: 560 });
    }
    const value = { transferId: "test", files, url: "https://objects.invalid/" + args.fileIndex };
    return Response.json({ status: "success", value });
  };
  try {
    for (failure of ["quota", "revoked", "storage"]) {
      const tasks = [];
      const req = new Request("https://fugace.link/api/transfers/archive", {
        method: "POST", body: new URLSearchParams({ token: "abcd-2345-6789-efgh" }),
      });
      const response = await worker.fetch(req, {}, { waitUntil: p => tasks.push(p) });
      if (failure === "quota") expect(response.status).toBe(410);
      else {
        expect(response.status).toBe(200);
        await expect(response.arrayBuffer()).rejects.toThrow();
      }
      await new Promise(resolve => setTimeout(resolve, 0));
      await Promise.all(tasks);
      expect(envelopes).toHaveLength(failure === "storage" ? 1 : 0);
    }
    expect(envelopes[0]).toContain("archive.stream");
    expect(envelopes[0]).not.toMatch(/abcd-2345|\.pdf|objects\.invalid/);
  } finally {
    globalThis.fetch = original;
    if (stream === undefined) delete globalThis.FixedLengthStream;
    else globalThis.FixedLengthStream = stream;
    if (previous === undefined) delete process.env.TRANSFER_DOWNLOAD_SECRET;
    else process.env.TRANSFER_DOWNLOAD_SECRET = previous;
  }
});
