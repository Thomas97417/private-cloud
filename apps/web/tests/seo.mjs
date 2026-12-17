import { afterEach, beforeEach, expect, test } from "bun:test";
import { JSDOM } from "jsdom";

import worker from "../dist/server/index.js";

const origin = new URL(process.env.VITE_SITE_URL || "https://fugace.link").origin;
const paths = ["/", "/pricing", "/privacy", "/terms"];
const originalFetch = globalThis.fetch;
const requests = [];

// Exercise the compiled Start handler without contacting a Convex deployment.
beforeEach(() => {
  requests.length = 0;
  globalThis.fetch = async (_, init) => {
    requests.push(JSON.parse(init.body).path);
    return Response.json({
      status: "success",
      value: [
        { plan: "plus", priceAmount: 690, yearlyPriceAmount: 6900 },
        { plan: "pro", priceAmount: 1290, yearlyPriceAmount: 12900 },
      ],
    });
  };
});

afterEach(() => {
  globalThis.fetch = originalFetch;
});

function request(path, method = "GET") {
  return worker.fetch(new Request(new URL(path, origin), { method }));
}

async function page(path, status = 200) {
  const response = await request(path);
  expect(response.status).toBe(status);
  const { document } = new JSDOM(await response.text()).window;
  function headTag(selector) {
    const tags = document.head.querySelectorAll(selector);
    expect(tags).toHaveLength(1);
    return tags[0];
  }
  const robots = headTag('meta[name="robots"]').content;
  return { document, headers: response.headers, headTag, robots };
}

test("robots and sitemap advertise exactly the public canonical URLs", async () => {
  const robots = await request("/robots.txt");
  const sitemap = await request("/sitemap.xml");
  for (const [response, path, type] of [
    [robots, "/robots.txt", "text/plain"],
    [sitemap, "/sitemap.xml", "application/xml"],
  ]) {
    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toContain(type);
    const head = await request(path, "HEAD");
    expect(head.headers.get("content-type")).toBe(response.headers.get("content-type"));
    expect(await head.text()).toBe("");
  }
  const rules = await robots.text();
  expect(rules).toContain(`Sitemap: ${origin}/sitemap.xml`);
  expect(rules).toContain("Disallow: /api/");
  expect(rules).not.toMatch(/^Disallow: \/$/m);
  const xml = new JSDOM(await sitemap.text(), {
    contentType: "application/xml",
  });
  const urls = [...xml.window.document.querySelectorAll("urlset > url > loc")];
  expect(urls.map((loc) => loc.textContent).sort()).toEqual(paths.map((path) => origin + path));
  expect(requests).toEqual([]);
});

test("public HTML contains unique titles, descriptions, sharing cards and JSON-LD", async () => {
  const titles = new Set();
  const descriptions = new Set();
  for (const path of paths) {
    const { document, headTag, robots } = await page(path + "?utm_source=test");
    const title = headTag("title").textContent;
    const description = headTag('meta[name="description"]').content;
    expect(robots).toMatch(/^index,/);
    expect(document.documentElement.lang).toBe("fr");
    expect(document.querySelectorAll("h1")).toHaveLength(1);
    expect(title).toContain("Fugace");
    expect(description).toBeTruthy();
    expect(headTag('link[rel="canonical"]').href).toBe(origin + path);
    expect(headTag('meta[property="og:url"]').content).toBe(origin + path);
    expect(headTag('meta[property="og:title"]').content).toBe(title);
    expect(headTag('meta[property="og:description"]').content).toBe(description);
    const image = new URL(headTag('meta[property="og:image"]').content);
    expect(image.origin).toBe(origin);
    expect(await Bun.file(import.meta.dir + "/../dist/client" + image.pathname).exists()).toBe(
      true,
    );
    expect(headTag('meta[name="twitter:image"]').content).toBe(image.href);
    const schema = JSON.parse(headTag('script[type="application/ld+json"]').textContent);
    expect(schema.url).toBe(origin + path);
    expect(schema["@type"]).toBe(path === "/" ? "WebSite" : "WebPage");
    titles.add(title);
    descriptions.add(description);
    if (path === "/") {
      expect(document.querySelector("#faq").textContent).toContain("Les tirets");
    }
  }
  expect(titles.size).toBe(paths.length);
  expect(descriptions.size).toBe(paths.length);
  expect(requests).toEqual(["billing:getCatalog"]);
});

