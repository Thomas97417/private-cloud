import { convexTest } from "convex-test";
import { fileURLToPath } from "node:url";
import { internalAction } from "../convex/_generated/server";
import schema from "../convex/schema";

// Bun does not implement Vite's import.meta.glob used by the component test helpers.
export function modules(directory: URL) {
  const cwd = fileURLToPath(directory);
  return Object.fromEntries(
    Array.from(new Bun.Glob("**/*.{ts,js}").scanSync({ cwd }), (path) =>
      [path, () => import(new URL(path, directory).href)]),
  );
}

export async function securityFixture() {
  const mail: { to: string; url: string; newEmail?: string }[] = [];
  const capture = internalAction(async (_, args: typeof mail[number]) => {
    mail.push(args);
  });
  const t = convexTest(schema, {
    ...modules(new URL("../convex/", import.meta.url)),
    "sendEmails.tsx": async () => ({ sendResetPasswordEmail: capture, sendVerificationEmail: capture }),
  });
  for (const [name, entry] of [
    ["betterAuth", import.meta.resolve("@convex-dev/better-auth/test")],
    ["rateLimiter", import.meta.resolve("@convex-dev/rate-limiter/test")],
  ]) {
    const directory = new URL("./component/", entry);
    const { default: componentSchema } = await import(new URL("schema.ts", directory).href);
    t.registerComponent(name, componentSchema, modules(directory));
  }
  return { t, mail };
}

export function testEnvironment(values: Record<string, string>) {
  const previous = new Map(Object.keys(values).map((key) => [key, process.env[key]]));
  Object.assign(process.env, values);
  return () => {
    for (const [key, value] of previous) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  };
}
