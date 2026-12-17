/* eslint-disable */
/**
 * Generated `api` utility.
 *
 * THIS CODE IS AUTOMATICALLY GENERATED.
 *
 * To regenerate, run `npx convex dev`.
 * @module
 */

import type * as auth from "../auth.js";
import type * as authComponent from "../authComponent.js";
import type * as authSecurity from "../authSecurity.js";
import type * as avatarStorage from "../avatarStorage.js";
import type * as avatarUpload from "../avatarUpload.js";
import type * as billing from "../billing.js";
import type * as billing_catalog from "../billing/catalog.js";
import type * as billing_customer from "../billing/customer.js";
import type * as billing_polar from "../billing/polar.js";
import type * as billing_subscriptions from "../billing/subscriptions.js";
import type * as crons from "../crons.js";
import type * as env from "../env.js";
import type * as healthCheck from "../healthCheck.js";
import type * as http from "../http.js";
import type * as privateData from "../privateData.js";
import type * as r2 from "../r2.js";
import type * as sendEmails from "../sendEmails.js";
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
  auth: typeof auth;
  authComponent: typeof authComponent;
  authSecurity: typeof authSecurity;
  avatarStorage: typeof avatarStorage;
  avatarUpload: typeof avatarUpload;
  billing: typeof billing;
  "billing/catalog": typeof billing_catalog;
  "billing/customer": typeof billing_customer;
  "billing/polar": typeof billing_polar;
  "billing/subscriptions": typeof billing_subscriptions;
  crons: typeof crons;
  env: typeof env;
  healthCheck: typeof healthCheck;
  http: typeof http;
  privateData: typeof privateData;
  r2: typeof r2;
  sendEmails: typeof sendEmails;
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
  r2: import("@convex-dev/r2/_generated/component.js").ComponentApi<"r2">;
  rateLimiter: import("@convex-dev/rate-limiter/_generated/component.js").ComponentApi<"rateLimiter">;
};
