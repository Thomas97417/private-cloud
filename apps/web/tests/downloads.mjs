import { afterEach, beforeEach, expect, setSystemTime, test } from "bun:test";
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

async function prepare(route, fields = {}) {
  const response = await submit(route + "?prepare=1", fields);
  expect(response.status).toBe(200);
  expect(response.headers.get("cache-control")).toContain("no-store");
  const { ticket } = await response.json();
  expect(ticket).toBeString();
  expect(ticket).not.toContain(token);
  expect(ticket).not.toContain("objects.invalid");
  return ticket;
}

function retrieve(route, ticket, method = "GET") {
  const url = new URL("https://fugace.link/api/transfers/" + route);
  if (ticket) url.searchParams.set("ticket", ticket);
  return worker.fetch(new Request(url, { method, headers: { Accept: "text/html" } }));
}

test("a mobile GET downloads the selected file without a POST body or an extra claim", async () => {
  const ticket = await prepare("download", { fileIndex: "1" });
  expect(requests).toHaveLength(0);
  const response = await retrieve("download?fileIndex=0&preview=1", ticket);
  expect(response.status).toBe(200);
  expect(response.headers.get("content-disposition")).toContain("attachment");
  expect(await response.text()).toBe("two");
  expect(requests).toHaveLength(1);
  expect(requests[0]).toMatchObject({ token, fileIndex: 1, preview: false });
  expect(requests[0].proof).toBe(downloadProof(secret, requests[0]));

  exhausted = true;
  const retry = await retrieve("download", ticket);
  expect(retry.status).toBe(410);
  expect(await retry.text()).toContain('data-archive-error="exhausted"');
});

test("a ZIP ticket is scoped to the archive and keeps per-entry authorization", async () => {
  const ticket = await prepare("archive");
  expect((await retrieve("download", ticket)).status).toBe(400);
  expect(requests).toHaveLength(0);
  const response = await retrieve("archive", ticket);
  expect(response.headers.get("content-type")).toBe("application/zip");
  expect(await response.text()).toContain("two.txt");
  expect(requests.map(({ fileIndex }) => fileIndex)).toEqual([0, 1]);
  expect(requests[0].archiveId).toBeTruthy();
  expect(requests[1].archiveId).toBe(requests[0].archiveId);
});

test("bare URLs, expired or invalid tickets, previews and HEAD never claim a download", async () => {
  const bare = await retrieve("download");
  expect(bare.status).toBe(400);
  expect(await bare.text()).toContain("Rouvrez le lien de partage");
  const ticket = await prepare("download", { fileIndex: "0" });
  expect((await retrieve("download", ticket, "HEAD")).status).toBe(400);
  expect((await retrieve("archive", ticket)).status).toBe(400);
  expect((await retrieve("download", "bad" + ticket)).status).toBe(400);
  expect((await submit("download?prepare=1", { fileIndex: "0", preview: "1" })).status).toBe(404);
  try {
    setSystemTime(Date.now() + 31_000);
    expect((await retrieve("download", ticket)).status).toBe(400);
  } finally {
    setSystemTime();
  }
  delete process.env.TRANSFER_DOWNLOAD_SECRET;
  expect((await submit("download?prepare=1", { fileIndex: "0" })).status).toBe(502);
  expect(requests).toHaveLength(0);
});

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
