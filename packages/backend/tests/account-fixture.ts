import { after, before } from "node:test";
import { securityFixture, testEnvironment } from "./security-fixture";

export const origin = "https://app.example.com";
export const email = "test@example.com";
let restore: () => void;
before(() => {
  restore = testEnvironment({
    BETTER_AUTH_SECRET: crypto.randomUUID(), SITE_URL: origin, BETTER_AUTH_URL: origin,
    CONVEX_SITE_URL: "https://local-test.convex.site", EMAIL_FROM: "test@example.com",
    GOOGLE_CLIENT_ID: "test", GOOGLE_CLIENT_SECRET: "test",
    GITHUB_CLIENT_ID: "test", GITHUB_CLIENT_SECRET: "test",
  });
});
after(() => restore());

export async function account() {
  const { t, mail } = await securityFixture();
  const { createAuth } = await import("../convex/auth");
  const password = crypto.randomUUID();
  const { id, sessions } = await t.action(async (ctx) => {
    const auth = createAuth(ctx);
    const { user } = await auth.api.signUpEmail({ body: { email, password, name: "Test" } });
    const token = new URL(mail[0].url).searchParams.get("token")!;
    await auth.api.verifyEmail({ query: { token } });
    const { internalAdapter } = await auth.$context;
    const first = await internalAdapter.createSession(user.id);
    const second = await internalAdapter.createSession(user.id);
    return { id: user.id, sessions: [first.id, second.id] };
  });
  return { t, mail, createAuth, id, sessions, password };
}
