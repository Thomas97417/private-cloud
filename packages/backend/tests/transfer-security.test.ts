import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";

import { api, internal } from "../convex/_generated/api";
import { downloadProof } from "../shared/download-proof";
import { shareCodeHash } from "../convex/transfers/shareCodes";
import { signSingleUpload } from "../convex/transfers/uploadStorage";
import { securityFixture, testEnvironment } from "./security-fixture";

const secret = crypto.randomUUID();
const token = "abcd-2345-6789-efgh";
const legacy = "b".repeat(48);
const files = [{ name: "test.txt", size: 5 }, { name: "photo.jpg", size: 10 }];
let restore: () => void;
before(() => {
  restore = testEnvironment({
    BETTER_AUTH_SECRET: crypto.randomUUID(), TRANSFER_DOWNLOAD_SECRET: secret,
    R2_TRANSFERS_ENDPOINT: "https://r2.example.com", R2_TRANSFERS_BUCKET: "test",
    R2_TRANSFERS_ACCESS_KEY_ID: "test", R2_TRANSFERS_SECRET_ACCESS_KEY: "test",
  });
});
after(() => restore());

async function fixture() {
  const { t } = await securityFixture();
  const expiresAt = Date.now() + 120_000;
  const transferId = await t.run((ctx) => ctx.db.insert("transfers", {
    state: "ready", ownerId: "owner", files, expiresAt, purgeAt: expiresAt,
    codeHash: shareCodeHash(token), shareHash: createHash("sha256").update(legacy).digest("hex"),
  }));
  function download(fileIndex: number, archiveId?: string, value = token) {
    const input = { fileIndex, archiveId, token: value, issuedAt: Date.now() };
    return t.action(api.transferDownloads.download, { ...input, proof: downloadProof(secret, input) });
  }
  return { t, transferId, download };
}

test("only the Worker can request file URLs, scoped to one file and a short time", async () => {
  const { t, download } = await fixture();
  const manifest = await t.action(api.transferDownloads.open, { token });
  assert.deepEqual(Object.keys(manifest!).sort(), ["expiresAt", "files", "remainingDownloads", "serverTime"]);
  const input = { token, fileIndex: 0, issuedAt: Date.now() };
  const proof = downloadProof(secret, input);
  for (const changes of [{ fileIndex: 1 }, { preview: true }, { archiveId: "other" }, { proof: "0".repeat(64) }]) {
    await assert.rejects(t.action(api.transferDownloads.download, { ...input, proof, ...changes }));
  }
  const stale = { ...input, issuedAt: Date.now() - 60_000 };
  await assert.rejects(t.action(api.transferDownloads.download, { ...stale, proof: downloadProof(secret, stale) }));
  assert.throws(() => downloadProof(undefined, input));
  assert.equal(await download(-1), null);
  const object = await download(1);
  assert.equal(new URL(object!.url).searchParams.get("X-Amz-Expires"), "30");
});

test("revocation and expiry apply to direct files, old links and the next ZIP entry", async () => {
  const { t, transferId, download } = await fixture();
  const archiveId = crypto.randomUUID();
  assert.ok(await download(0, archiveId));
  assert.ok(await download(0, undefined, legacy));
  for (const patch of [
    { state: "revoked" as const },
    { state: "draft" as const },
    { state: "ready" as const, expiresAt: Date.now() - 1000 },
  ]) {
    await t.run((ctx) => ctx.db.patch(transferId, patch));
    assert.equal(await download(0), null);
    assert.equal(await download(0, undefined, legacy), null);
    assert.equal(await download(1, archiveId), null);
    assert.equal(await t.action(api.transferDownloads.open, { token }), null);
  }
});

test("archive slots are shared across link formats and released only by their owner", async () => {
  const { t, transferId, download } = await fixture();
  const first = crypto.randomUUID();
  const second = crypto.randomUUID();
  assert.ok(await download(0, first));
  assert.ok(await download(0, second, legacy));
  await assert.rejects(download(0, crypto.randomUUID()));
  await t.mutation(api.transferReads.releaseArchive, { transferId, archiveId: "other" });
  const slots = () => t.run(async (ctx) => (await ctx.db.get(transferId))?.archives?.length);
  assert.equal(await slots(), 2);
  assert.ok(await download(1, first));
  await t.mutation(api.transferReads.releaseArchive, { transferId, archiveId: first });
  assert.equal(await slots(), 1);
});

test("the read budget covers all tokens for a transfer", async () => {
  const { t, transferId } = await fixture();
  const read = () => t.mutation(internal.transferReads.authorize, { selector: { transferId }, fileIndex: 0 });
  for (let i = 0; i < 60; i++) assert.ok(await read());
  await assert.rejects(t.mutation(internal.transferReads.authorize, {
    selector: { codeHash: shareCodeHash(token) }, fileIndex: 1,
  }));
});

test("single PUTs bind size, disposition, cache control and overwrite guard", async () => {
  const upload = await signSingleUpload("test", files[0], Date.now() + 10_000);
  const signed = new URL(upload.url).searchParams.get("X-Amz-SignedHeaders")!.split(";");
  for (const name of ["content-length", "content-type", "content-disposition", "cache-control", "if-none-match"]) {
    assert.ok(signed.includes(name), name);
  }
});
