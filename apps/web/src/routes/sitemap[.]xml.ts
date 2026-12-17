import { env } from "@private-cloud/env/web";
import { createFileRoute } from "@tanstack/react-router";

import { publicPages } from "@/lib/seo/pages";

const sitemap = [
  '<?xml version="1.0" encoding="UTF-8"?>',
  '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
  ...Object.keys(publicPages).map(
    (path) => `  <url><loc>${env.VITE_SITE_URL}${path}</loc></url>`,
  ),
  "</urlset>",
].join("\n");

const headers = {
  "Content-Type": "application/xml; charset=utf-8",
  "Cache-Control": "public, max-age=3600",
};

export const Route = createFileRoute("/sitemap.xml")({
  server: {
    handlers: {
      GET: () => new Response(sitemap, { headers }),
      HEAD: () => new Response(null, { headers }),
    },
  },
});
