import { expect, mock, test } from "bun:test";
import { JSDOM } from "jsdom";
import React, { act } from "react";
import { createRequire } from "node:module";
import ReactDOM from "react-dom";
import { createRoot } from "react-dom/client";
import { getFunctionName } from "convex/server";

const snapshot = {
  bytes: 100_000_000,
  today: { day: "2026-12-17", transfers: 2, freeTransfers: 1, peakBytes: 150_000_000 },
  settings: { paused: false, dailyTransfers: 3000, storageGB: 1000, freePercent: 80, budgetEUR: 25, emergencyPercent: 150, revision: 1 },
  state: "open",
  month: { start: "2026-12-01", end: "2027-01-01" },
  cloud: { start: "2026-12-15", end: "2027-01-15" },
  measured: { account: { a: 1_000_001, b: 200 }, bucket: { a: 12, b: 25 } },
  alertsEnabled: true, threshold: 0, forecast: 27,
  deviations: [{ service: "Convex", observed: 5, local: 2, through: "2026-12-17" }],
  budget: { r2: 2, workers: 0, convex: 5, total: 7, dedicated: false, usdPerEuro: 1.0704 },
  costs: { r2: 2, convex: 5, workers: 0, total: 7, transfers: 10, downloads: 30 },
  history: [{ day: "2026-12-17", transfers: 2, downloads: 4, peakBytes: 150_000_000, cumulative: 7 }],
};

test("the dashboard submits numeric limits and confirms a manual pause separately", async () => {
  const { window } = new JSDOM("<div id='root'></div>", { pretendToBeVisual: true });
  const calls = [];
  const previous = new Map();
  for (const key of ["window", "document", "HTMLElement", "HTMLInputElement", "Element", "Node", "NodeFilter",
    "FormData", "MutationObserver", "getComputedStyle", "requestAnimationFrame", "cancelAnimationFrame",
    "IS_REACT_ACT_ENVIRONMENT"]) {
    previous.set(key, globalThis[key]);
    globalThis[key] = key === "IS_REACT_ACT_ENVIRONMENT" ? true : window[key];
  }
  // Mirror the Web app's single React runtime for hoisted Base UI components.
  const base = createRequire(import.meta.resolve("@base-ui/react/button"));
  if (base.resolve("react") !== require.resolve("react")) {
    mock.module(base.resolve("react"), () => React);
    mock.module(base.resolve("react-dom"), () => ReactDOM);
  }
  mock.module("convex/react", () => ({
    useQuery: () => snapshot,
    useMutation: reference => async args => calls.push([getFunctionName(reference), args]),
  }));
  mock.module("@/lib/notify", () => ({ notify: { success() {}, error() {}, info() {} } }));
  const root = createRoot(document.querySelector("#root"));
  try {
    const { AdminDashboard } = await import("@/components/admin/dashboard");
    await act(async () => root.render(React.createElement(AdminDashboard)));
    expect(document.body.textContent).toContain("100 Mo");
    expect(document.body.textContent).toContain("au-dessus du budget");
    expect(document.body.textContent).toContain("Écart Convex");
    expect(document.body.textContent).toContain("dont Fugace · 12");
    expect(document.querySelector('[aria-label="Franchise R2 classe A"]').getAttribute("aria-valuenow")).toBe("1000000");
    const providers = document.querySelector('[aria-labelledby="sync-title"]');
    expect(providers.textContent).toContain("En attente de collecte");
    expect(providers.textContent).not.toContain("0,00");
    snapshot.report = { startedAt: Date.now() - 90_000, finishedAt: Date.now(), results: {
      inventory: { at: Date.now(), value: { bytes: 42, objects: 1 } },
      polar: { at: Date.now(), value: { revenue: 10, net: 8, currency: "EUR", orders: 2, sandbox: true, filtered: true } },
      cloudflare: { error: "denied" }, worker: { error: "missing" }, convex: { error: "partial" },
    } };
    await act(async () => root.render(React.createElement(AdminDashboard)));
    expect(providers.textContent).toContain("42 o");
    expect(providers.textContent).toContain("Accès refusé");
    expect(providers.textContent).toContain("Relevé incomplet");
    expect(providers.textContent).toContain("sandbox");
    expect(providers.textContent).not.toContain("1,00");
    snapshot.report.results.cloudflare = { at: Date.now(), value: {
      apiVersion: "v1", total: 0, r2: 0, workers: null, through: "2026-12-16",
    } };
    await act(async () => root.render(React.createElement(AdminDashboard)));
    expect(providers.textContent).toContain("API v1 · Données jusqu’au 16/12/2026");
    expect(providers.textContent).toContain("Coût variable du compte0,00");
    expect(providers.textContent).toContain("Dont R20,00");
    expect(providers.textContent).toContain("Dont Workers—");
    expect(providers.textContent).not.toContain("Accès refusé");
    const results = snapshot.report.results;
    const today = new Date().toISOString().slice(0, 10);
    results.worker = { at: Date.now(), value: {
      name: "private-cloud", requests: 219, errors: 0, daily: { day: today, requests: 949 },
    } };
    results.workersPlan = { at: Date.now(), value: "free" };
    const refresh = async () => act(async () => root.render(React.createElement(AdminDashboard)));
    await refresh();
    expect(providers.textContent).toContain("Forfait gratuit · 0 $");
    expect(providers.textContent).toContain("requêtes sur 24 h219");
    expect(providers.textContent).toContain("0,949");
    expect(providers.textContent).not.toContain("aucune ligne");
    expect(providers.querySelector('[role="meter"]').getAttribute("aria-valuenow")).toBe("949");
    expect(providers.querySelector('[role="meter"]').getAttribute("aria-valuemax")).toBe("100000");
    results.worker.value.daily.requests = 100_010;
    await refresh();
    expect(providers.textContent).toContain("Quota atteint");
    expect(providers.querySelector('[role="meter"]').getAttribute("aria-valuenow")).toBe("100000");
    results.worker.value.daily.day = "2001-01-01";
    await refresh();
    expect(providers.querySelector('[role="meter"]')).toBeNull();
    expect(providers.textContent).toContain("En attente du relevé du jour");
    results.worker.value.daily.day = today;
    results.cloudflare.value.workers = 3.25;
    await refresh();
    expect(providers.textContent).toContain("Dont Workers3,25");
    expect(providers.textContent).not.toContain("Forfait gratuit");
    results.cloudflare.value.workers = null;
    results.workersPlan.value = "subscribed";
    await refresh();
    expect(providers.querySelector('[role="meter"]')).toBeNull();
    expect(providers.textContent).not.toContain("Forfait gratuit");
    await act(async () => providers.querySelector("button").click());
    expect(calls.pop()).toEqual(["admin:syncNow", {}]);
    expect(document.querySelector("tbody").textContent).toContain("7,00");
    document.querySelector("#budgetEUR").value = "35";
    await act(async () => document.querySelector("form").requestSubmit());
    const { paused, ...limits } = snapshot.settings;
    expect(calls).toEqual([["admin:setLimits", { ...limits, budgetEUR: 35 }]]);
    await act(async () => document.querySelector("main button").click());
    expect(calls.length).toBe(1);
    const dialog = document.querySelector('[role="alertdialog"]');
    expect(dialog.textContent).toContain("téléchargements restent disponibles");
    await act(async () => dialog.querySelector('[data-slot="alert-dialog-action"]').click());
    expect(calls[1]).toEqual(["admin:setPaused", { paused: !paused }]);
  } finally {
    await act(async () => root.unmount());
    window.close();
    for (const [key, value] of previous) globalThis[key] = value;
  }
});
