import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

import { reports } from "./finance/records";
import { limitFields } from "./guard/policy";
import { transferFileValidator } from "./transfers/rules";

export default defineSchema({
  financeReports: defineTable({
    month: v.string(),
    startedAt: v.number(),
    finishedAt: v.optional(v.number()),
    results: v.optional(reports),
  }).index("by_month", ["month"]),
  budgetAlerts: defineTable({
    cycleStart: v.string(),
    threshold: v.number(),
    queuedAt: v.number(),
  }).index("by_cycle", ["cycleStart"]),
  transferControls: defineTable({
    ...limitFields,
    paused: v.boolean(),
    revision: v.number(),
  }),
  transferCapacity: defineTable({ bytes: v.number(), ready: v.boolean() }),
  transferUsage: defineTable({
    day: v.string(),
    peakBytes: v.number(),
    transfers: v.number(),
    freeTransfers: v.number(),
    files: v.number(),
    writes: v.number(),
    signatures: v.number(),
    downloads: v.number(),
    downloadFiles: v.number(),
    archives: v.number(),
  }).index("by_day", ["day"]),
  passwordRecovery: defineTable({
    userId: v.string(),
    verificationId: v.string(),
  }).index("by_user", ["userId"]),
  transfers: defineTable({
    reservedBytes: v.optional(v.number()),
    ownerId: v.string(),
    shareHash: v.string(),
    codeHash: v.optional(v.string()),
    files: v.array(v.object({
      ...transferFileValidator.fields,
      multipartId: v.optional(v.string()),
    })),
    state: v.union(v.literal("draft"), v.literal("ready"), v.literal("revoked")),
    expiresAt: v.number(),
    purgeAt: v.number(),
    lastPutExpiresAt: v.optional(v.number()),
    downloadCount: v.optional(v.number()),
    archives: v.optional(v.array(v.object({ id: v.string(), until: v.number() }))),
  })
    .index("by_reserved_bytes", ["reservedBytes"])
    .index("by_share_hash", ["shareHash"])
    .index("by_code_hash", ["codeHash"])
    .index("by_owner_state_expiry", ["ownerId", "state", "expiresAt"])
    .index("by_purge_at", ["purgeAt"]),
  transferReservations: defineTable({
    ownerId: v.string(),
    bytes: v.number(),
    counted: v.optional(v.boolean()),
  }).index("by_owner", ["ownerId"]).index("by_counted", ["counted"]),
});
