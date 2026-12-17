import { afterEach, beforeEach, expect, test } from "bun:test";
import { downloadProof } from "@private-cloud/backend/shared/download-proof";
import worker from "../dist/server/index.js";

const originalFetch = globalThis.fetch;
const originalStream = globalThis.FixedLengthStream;
const previous = process.env.TRANSFER_DOWNLOAD_SECRET;
const secret = crypto.randomUUID();
const token = "abcd-2345-6789-efgh";
const files = [{ name: "test.txt", size: 5 }, { name: "other.txt", size: 5 }];
const storageUrl = "https://storage.example.com/private-object";
const requests = [];

function request(path, fields) {
  return worker.fetch(new Request("https://app.example.com" + path, fields && {
    method: "POST",
    body: new URLSearchParams(fields),
  }));
}

beforeEach(() => {
  requests.length = 0;
  process.env.TRANSFER_DOWNLOAD_SECRET = secret;
  globalThis.FixedLengthStream = class extends TransformStream {
    constructor() { super(); }
  };
  globalThis.fetch = async (input, init) => {
    if (input === storageUrl) {
      expect(init.redirect).toBe("manual");
      return new Response("hello", { headers: {
        "Content-Length": "5", "Content-Type": "text/html",
        "Content-Disposition": "attachment; filename=test.txt",
        "X-Storage-Only": "hidden",
      } });
    }
    const { path, args: [args] } = JSON.parse(init.body);
    requests.push({ path, args });
    if (path === "transferReads:releaseArchive") return Response.json({ status: "success", value: null });
    expect(path).toBe("transferDownloads:download");
    expect(args.proof).toBe(downloadProof(secret, args));
    return Response.json({
      status: "success", value: { files, transferId: "test-id", url: storageUrl },
    });
  };
});

afterEach(() => {
  globalThis.fetch = originalFetch;
  globalThis.FixedLengthStream = originalStream;
  if (previous === undefined) delete process.env.TRANSFER_DOWNLOAD_SECRET;
  else process.env.TRANSFER_DOWNLOAD_SECRET = previous;
});

test("HTML cannot be framed and private pages are not cached", async () => {
  for (const path of ["/", "/sign-in", "/reset-password", "/t", "/transfert"]) {
    const response = await request(path);
    expect(response.status).toBe(200);
    expect(response.headers.get("content-security-policy")).toContain("frame-ancestors 'none'");
    expect(response.headers.get("x-frame-options")).toBe("DENY");
    expect(response.headers.get("x-content-type-options")).toBe("nosniff");
    if (path !== "/") expect(response.headers.get("cache-control")).toContain("no-store");
    await response.text();
  }
});

test("individual downloads stream bytes without exposing storage credentials or active content", async () => {
  const res = await request("/api/transfers/file", { token, fileIndex: "0" });
  expect(res.status).toBe(200);
  expect(res.headers.get("content-type")).toBe("application/octet-stream");
  expect(res.headers.get("content-disposition")).toContain("attachment");
  expect(res.headers.get("cache-control")).toContain("no-store");
  expect(res.headers.get("x-storage-only")).toBeNull();
  expect(res.headers.get("location")).toBeNull();
  expect(await res.text()).toBe("hello");
  expect(JSON.stringify(requests)).not.toContain(secret);
  expect(requests[0].args.archiveId).toBeUndefined();
});

test("an archive authorizes each object in sequence and releases its slot", async () => {
  const res = await request("/api/transfers/archive", { token });
  expect(res.status).toBe(200);
  expect(res.headers.get("content-type")).toBe("application/zip");
  const zip = new Uint8Array(await res.arrayBuffer());
  expect([...zip.slice(0, 2)]).toEqual([80, 75]);
  await new Promise((resolve) => setTimeout(resolve, 0));
  expect(requests.map(({ args }) => args.fileIndex)).toEqual([0, 1, undefined]);
  expect(requests[2].path).toBe("transferReads:releaseArchive");
  expect(new Set(requests.map(({ args }) => args.archiveId)).size).toBe(1);
});

test("revoking a share between ZIP entries stops the stream and releases its slot", async () => {
  const normalFetch = globalThis.fetch;
  let objects = 0;
  globalThis.fetch = async (input, init) => {
    if (input === storageUrl) objects++;
    else if (JSON.parse(init.body).args[0].fileIndex === 1) {
      return Response.json({ status: "success", value: null });
    }
    return normalFetch(input, init);
  };
  const response = await request("/api/transfers/archive", { token });
  await expect(response.arrayBuffer()).rejects.toThrow();
  await new Promise((resolve) => setTimeout(resolve, 0));
  expect(objects).toBe(1);
  expect(requests.at(-1).path).toBe("transferReads:releaseArchive");
});

test("the Worker distinguishes rate limits from storage or signature failures", async () => {
  for (const [errorData, status] of [["TRANSFER_READ_LIMIT", 429], ["internal details", 502]]) {
    globalThis.fetch = async () => Response.json({
      status: "error", errorMessage: "internal details", errorData,
    }, { status: 560 });
    const response = await request("/api/transfers/archive", { token });
    expect(response.status).toBe(status);
    expect(await response.text()).not.toContain("internal details");
  }
});

test("malformed forms, revoked shares and missing Worker secrets fail closed", async () => {
  for (const fields of [{ token }, { token, fileIndex: "-1" }, { token, fileIndex: "0", extra: "a".repeat(300) }]) {
    expect((await request("/api/transfers/file", fields)).status).toBe(404);
  }
  delete process.env.TRANSFER_DOWNLOAD_SECRET;
  expect((await request("/api/transfers/archive", { token })).status).toBe(502);
  expect(requests).toEqual([]);
  process.env.TRANSFER_DOWNLOAD_SECRET = secret;
  globalThis.fetch = async () => Response.json({ status: "success", value: null });
  const denied = await request("/api/transfers/file", { token, fileIndex: "0" });
  expect(denied.status).toBe(404);
  expect(denied.headers.get("content-security-policy")).toContain("frame-ancestors 'self'");
  expect(await denied.text()).toContain('data-archive-error="unavailable"');
});
