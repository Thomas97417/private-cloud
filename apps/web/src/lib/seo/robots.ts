export const noIndex = "noindex, nofollow";

export function privatePageHeaders() {
  return {
    "Cache-Control": "no-store",
    "Referrer-Policy": "no-referrer",
    "X-Robots-Tag": noIndex,
  };
}
