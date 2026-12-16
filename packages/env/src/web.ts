import { createEnv } from "@t3-oss/env-core";
import { z } from "zod";

export const env = createEnv({
  clientPrefix: "VITE_",
  client: {
    VITE_CONVEX_URL: z.url(),
    VITE_CONVEX_SITE_URL: z.url(),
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
