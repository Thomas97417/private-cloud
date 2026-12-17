import { createEnv } from "@t3-oss/env-core";
import { z } from "zod";

export const env = createEnv({
  clientPrefix: "VITE_",
  client: {
    VITE_CONVEX_URL: z.url(),
    VITE_CONVEX_SITE_URL: z.url(),
    VITE_SENTRY_DSN: z.url({ protocol: /^https$/ }).refine((value) => {
      const url = new URL(value);
      return Boolean(url.username && !url.password && !url.hash && !url.search && /\/\d+$/.test(url.pathname));
    }, "Expected a public HTTPS Sentry DSN").optional(),
    VITE_SENTRY_ENVIRONMENT: z.string().trim().min(1).default("production"),
    VITE_SITE_URL: z
      .url({ protocol: /^https$/, hostname: z.regexes.domain })
      .transform((value) => new URL(value))
      .refine(
        (url) => url.href === url.origin + "/",
        "Expected a public HTTPS origin without credentials, path, query or fragment",
      )
      .transform((url) => url.origin)
      .default("https://fugace.link"),
    VITE_LEGAL_OPERATOR: z.string().trim().min(1).optional(),
    VITE_LEGAL_CONTACT_EMAIL: z.email().optional(),
  },
  runtimeEnv: (import.meta as any).env,
  emptyStringAsUndefined: true,
});
