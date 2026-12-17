"use node";

import { ListObjectsV2Command } from "@aws-sdk/client-s3";

import { transferStorage } from "../transfers/storage";
import { required, SyncError } from "./request";

export async function inventory({ client, bucket } = transferStorage()) {
  const signal = AbortSignal.timeout(45_000);
  let cursor: string | undefined;
  let bytes = 0, objects = 0;
  // Les objets finalisés sous transfers/ seulement. Ne conserver ni clés ni noms.
  for (let page = 0; page < 50; page++) {
    const result = await client.send(new ListObjectsV2Command({
      Bucket: bucket, Prefix: "transfers/", MaxKeys: 1000, ContinuationToken: cursor,
    }), { abortSignal: signal });
    const files = result.Contents ?? [];
    if (result.KeyCount !== files.length) throw new SyncError("partial");
    for (const file of files) {
      if (file.Size === undefined || !Number.isSafeInteger(file.Size) || file.Size < 0) {
        throw new SyncError("format");
      }
      bytes += file.Size;
      objects++;
    }
    if (result.IsTruncated === false) return { bytes, objects };
    if (!result.NextContinuationToken || result.NextContinuationToken === cursor) {
      throw new SyncError("partial");
    }
    cursor = result.NextContinuationToken;
  }
  throw new SyncError("partial");
}

export async function readInventory() {
  required(process.env.R2_TRANSFERS_BUCKET);
  return inventory();
}
