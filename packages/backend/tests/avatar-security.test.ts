import { spyOn, test } from "bun:test";
import assert from "node:assert/strict";
import { R2 } from "@convex-dev/r2";
import { defineSchema, mutationGeneric } from "convex/server";
import { decode } from "jpeg-js";

import { api, internal } from "../convex/_generated/api";
import { encodeAvatar } from "../convex/avatarUpload";
import { AVATAR_RGBA_BYTES, AVATAR_SIDE } from "../shared/avatar";
import { account, email } from "./account-fixture";

test("the server encodes only fixed-size rasters as JPEG", () => {
  for (const size of [0, AVATAR_RGBA_BYTES - 1, AVATAR_RGBA_BYTES + 1]) {
    assert.throws(() => encodeAvatar(new ArrayBuffer(size)), /Photo invalide/);
  }
  const jpeg = encodeAvatar(new ArrayBuffer(AVATAR_RGBA_BYTES));
  assert.deepEqual([...jpeg.slice(0, 3)], [255, 216, 255]);
  const image = decode(jpeg);
  assert.equal(image.width, AVATAR_SIDE);
  assert.equal(image.height, AVATAR_SIDE);
});

test("avatar replacement is internal and cannot be performed through profile edits", async () => {
  const { t, createAuth, id, sessions, password } = await account();
  const owner = t.withIdentity({ subject: id, sessionId: sessions[0] });
  const key = `avatars/${id}/${crypto.randomUUID()}`;
  await assert.rejects(t.mutation(internal.r2.publishAvatar, { key }));
  await assert.rejects(owner.mutation(internal.r2.publishAvatar, { key: "avatars/other/" + crypto.randomUUID() }));
  await owner.mutation(internal.r2.publishAvatar, { key });
  assert.equal((await owner.query(api.auth.getCurrentUser))?.image, key);
  await t.action(async (ctx) => {
    const auth = createAuth(ctx);
    const response = await auth.api.signInEmail({ body: { email, password }, asResponse: true });
    const headers = new Headers({
      cookie: response.headers.getSetCookie().map((entry) => entry.split(";")[0]).join("; "),
    });
    await auth.api.updateUser({ body: { image: "avatars/other/test", name: "Updated" }, headers });
  });
  const user = await owner.query(api.auth.getCurrentUser);
  assert.equal(user?.name, "Updated");
  assert.equal(user?.image, key);
});

test("a failed upload keeps the previous avatar, cleanup spares the current one", async () => {
  const { t, createAuth, id, sessions } = await account();
  const owner = t.withIdentity({ subject: id, sessionId: sessions[0] });
  const deleted: string[] = [];
  t.registerComponent("r2", defineSchema({}), {
    "_generated/server.ts": async () => ({}),
    "lib.ts": async () => ({
      deleteObject: mutationGeneric(async (_, { key }: { key: string }) => { deleted.push(key); }),
    }),
  });
  const old = `avatars/${id}/${crypto.randomUUID()}`;
  await owner.mutation(internal.r2.publishAvatar, { key: old });
  const store = spyOn(R2.prototype, "store").mockRejectedValueOnce(new Error("offline"));
  const pixels = new ArrayBuffer(AVATAR_RGBA_BYTES);
  try {
    await assert.rejects(t.action(api.avatarUpload.upload, { pixels }));
    await assert.rejects(owner.action(api.avatarUpload.upload, { pixels }));
    assert.equal((await owner.query(api.auth.getCurrentUser))?.image, old);
    assert.deepEqual(deleted, []);
    const failed = store.mock.calls[0][2] as { key: string };
    store.mockImplementationOnce(async (_, __, opts) => (opts as { key: string }).key);
    await owner.action(api.avatarUpload.upload, { pixels });
    const key = (await owner.query(api.auth.getCurrentUser))!.image!;
    assert.notEqual(key, old);
    assert.deepEqual(deleted, [old]);
    await t.mutation(internal.r2.cleanupAvatar, { userId: id, key });
    await t.mutation(internal.r2.cleanupAvatar, { userId: id, key: failed.key });
    assert.deepEqual(deleted, [old, failed.key]);
    await t.action(async (ctx) => {
      const { internalAdapter } = await createAuth(ctx).$context;
      await internalAdapter.deleteUser(id);
    });
    assert.deepEqual(deleted, [old, failed.key, key]);
  } finally {
    store.mockRestore();
  }
});
