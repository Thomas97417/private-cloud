import { env } from "@private-cloud/env/web";
import { createFileRoute } from "@tanstack/react-router";

// Crawlers need access to HTML pages to see their noindex directive.
const rules = `User-agent: *
Disallow: /api/
Disallow: /_serverFn/

Sitemap: ${env.VITE_SITE_URL}/sitemap.xml
`;

const headers = {
  "Content-Type": "text/plain; charset=utf-8",
  "Cache-Control": "public, max-age=3600",
};

export const Route = createFileRoute("/robots.txt")({
  server: {
    handlers: {
      GET: () => new Response(rules, { headers }),
      HEAD: () => new Response(null, { headers }),
    },
  },
});
