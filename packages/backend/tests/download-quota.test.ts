import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { test } from "node:test";
import { securityFixture } from "./security-fixture";
import { api, internal } from "../convex/_generated/api";
import { shareCodeHash } from "../convex/transfers/shareCodes";
import { downloadProof } from "../shared/download-proof";

const token = "b".repeat(48);

async function fixture() {
  const { t } = await securityFixture();
  const expiresAt = Date.now() + 60_000;
  const transferId = await t.run((ctx) => ctx.db.insert("transfers", {
    state: "ready",
    ownerId: "sender",
    shareHash: createHash("sha256").update(token).digest("hex"),
    files: Array.from({ length: 20 }, (_, i) => ({ name: `${i}.png`, size: 1024 })),
    expiresAt,
    purgeAt: expiresAt,
  }));
  const claim = () => t.mutation(internal.transferState.claimDownload, { transferId });
  return { t, transferId, claim };
}

test("only ten concurrent requests can claim a transfer, including older records", async () => {
  const { t, claim } = await fixture();
  const results = await Promise.all(Array.from({ length: 15 }, claim));
  assert.equal(results.filter(Boolean).length, 10);
  assert.equal(results.filter((claimed) => claimed === false).length, 5);
  assert.equal((await t.action(api.transferDownloads.open, { token }))?.remainingDownloads, 0);
});

test("expiry and revocation are checked again at the time of the claim", async () => {
  const { t, transferId, claim } = await fixture();
  await t.run((ctx) => ctx.db.patch(transferId, { state: "revoked" }));
  assert.equal(await claim(), null);
  await t.run((ctx) => ctx.db.patch(transferId, { state: "ready", expiresAt: Date.now() - 1 }));
  assert.equal(await claim(), null);
  assert.equal((await t.run((ctx) => ctx.db.get(transferId)))?.downloadCount, undefined);
});

test("file and ZIP share a quota across link formats, with no public bypass", async () => {
  const settings = {
    TRANSFER_DOWNLOAD_SECRET: crypto.randomUUID(),
    BETTER_AUTH_SECRET: "share-test",
    R2_TRANSFERS_ENDPOINT: "https://objects.invalid",
    R2_TRANSFERS_BUCKET: "test",
    R2_TRANSFERS_ACCESS_KEY_ID: "test",
    R2_TRANSFERS_SECRET_ACCESS_KEY: "test",
  };
  const previous = new Map(Object.keys(settings).map((key) => [key, process.env[key]]));
  Object.assign(process.env, settings);
  try {
    const { t, transferId, claim } = await fixture();
    const otherLink = "k7mp-4x9r-8w3n-6b2d";
    await t.run((ctx) => ctx.db.patch(transferId, { codeHash: shareCodeHash(otherLink) }));
    function request(fileIndex: number, archive: boolean, link = token) {
      const args = { token: link, archiveId: archive ? "test-zip" : undefined, fileIndex, issuedAt: Date.now() };
      return { ...args, proof: downloadProof(settings.TRANSFER_DOWNLOAD_SECRET, args) };
    }
    const { download, open } = api.transferDownloads;
    assert.equal((await t.action(open, { token }))?.remainingDownloads, 10);
    assert.equal(await t.action(download, request(20, false)), null);
    await assert.rejects(t.action(download, { ...request(1, false), archiveId: "test-zip" }));
    const preview = { token, fileIndex: 0, preview: true, issuedAt: Date.now() };
    assert.equal(await t.action(download, {
      ...preview, proof: downloadProof(settings.TRANSFER_DOWNLOAD_SECRET, preview),
    }), null);
    assert.equal((await t.action(open, { token }))?.remainingDownloads, 10);

    const single = await t.action(download, request(1, false));
    assert.ok(single && "url" in single);
    for (let i = 0; i < 8; i++) assert.equal(await claim(), true);
    assert.equal((await t.action(open, { token: otherLink }))?.remainingDownloads, 1);
    for (let i = 0; i < 20; i++) {
      const result = await t.action(download, request(i, true, otherLink));
      assert.ok(result && "url" in result);
      assert.equal(result.files?.length, 20);
    }
    await assert.rejects(t.action(download, request(0, true)), /TRANSFER_DOWNLOAD_EXHAUSTED/);
    await assert.rejects(t.action(download, request(1, false)), /TRANSFER_DOWNLOAD_EXHAUSTED/);
  } finally {
    for (const [key, value] of previous) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  }
});
