"use node";

import { DeleteObjectCommand } from "@aws-sdk/client-s3";
import { v } from "convex/values";

import { internal } from "./_generated/api";
import type { Doc } from "./_generated/dataModel";
import { internalAction, type ActionCtx } from "./_generated/server";
import { monitored, reportFailure } from "./sentry";
import { abortMultipart, transferObjectKey, transferStorage } from "./transfers/storage";

async function purge(ctx: ActionCtx, transfer: Doc<"transfers">) {
  let succeeded = false;
  try {
    const { client, bucket } = transferStorage();
    const results = await Promise.allSettled(transfer.files.map(async (file, index) => {
      const key = transferObjectKey(transfer._id, index);
      if (file.multipartId) await abortMultipart(key, file.multipartId);
      await client.send(new DeleteObjectCommand({ Bucket: bucket, Key: key }));
    }));
    const failure = results.find((result) => result.status === "rejected");
    succeeded = !failure;
    if (failure) await reportFailure(ctx, "transferCleanup:deleteObjects", failure.reason);
  } finally {
    await ctx.runMutation(internal.transferCleanupDb.recordPurge, {
      transferId: transfer._id,
      purgeAt: transfer.purgeAt,
      succeeded,
    });
  }
  if (!succeeded) console.warn("R2 transfer purge will be retried");
}

export const purgeOne = internalAction({
  args: { transferId: v.id("transfers") },
  handler: (ctx, { transferId }) => monitored(ctx, "transferCleanup:purgeOne", async () => {
    const transfer = await ctx.runQuery(internal.transferCleanupDb.dueTransfer, {
      transferId, now: Date.now(),
    });
    if (transfer) await purge(ctx, transfer);
  }),
});

export const purgeExpired = internalAction({
  args: {},
  handler: (ctx) => monitored(ctx, "transferCleanup:purgeExpired", async () => {
    await ctx.runMutation(internal.guard.bootstrap.initialize, {});
    const due = await ctx.runQuery(internal.transferCleanupDb.due, { now: Date.now() });
    // Wait for each group so a backlog cannot fan out to hundreds of R2 requests.
    let progressed = false;
    for (let index = 0; index < due.length; index += 4) {
      const batch = await Promise.allSettled(due.slice(index, index + 4).map((transfer) => purge(ctx, transfer)));
      const failure = batch.find((result) => result.status === "rejected");
      if (failure) await reportFailure(ctx, "transferCleanup:purgeExpired", failure.reason);
      progressed ||= batch.some(result => result.status === "fulfilled");
    }
    if (progressed && due.length === 32) await ctx.scheduler.runAfter(0, internal.transferCleanup.purgeExpired, {});
  }),
});
