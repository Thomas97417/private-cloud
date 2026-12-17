import { test } from "node:test";
import assert from "node:assert/strict";
import { handleOAuthUserInfo } from "better-auth/oauth2";
import { api, components, internal } from "../convex/_generated/api";
import { securityFixture } from "./security-fixture";
import { account, email, origin } from "./account-fixture";

test("the account menu and settings only receive the id, name, email and admin flag", async () => {
  const { t, id, sessions } = await account();
  const user = t.withIdentity({ subject: id, sessionId: sessions[0] });
  assert.deepEqual(await user.query(api.auth.getCurrentUser), { _id: id, name: "Test", email, isAdmin: false });
});

test("only the owner can preview eligible images without using a download", async () => {
  const { t, id, sessions } = await account();
  const owner = t.withIdentity({ subject: id, sessionId: sessions[0] });
  const expiresAt = Date.now() + 60_000;
  const transferId = await t.run(ctx => ctx.db.insert("transfers", {
    ownerId: id, state: "ready", shareHash: "a".repeat(64), expiresAt, purgeAt: expiresAt,
    files: [{ name: "photo.png", size: 25 }, { name: "notes.txt", size: 10 }],
  }));
  const preview = (fileIndex: number) => owner.mutation(internal.transferReads.authorize, {
    selector: { transferId }, fileIndex, preview: true,
  });
  assert.equal((await preview(0))?.remainingDownloads, 10);
  assert.equal(await preview(1), null);
  await t.run(ctx => ctx.db.patch(transferId, { ownerId: "other" }));
  assert.equal(await preview(0), null);
});

test("OAuth linking requires a verified local mailbox and preserves existing links", async () => {
  const { t, mail } = await securityFixture();
  const { createAuth } = await import("../convex/auth");
  await t.action(async (ctx) => {
    const auth = createAuth(ctx);
    const { user } = await auth.api.signUpEmail({ body: {
      email, password: crypto.randomUUID(), name: "Test",
    } });
    const context = await auth.$context;
    const login = (providerId: string) => handleOAuthUserInfo(
      { context } as Parameters<typeof handleOAuthUserInfo>[0],
      {
        userInfo: { id: "external", email, name: "Test", emailVerified: true },
        account: { providerId, accountId: "external" },
      },
    );
    for (const provider of ["github", "google"]) {
      assert.equal((await login(provider)).error, "account not linked");
    }
    const token = new URL(mail[0].url).searchParams.get("token")!;
    await auth.api.verifyEmail({ query: { token } });
    for (const provider of ["github", "google"]) {
      assert.equal((await login(provider)).data?.user.id, user.id);
      assert.equal((await login(provider)).data?.user.id, user.id);
    }
  });
});

test("a recovery link issued before tracking started cannot change the password", async () => {
  const { t, id, createAuth } = await account();
  const token = crypto.randomUUID();
  await t.run((ctx) => ctx.runMutation(components.betterAuth.adapter.create, {
    input: { model: "verification", data: {
      identifier: `reset-password:${token}`, value: id, expiresAt: Date.now() + 60_000,
      createdAt: Date.now(), updatedAt: Date.now(),
    } },
  }));
  await t.action(async (ctx) => {
    await assert.rejects(createAuth(ctx).api.resetPassword({
      body: { token, newPassword: crypto.randomUUID() },
    }), /invalid token/i);
  });
});

test("reset invalidates both sessions and replaces earlier recovery links", async () => {
  const { t, mail, createAuth, id, sessions } = await account();
  const devices = sessions.map((sessionId) => t.withIdentity({ subject: id, sessionId }));
  for (const device of devices) assert.equal((await device.query(api.auth.getCurrentUser))?._id, id);
  await t.action(async (ctx) => {
    const auth = createAuth(ctx);
    const request = () => auth.api.requestPasswordReset({ body: { email } });
    await request();
    await request();
    const tokens = mail.slice(1).map(({ url }) => new URL(url).pathname.split("/").pop()!);
    assert.equal(tokens.length, 2);
    const reset = (token: string) => auth.api.resetPassword({ body: { token, newPassword: crypto.randomUUID() } });
    await assert.rejects(reset(tokens[0]), /invalid token/i);
    assert.equal((await reset(tokens[1])).status, true);
    await assert.rejects(reset(tokens[1]), /invalid token/i);
  });
  for (const device of devices) assert.equal(await device.query(api.auth.getCurrentUser), null);
  assert.deepEqual(await t.run((ctx) => ctx.db.query("passwordRecovery").collect()), []);
});

test("changing email confirms the current mailbox before verifying the new one", async () => {
  const { t, mail, createAuth, id, password } = await account();
  const next = "new@example.com";
  await t.action(async (ctx) => {
    const auth = createAuth(ctx);
    const response = await auth.api.signInEmail({ body: { email, password }, asResponse: true });
    const headers = new Headers({
      cookie: response.headers.getSetCookie().map((entry) => entry.split(";")[0]).join("; "),
    });
    const { internalAdapter } = await auth.$context;
    const verify = (i: number) => auth.api.verifyEmail({
      query: { token: new URL(mail[i].url).searchParams.get("token")! }, headers,
    });
    await auth.api.changeEmail({ body: { newEmail: next }, headers });
    assert.equal(mail[1].to, email);
    assert.equal(mail[1].newEmail, next);
    assert.equal((await internalAdapter.findUserById(id))?.email, email);
    await verify(1);
    assert.equal(mail[2].to, next);
    assert.equal((await internalAdapter.findUserById(id))?.email, email);
    await verify(2);
    assert.equal((await internalAdapter.findUserById(id))?.email, next);
  });
});

test("recovery email limits persist across actions and leave the last link usable", async () => {
  const { t, mail, createAuth } = await account();
  for (let i = 0; i < 4; i++) {
    await t.action(async (ctx) => {
      const result = await createAuth(ctx).api.requestPasswordReset({ body: { email } });
      assert.equal(result.status, true);
    });
  }
  assert.equal(mail.length, 4); // One verification message and three recovery messages.
  const token = new URL(mail[3].url).pathname.split("/").pop()!;
  await t.action(async (ctx) => {
    await createAuth(ctx).api.resetPassword({ body: { token, newPassword: crypto.randomUUID() } });
  });
});

test("auth HTTP throttling is shared across requests", async () => {
  const { t } = await securityFixture();
  const request = (ip = "192.0.2.1") => t.fetch("/api/auth/request-password-reset", {
    method: "POST",
    headers: { "content-type": "application/json", "cf-connecting-ip": ip, origin },
    body: JSON.stringify({ email }),
  });
  for (let i = 0; i < 5; i++) assert.equal((await request()).status, 200);
  assert.equal((await request()).status, 429);
  assert.equal((await request("192.0.2.2")).status, 200);
});

test("a signed-in user cannot list, share or revoke another account's transfer", async () => {
  const { t, id, sessions } = await account();
  const user = t.withIdentity({ subject: id, sessionId: sessions[0] });
  const expiresAt = Date.now() + 60_000;
  const transferId = await t.run((ctx) => ctx.db.insert("transfers", {
    ownerId: "another-user", shareHash: "a".repeat(64), state: "ready",
    files: [{ name: "test.txt", size: 5 }], expiresAt, purgeAt: expiresAt,
  }));
  assert.deepEqual(await user.query(api.transfers.listActive), []);
  await assert.rejects(user.action(api.transferDownloads.share, { transferId }));
  await assert.rejects(user.mutation(api.transfers.revoke, { transferId }));
  assert.equal(await t.run(async (ctx) => (await ctx.db.get(transferId))?.state), "ready");
});
