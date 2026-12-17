import { env } from "@private-cloud/env/web";
import type { AnyRouteMatch } from "@tanstack/react-router";
import { createIsomorphicFn } from "@tanstack/react-start";
import { getRequest } from "@tanstack/react-start/server";

import { publicPages, type PublicPath } from "./pages";

const currentOrigin = createIsomorphicFn()
  .server(() => new URL(getRequest().url).origin)
  .client(() => window.location.origin);

type PublicPageContext = {
  match: { fullPath: PublicPath };
  matches: Pick<AnyRouteMatch, "globalNotFound" | "status">[];
};

export function publicPageHead({ match, matches }: PublicPageContext) {
  // TanStack can still match a public parent on a 404 such as /terms/missing.
  if (
    matches.some(
      (m) =>
        m.globalNotFound || m.status === "notFound" || m.status === "error",
    )
  ) {
    return {};
  }

  const path = match.fullPath;
  const { title, description } = publicPages[path];
  const origin = env.VITE_SITE_URL;
  const url = origin + path;
  const image = origin + "/images/transfer-centered.webp";
  const imageAlt =
    "Transfert de fichiers entre un téléphone et un ordinateur avec Fugace";
  const meta = [
    { title },
    { name: "description", content: description },
    { property: "og:type", content: "website" },
    { property: "og:locale", content: "fr_FR" },
    { property: "og:site_name", content: "Fugace" },
    { property: "og:title", content: title },
    { property: "og:description", content: description },
    { property: "og:url", content: url },
    { property: "og:image", content: image },
    { property: "og:image:type", content: "image/webp" },
    { property: "og:image:width", content: "1254" },
    { property: "og:image:height", content: "1254" },
    { property: "og:image:alt", content: imageAlt },
    { name: "twitter:card", content: "summary_large_image" },
    { name: "twitter:title", content: title },
    { name: "twitter:description", content: description },
    { name: "twitter:image", content: image },
    { name: "twitter:image:alt", content: imageAlt },
  ];
  // The root route defaults to noindex, including on preview hosts.
  if (currentOrigin() === origin) {
    meta.push({
      name: "robots",
      content: "index, follow, max-image-preview:large",
    });
  }

  const schema = {
    "@context": "https://schema.org",
    ...(path === "/"
      ? {
          "@type": "WebSite",
          name: "Fugace",
          mainEntity: {
            "@type": "Service",
            name: "Fugace",
            serviceType: "Transfert de fichiers",
            url,
          },
        }
      : {
          "@type": "WebPage",
          name: title,
          isPartOf: { "@type": "WebSite", name: "Fugace", url: origin + "/" },
        }),
    url,
    description,
    image,
    inLanguage: "fr",
  };
  return {
    meta,
    links: [{ rel: "canonical", href: url }],
    scripts: [
      {
        type: "application/ld+json",
        children: JSON.stringify(schema).replaceAll("<", "\\u003c"),
      },
    ],
  };
}
