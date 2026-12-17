/* eslint-disable */
/**
 * Generated `api` utility.
 *
 * THIS CODE IS AUTOMATICALLY GENERATED.
 *
 * To regenerate, run `npx convex dev`.
 * @module
 */

import type * as admin from "../admin.js";
import type * as auth from "../auth.js";
import type * as authComponent from "../authComponent.js";
import type * as authSecurity from "../authSecurity.js";
import type * as billing from "../billing.js";
import type * as billing_catalog from "../billing/catalog.js";
import type * as billing_customer from "../billing/customer.js";
import type * as billing_polar from "../billing/polar.js";
import type * as billing_subscriptions from "../billing/subscriptions.js";
import type * as crons from "../crons.js";
import type * as env from "../env.js";
import type * as finance_alerts from "../finance/alerts.js";
import type * as finance_budget from "../finance/budget.js";
import type * as finance_cloudflare from "../finance/cloudflare.js";
import type * as finance_convexUsage from "../finance/convexUsage.js";
import type * as finance_cycle from "../finance/cycle.js";
import type * as finance_insights from "../finance/insights.js";
import type * as finance_inventory from "../finance/inventory.js";
import type * as finance_operations from "../finance/operations.js";
import type * as finance_polarMetrics from "../finance/polarMetrics.js";
import type * as finance_records from "../finance/records.js";
import type * as finance_request from "../finance/request.js";
import type * as finance_snapshot from "../finance/snapshot.js";
import type * as finance_store from "../finance/store.js";
import type * as finance_sync from "../finance/sync.js";
import type * as finance_workers from "../finance/workers.js";
import type * as guard_admission from "../guard/admission.js";
import type * as guard_bootstrap from "../guard/bootstrap.js";
import type * as guard_policy from "../guard/policy.js";
import type * as guard_usage from "../guard/usage.js";
import type * as healthCheck from "../healthCheck.js";
import type * as http from "../http.js";
import type * as privateData from "../privateData.js";
import type * as sendEmails from "../sendEmails.js";
import type * as sentry from "../sentry.js";
import type * as transferCleanup from "../transferCleanup.js";
import type * as transferCleanupDb from "../transferCleanupDb.js";
import type * as transferDownloads from "../transferDownloads.js";
import type * as transferReads from "../transferReads.js";
import type * as transferState from "../transferState.js";
import type * as transferUploads from "../transferUploads.js";
import type * as transfers from "../transfers.js";
import type * as transfers_rules from "../transfers/rules.js";
import type * as transfers_shareCodes from "../transfers/shareCodes.js";
import type * as transfers_storage from "../transfers/storage.js";
import type * as transfers_uploadStorage from "../transfers/uploadStorage.js";

import type {
  ApiFromModules,
  FilterApi,
  FunctionReference,
} from "convex/server";

declare const fullApi: ApiFromModules<{
  admin: typeof admin;
  auth: typeof auth;
  authComponent: typeof authComponent;
  authSecurity: typeof authSecurity;
  billing: typeof billing;
  "billing/catalog": typeof billing_catalog;
  "billing/customer": typeof billing_customer;
  "billing/polar": typeof billing_polar;
  "billing/subscriptions": typeof billing_subscriptions;
  crons: typeof crons;
  env: typeof env;
  "finance/alerts": typeof finance_alerts;
  "finance/budget": typeof finance_budget;
  "finance/cloudflare": typeof finance_cloudflare;
  "finance/convexUsage": typeof finance_convexUsage;
  "finance/cycle": typeof finance_cycle;
  "finance/insights": typeof finance_insights;
  "finance/inventory": typeof finance_inventory;
  "finance/operations": typeof finance_operations;
  "finance/polarMetrics": typeof finance_polarMetrics;
  "finance/records": typeof finance_records;
  "finance/request": typeof finance_request;
  "finance/snapshot": typeof finance_snapshot;
  "finance/store": typeof finance_store;
  "finance/sync": typeof finance_sync;
  "finance/workers": typeof finance_workers;
  "guard/admission": typeof guard_admission;
  "guard/bootstrap": typeof guard_bootstrap;
  "guard/policy": typeof guard_policy;
  "guard/usage": typeof guard_usage;
  healthCheck: typeof healthCheck;
  http: typeof http;
  privateData: typeof privateData;
  sendEmails: typeof sendEmails;
  sentry: typeof sentry;
  transferCleanup: typeof transferCleanup;
  transferCleanupDb: typeof transferCleanupDb;
  transferDownloads: typeof transferDownloads;
  transferReads: typeof transferReads;
  transferState: typeof transferState;
  transferUploads: typeof transferUploads;
  transfers: typeof transfers;
  "transfers/rules": typeof transfers_rules;
  "transfers/shareCodes": typeof transfers_shareCodes;
  "transfers/storage": typeof transfers_storage;
  "transfers/uploadStorage": typeof transfers_uploadStorage;
}>;

/**
 * A utility for referencing Convex functions in your app's public API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = api.myModule.myFunction;
 * ```
 */
export declare const api: FilterApi<
  typeof fullApi,
  FunctionReference<any, "public">
>;

/**
 * A utility for referencing Convex functions in your app's internal API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = internal.myModule.myFunction;
 * ```
 */
export declare const internal: FilterApi<
  typeof fullApi,
  FunctionReference<any, "internal">
>;

export declare const components: {
  betterAuth: import("@convex-dev/better-auth/_generated/component.js").ComponentApi<"betterAuth">;
  polar: import("@convex-dev/polar/_generated/component.js").ComponentApi<"polar">;
  resend: import("@convex-dev/resend/_generated/component.js").ComponentApi<"resend">;
  rateLimiter: import("@convex-dev/rate-limiter/_generated/component.js").ComponentApi<"rateLimiter">;
  convexSentry: import("convex-sentry/_generated/component.js").ComponentApi<"convexSentry">;
};
