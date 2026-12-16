import assert from "node:assert/strict";
import { test } from "node:test";

import { shareCode, shareCodeHash } from "../convex/transfers/shareCodes";
import { normalizeShareCode } from "../shared/share-code";
import { isShareToken } from "../shared/transfers";

const code = "k7mp-4x9r-8w3n-6b2d";

test("manual entry and direct links use the same code", () => {
  for (const value of [code, code.toUpperCase(), "K7mp4X9r8w3N6b2d", "K7MP 4X9R 8W3N 6B2D"]) {
    assert.equal(normalizeShareCode(value), code);
    assert.ok(isShareToken(value));
  }
});

test("rejects ambiguous characters, misplaced separators and invalid lengths", () => {
  for (const char of "01iIlLoO_#") {
    assert.equal(normalizeShareCode(char + code.slice(1)), null);
  }
  for (const value of ["", code.slice(1), code + "a", "k7-mp4x9r-8w3n-6b2d", code + "\n"]) {
    assert.equal(isShareToken(value), false);
  }
});

test("keeps both old share token formats separate from short codes", () => {
  for (const token of ["a".repeat(48), `v1.some_ID-2.${"f".repeat(64)}`]) {
    assert.ok(isShareToken(token));
    assert.equal(normalizeShareCode(token), null);
    assert.equal(isShareToken(token.slice(1)), false);
  }
});

test("codes stay stable for a transfer and vary on collision or key rotation", () => {
  const previous = process.env.BETTER_AUTH_SECRET;
  try {
    process.env.BETTER_AUTH_SECRET = "fugace-test-only";
    const first = shareCode("transfer-a", 0);
    assert.equal(first, "3hth-2kxc-t364-f333");
    assert.equal(shareCode("transfer-a", 0), first);
    assert.notEqual(shareCode("transfer-a", 1), first);
    assert.notEqual(shareCode("transfer-b", 0), first);
    const hash = shareCodeHash(first);
    assert.match(hash, /^[a-f0-9]{64}$/);

    process.env.BETTER_AUTH_SECRET = "rotated-test-key";
    assert.notEqual(shareCode("transfer-a", 0), first);
    assert.notEqual(shareCodeHash(first), hash);
    delete process.env.BETTER_AUTH_SECRET;
    assert.throws(() => shareCode("transfer-a", 0));
  } finally {
    if (previous === undefined) delete process.env.BETTER_AUTH_SECRET;
    else process.env.BETTER_AUTH_SECRET = previous;
  }
});
