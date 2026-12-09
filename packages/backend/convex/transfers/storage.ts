import {
  AbortMultipartUploadCommand,
  HeadObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";
import { ConvexError } from "convex/values";

import type { Id } from "../_generated/dataModel";

let storage: { client: S3Client; bucket: string } | undefined;

export function transferStorage() {
  if (storage) return storage;

  const bucket = process.env.R2_TRANSFERS_BUCKET;
  const endpoint = process.env.R2_TRANSFERS_ENDPOINT;
  const accessKeyId = process.env.R2_TRANSFERS_ACCESS_KEY_ID;
  const secretAccessKey = process.env.R2_TRANSFERS_SECRET_ACCESS_KEY;
  if (!bucket || !endpoint || !accessKeyId || !secretAccessKey) {
    throw new ConvexError("Le stockage de transfert est indisponible.");
  }

  storage = {
    bucket,
    client: new S3Client({
      endpoint,
      region: "auto",
      forcePathStyle: true,
      credentials: { accessKeyId, secretAccessKey },
      requestChecksumCalculation: "WHEN_REQUIRED",
      maxAttempts: 2,
      requestHandler: { connectionTimeout: 5_000, requestTimeout: 20_000 },
    }),
  };
  return storage;
}

export function transferObjectKey(transferId: Id<"transfers">, fileIndex: number) {
  return `transfers/${transferId}/${fileIndex}`;
}

export function attachmentHeaders(name: string) {
  const safeName = Buffer.from(name).toString("utf8");
  const ascii = safeName.replace(/[^\x20-\x7e]|["\\]/g, "_");
  const encoded = encodeURIComponent(safeName).replace(/['()*]/g, (character) =>
    `%${character.charCodeAt(0).toString(16).toUpperCase()}`,
  );
  return {
    "Content-Type": "application/octet-stream",
    "Content-Disposition": `attachment; filename="${ascii}"; filename*=UTF-8''${encoded}`,
    "Cache-Control": "private, no-store",
  };
}

function isNotFound(error: unknown) {
  return typeof error === "object" && error !== null && "$metadata" in error &&
    (error.$metadata as { httpStatusCode?: number } | undefined)?.httpStatusCode === 404;
}

export async function storedSize(key: string) {
  const { client, bucket } = transferStorage();
  try {
    const result = await client.send(new HeadObjectCommand({ Bucket: bucket, Key: key }));
    return result.ContentLength ?? null;
  } catch (error) {
    if (isNotFound(error)) return null;
    throw error;
  }
}

export async function abortMultipart(key: string, uploadId: string) {
  const { client, bucket } = transferStorage();
  try {
    await client.send(new AbortMultipartUploadCommand({
      Bucket: bucket, Key: key, UploadId: uploadId,
    }));
  } catch (error) {
    if (!isNotFound(error)) throw error;
  }
}

export function storageError(error: unknown, message: string) {
  if (error instanceof ConvexError) return error;
  console.error("R2 transfer operation failed", error instanceof Error ? error.name : "UnknownError");
  return new ConvexError(message);
}
