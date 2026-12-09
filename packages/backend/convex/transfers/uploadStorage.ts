import {
  CompleteMultipartUploadCommand,
  CreateMultipartUploadCommand,
  ListPartsCommand,
  PutObjectCommand,
  UploadPartCommand,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { ConvexError } from "convex/values";

import {
  uploadPartCount,
  uploadPartSize,
  type SignedUpload,
  type TransferFile,
} from "../../shared/transfers";
import { MAX_UPLOAD_URL_SECONDS, secondsUntil } from "./rules";
import { attachmentHeaders, storedSize, transferStorage } from "./storage";

function signingWindow(writeUntil: number, headerNames: string[]) {
  const signingDate = new Date();
  const expiresIn = secondsUntil(writeUntil, MAX_UPLOAD_URL_SECONDS, signingDate.getTime());
  if (expiresIn < 1) throw new ConvexError("Le délai d’envoi est écoulé.");
  return {
    signingDate,
    expiresIn,
    signableHeaders: new Set(["content-length", ...headerNames.map((name) => name.toLowerCase())]),
  };
}

export async function signSingleUpload(
  key: string, file: TransferFile, writeUntil: number,
): Promise<SignedUpload> {
  const { client, bucket } = transferStorage();
  const metadata = attachmentHeaders(file.name);
  const headers = { ...metadata, "If-None-Match": "*" };
  const url = await getSignedUrl(client, new PutObjectCommand({
    Bucket: bucket,
    Key: key,
    ContentLength: file.size,
    ContentType: metadata["Content-Type"],
    ContentDisposition: metadata["Content-Disposition"],
    CacheControl: metadata["Cache-Control"],
    IfNoneMatch: "*",
  }), signingWindow(writeUntil, Object.keys(headers)));
  return { url, headers };
}

export async function startMultipart(key: string, name: string) {
  const { client, bucket } = transferStorage();
  const headers = attachmentHeaders(name);
  const { UploadId } = await client.send(new CreateMultipartUploadCommand({
    Bucket: bucket,
    Key: key,
    ContentType: headers["Content-Type"],
    ContentDisposition: headers["Content-Disposition"],
    CacheControl: headers["Cache-Control"],
  }));
  if (!UploadId) throw new Error("Missing multipart upload ID");
  return UploadId;
}

export async function signMultipartPart(
  key: string, uploadId: string, number: number, size: number, writeUntil: number,
) {
  const { client, bucket } = transferStorage();
  const headers = { "Content-Type": "application/octet-stream" };
  const url = await getSignedUrl(client, new UploadPartCommand({
    Bucket: bucket,
    Key: key,
    UploadId: uploadId,
    PartNumber: number,
    ContentLength: size,
  }), signingWindow(writeUntil, Object.keys(headers)));
  return { number, url, headers };
}

export async function finishStoredFile(
  key: string, file: TransferFile & { multipartId?: string },
) {
  let size = await storedSize(key);
  if (size === null && file.multipartId) {
    try {
      await completeMultipart(key, file.multipartId, file.size);
    } catch (error) {
      // Another finalization or a timed-out request may have already committed the object.
      size = await storedSize(key);
      if (size === null) throw error;
    }
    size ??= await storedSize(key);
  }
  if (size === null) throw new ConvexError("Certains fichiers sont encore en attente d’envoi.");
  if (size !== file.size) throw new ConvexError("La taille d’un fichier reçu diffère de la taille annoncée.");
}

async function completeMultipart(key: string, uploadId: string, size: number) {
  const { client, bucket } = transferStorage();
  const { Parts = [], IsTruncated } = await client.send(new ListPartsCommand({
    Bucket: bucket, Key: key, UploadId: uploadId,
  }));
  const parts = Parts.sort((left, right) => (left.PartNumber ?? 0) - (right.PartNumber ?? 0));
  if (IsTruncated || parts.length !== uploadPartCount(size)) {
    throw new ConvexError("Certains morceaux du fichier sont encore en attente d’envoi.");
  }
  const confirmedParts = parts.map(({ PartNumber, Size, ETag }, index) => {
    const partNumber = index + 1;
    if (PartNumber !== partNumber || Size !== uploadPartSize(size, partNumber) || !ETag) {
      throw new ConvexError("Un morceau du fichier est incomplet.");
    }
    return { PartNumber, ETag };
  });
  await client.send(new CompleteMultipartUploadCommand({
    Bucket: bucket,
    Key: key,
    UploadId: uploadId,
    IfNoneMatch: "*",
    MultipartUpload: { Parts: confirmedParts },
  }));
}
