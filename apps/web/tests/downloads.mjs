import { afterEach, beforeEach, expect, test } from "bun:test";
import { downloadProof } from "@private-cloud/backend/shared/download-proof";

import worker from "../dist/server/index.js";

const token = "k7mp-4x9r-8w3n-6b2d";
const secret = crypto.randomUUID();
const originalSecret = process.env.TRANSFER_DOWNLOAD_SECRET;
const originalFetch = globalThis.fetch;
const originalStream = globalThis.FixedLengthStream;
const files = [{ name: "one.txt", size: 3 }, { name: "two.txt", size: 3 }];
let requests;
let exhausted;

beforeEach(() => {
  requests = [];
  exhausted = false;
  process.env.TRANSFER_DOWNLOAD_SECRET = secret;
  globalThis.FixedLengthStream = class extends TransformStream {
    constructor() { super(); }
  };
  globalThis.fetch = async (input, init) => {
    const url = new URL(input);
    if (url.hostname === "objects.invalid") {
      return new Response(url.pathname === "/0" ? "one" : "two", {
        headers: { "Content-Disposition": 'attachment; filename="test.txt"' },
      });
    }
    const { path, args: [args] } = JSON.parse(init.body);
    if (path === "transferReads:releaseArchive") return Response.json({ status: "success", value: null });
    requests.push({ path, ...args });
    if (exhausted) return Response.json({
      status: "error", errorMessage: "exhausted", errorData: "TRANSFER_DOWNLOAD_EXHAUSTED",
    }, { status: 560 });
    const value = {
      url: "https://objects.invalid/" + args.fileIndex,
      files, transferId: "test-id",
    };
    return Response.json({ status: "success", value });
  };
});

afterEach(() => {
  globalThis.fetch = originalFetch;
  if (originalStream === undefined) delete globalThis.FixedLengthStream;
  else globalThis.FixedLengthStream = originalStream;
  if (originalSecret === undefined) delete process.env.TRANSFER_DOWNLOAD_SECRET;
  else process.env.TRANSFER_DOWNLOAD_SECRET = originalSecret;
});

function submit(route, fields = {}) {
  return worker.fetch(new Request("https://fugace.link/api/transfers/" + route, {
    method: "POST",
    body: new URLSearchParams({ token, ...fields }),
  }));
}

test("single files stream privately without exposing the R2 URL", async () => {
  const response = await submit("download", { fileIndex: "1", archive: "true" });
  expect(response.status).toBe(200);
  expect(await response.text()).toBe("two");
  expect(response.headers.get("location")).toBeNull();
  expect(response.headers.get("cache-control")).toContain("no-store");
  expect(response.headers.get("content-disposition")).toContain("test.txt");
  expect(requests).toHaveLength(1);
  expect(requests[0]).toMatchObject({ path: "transferDownloads:download", token, preview: false, fileIndex: 1 });
  expect(requests[0].archiveId).toBeUndefined();
  expect(requests[0].proof).toBe(downloadProof(secret, requests[0]));
});

test("the archive always starts with the counted first file and streams all entries", async () => {
  const response = await submit("archive", { fileIndex: "1" });
  expect(response.status).toBe(200);
  expect(response.headers.get("content-type")).toBe("application/zip");
  const zip = await response.text();
  expect(zip).toContain("one.txt");
  expect(zip).toContain("two.txt");
  expect(requests.map(({ fileIndex }) => fileIndex)).toEqual([0, 1]);
  for (const request of requests) {
    expect(request.archiveId).toBeTruthy();
    expect(request.archiveId).toBe(requests[0].archiveId);
    expect(request.proof).toBe(downloadProof(secret, request));
  }
});

test("both endpoints return a specific error once the link is exhausted", async () => {
  exhausted = true;
  for (const route of ["download", "file", "archive"]) {
    const response = await submit(route, { fileIndex: "0" });
    expect(response.status).toBe(410);
    expect(await response.text()).toContain('data-archive-error="exhausted"');
  }
});

test("malformed requests and missing server configuration fail before authorization", async () => {
  expect((await submit("download", { fileIndex: "-1" })).status).toBe(404);
  expect((await submit("archive", { token: "bad" })).status).toBe(404);
  delete process.env.TRANSFER_DOWNLOAD_SECRET;
  expect((await submit("download", { fileIndex: "0" })).status).toBe(502);
  expect(requests).toHaveLength(0);
});
