import { MINUTE, RateLimiter } from "@convex-dev/rate-limiter";
import { ConvexError, v } from "convex/values";
import { canPreviewTransferImage } from "../shared/transfer-preview";
import { remainingDownloads } from "../shared/transfers";
import { components } from "./_generated/api";
import { internalMutation, mutation, type MutationCtx } from "./_generated/server";
import { authComponent } from "./authComponent";

const limits = new RateLimiter(components.rateLimiter, {
  invalidCode: { kind: "token bucket", rate: 10, period: MINUTE, capacity: 10 },
  open: { kind: "token bucket", rate: 60, period: MINUTE, capacity: 60 },
  file: { kind: "token bucket", rate: 60, period: MINUTE, capacity: 60 },
  archive: { kind: "token bucket", rate: 4, period: MINUTE, capacity: 2 },
});

export async function clearReadLimits(ctx: MutationCtx, key: string) {
  for (const name of ["open", "file", "archive"] as const) {
    await limits.reset(ctx, name, { key });
  }
}

const lookup = v.union(
  v.object({ codeHash: v.string() }),
  v.object({ shareHash: v.string() }),
  v.object({ transferId: v.string() }),
);

function limitError(fileIndex: number | undefined) {
  // The browser opens the manifest directly. File errors are handled by the Worker.
  return new ConvexError(fileIndex === undefined
    ? "Trop de demandes. Réessayez dans quelques instants."
    : "TRANSFER_READ_LIMIT");
}

async function find(ctx: MutationCtx, selector: typeof lookup.type) {
  if ("codeHash" in selector) {
    return ctx.db.query("transfers")
      .withIndex("by_code_hash", (q) => q.eq("codeHash", selector.codeHash)).unique();
  }
  if ("shareHash" in selector) {
    return ctx.db.query("transfers")
      .withIndex("by_share_hash", (q) => q.eq("shareHash", selector.shareHash)).unique();
  }
  const id = ctx.db.normalizeId("transfers", selector.transferId);
  return id ? ctx.db.get(id) : null;
}

export const authorize = internalMutation({
  args: {
    selector: lookup, fileIndex: v.optional(v.number()), archiveId: v.optional(v.string()),
    preview: v.optional(v.boolean()),
  },
  handler: async (ctx, { selector, fileIndex, archiveId, preview }) => {
    const bucket = "codeHash" in selector ? { key: selector.codeHash.slice(0, 2) } : null;
    if (bucket && !(await limits.check(ctx, "invalidCode", bucket)).ok) {
      throw limitError(fileIndex);
    }
    const transfer = await find(ctx, selector);
    if (!transfer || transfer.state !== "ready" || transfer.expiresAt <= Date.now()) {
      if (bucket) await limits.limit(ctx, "invalidCode", bucket);
      return null;
    }
    if (fileIndex !== undefined && (!Number.isInteger(fileIndex) || !transfer.files[fileIndex])) {
      return null;
    }

    if (preview) {
      if (archiveId || fileIndex === undefined || !canPreviewTransferImage(transfer.files[fileIndex])) return null;
      const owner = await authComponent.safeGetAuthUser(ctx);
      if (!owner || owner._id !== transfer.ownerId) return null;
    }

    const key = transfer._id;
    const kind = fileIndex === undefined ? "open" : archiveId ? "archive" : "file";
    if ((!archiveId || fileIndex === 0) && !(await limits.limit(ctx, kind, { key })).ok) {
      throw limitError(fileIndex);
    }
    if (archiveId) {
      const active = (transfer.archives ?? []).filter((entry) => entry.until > Date.now());
      const others = active.filter((entry) => entry.id !== archiveId);
      if (others.length >= 2) throw limitError(fileIndex);
      // Refresh per file. A disconnected Worker cannot hold a slot indefinitely.
      await ctx.db.patch(key, { archives: [...others, { id: archiveId, until: Date.now() + 10 * MINUTE }] });
    }
    return {
      transferId: key,
      remainingDownloads: remainingDownloads(transfer.downloadCount),
      files: transfer.files.map(({ name, size }) => ({ name, size })),
      expiresAt: transfer.expiresAt,
    };
  },
});

// An archive ID is a random, Worker-only capability, never included in the public manifest.
export const releaseArchive = mutation({
  args: { transferId: v.id("transfers"), archiveId: v.string() },
  handler: async (ctx, { transferId, archiveId }) => {
    const active = (await ctx.db.get(transferId))?.archives;
    if (active?.some(({ id }) => id === archiveId)) {
      await ctx.db.patch(transferId, { archives: active.filter(({ id }) => id !== archiveId) });
    }
  },
});