test("prices come from the public catalog, with one canonical for both intervals", async () => {
  const monthly = await page("/pricing");
  const yearly = await page("/pricing?interval=year");
  expect(monthly.document.querySelector("main").textContent).toMatch(/12,90\s*€/);
  expect(yearly.document.querySelector("main").textContent).toMatch(/10,75\s*€/);
  const options = yearly.document.querySelectorAll('button[data-plan][aria-controls]');
  expect(options).toHaveLength(3);
  expect(yearly.document.querySelector('button[data-plan="plus"]').getAttribute("aria-pressed")).toBe("true");
  const pro = yearly.document.querySelector('button[data-plan="pro"]');
  expect(pro.textContent).toMatch(/10,75\s*€/);
  expect(yearly.document.getElementById(pro.getAttribute("aria-controls")).textContent).toMatch(/129,00\s*€\/an/);
  expect(yearly.document.querySelector('link[rel="canonical"]').href).toBe(origin + "/pricing");
  expect(requests).toEqual(["billing:getCatalog", "billing:getCatalog"]);
});

test("the homepage, terms and offline pricing page show the public limits", async () => {
  const home = await page("/");
  expect(home.headTag('meta[name="description"]').content).toContain("500 Mo");
  expect(home.document.querySelector("#faq").textContent).toContain("3 fichiers");
  expect(home.document.querySelector("#faq").textContent).toContain("10 téléchargements");
  const terms = await page("/terms");
  expect(terms.document.querySelector("main").textContent).toMatch(/3\s+fichiers.*500 Mo/);

  globalThis.fetch = async () => {
    throw new Error("offline");
  };
  const { document } = await page("/pricing");
  const [free, plus, pro] = [...document.querySelectorAll(".pricing-plan")].map((card) => card.textContent);
  expect(free).toMatch(/Gratuit.*500 Mo.*3 fichiers.*500 Mo.*3 transferts/);
  expect(plus).toMatch(/Plus.*2 Go.*15 fichiers.*15 Go.*25 transferts/);
  expect(pro).toMatch(/Pro.*5 Go.*20 fichiers.*50 Go.*50 transferts/);
  for (const card of [free, plus, pro]) expect(card).toContain("10 téléchargements par lien");
  expect(document.documentElement.innerHTML).not.toContain("offline");
});

test("previews cannot change the canonical host or become indexable", async () => {
  const { document, robots } = await page("https://preview.example.org/");
  expect(robots).toContain("noindex");
  expect(document.querySelector('link[rel="canonical"]').href).toBe(origin + "/");
});

test("transfers and authentication never expose public metadata", async () => {
  for (const path of [
    "/t",
    "/transfert?mode=recevoir",
    "/sign-up",
    "/sign-in",
    "/verify-email",
    "/forgot-password",
    "/reset-password?token=private-test",
  ]) {
    const { document, robots, headers } = await page(path);
    expect(robots).toContain("noindex");
    expect(headers.get("x-robots-tag")).toContain("noindex");
    expect(headers.get("cache-control")).toContain("no-store");
    expect(document.head.innerHTML).not.toContain("private-test");
    expect(
      document.head.querySelector(
        'link[rel="canonical"],meta[property="og:url"],script[type="application/ld+json"]',
      ),
    ).toBeNull();
  }
  expect((await request("/settings")).headers.get("location")).toBe("/sign-in?next=settings");
  expect((await request("/admin")).headers.get("location")).toBe("/sign-in?next=admin");
  const archive = await request("/api/transfers/archive", "POST");
  expect(archive.headers.get("x-robots-tag")).toContain("noindex");
  expect(requests).toEqual([]);
});

test("checkout returns do not inherit public metadata", async () => {
  const { document, robots, headers } = await page("/pricing?checkout=success");
  expect(robots).toContain("noindex");
  expect(headers.get("cache-control")).toContain("no-store");
  expect(document.querySelector('link[rel="canonical"]')).toBeNull();
});

test("404s do not inherit public metadata or load the catalog", async () => {
  for (const path of ["/missing", "/terms/missing", "/pricing/missing"]) {
    const { document, robots } = await page(path, 404);
    expect(robots).toContain("noindex");
    expect(document.querySelector('link[rel="canonical"]')).toBeNull();
  }
  expect(requests).toEqual([]);
});
