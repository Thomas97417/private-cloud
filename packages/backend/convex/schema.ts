import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

import { transferFileValidator } from "./transfers/rules";

export default defineSchema({
  passwordRecovery: defineTable({
    userId: v.string(),
    verificationId: v.string(),
  }).index("by_user", ["userId"]),
  transfers: defineTable({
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
    archives: v.optional(v.array(v.object({ id: v.string(), until: v.number() }))),
  })
    .index("by_share_hash", ["shareHash"])
    .index("by_code_hash", ["codeHash"])
    .index("by_owner_state_expiry", ["ownerId", "state", "expiresAt"])
    .index("by_purge_at", ["purgeAt"]),
  transferReservations: defineTable({
    ownerId: v.string(),
    bytes: v.number(),
  }).index("by_owner", ["ownerId"]),
});
