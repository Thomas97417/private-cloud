import { z } from "zod";

import { accountId } from "./cloudflare";
import { fetchJson, required, SyncError } from "./request";

const writes = new Set([
  "ListBuckets", "PutBucket", "ListObjects", "ListObjectsV2", "PutObject", "CopyObject",
  "CompleteMultipartUpload", "CreateMultipartUpload", "LifecycleStorageTierTransition",
  "ListMultipartUploads", "UploadPart", "UploadPartCopy", "ListParts", "PutBucketEncryption",
  "PutBucketCors", "PutBucketLifecycleConfiguration",
]);
const reads = new Set([
  "HeadBucket", "HeadObject", "GetObject", "UsageSummary", "GetBucketEncryption",
  "GetBucketLocation", "GetBucketCors", "GetBucketLifecycleConfiguration",
]);

const groups = z.array(z.object({
  dimensions: z.object({ actionType: z.string() }),
  sum: z.object({ requests: z.number().nonnegative() }),
})).max(199);
const response = z.object({
  errors: z.array(z.unknown()).max(0).nullish(),
  data: z.object({ viewer: z.object({ accounts: z.array(z.object({ account: groups, bucket: groups })).length(1) }) }),
});

function count(rows: z.infer<typeof groups>) {
  let a = 0, b = 0;
  for (const { dimensions: { actionType }, sum } of rows) {
    if (writes.has(actionType)) a += sum.requests;
    if (reads.has(actionType)) b += sum.requests;
  }
  return { a, b };
}

export async function readOperations(start: string, now: number) {
  const token = required(process.env.CLOUDFLARE_ANALYTICS_TOKEN);
  const bucket = required(process.env.R2_TRANSFERS_BUCKET);
  const result = await fetchJson("https://api.cloudflare.com/client/v4/graphql", "Bearer " + token, {
    query: `query R2Volume($id: string!, $start: Time!, $end: Time!, $bucket: string!) {
      viewer { accounts(filter: { accountTag: $id }) {
        account: r2OperationsAdaptiveGroups(limit: 200, filter: {
          datetime_geq: $start, datetime_lt: $end, actionStatus: "success"
        }) { sum { requests } dimensions { actionType } }
        bucket: r2OperationsAdaptiveGroups(limit: 200, filter: {
          datetime_geq: $start, datetime_lt: $end, actionStatus: "success", bucketName: $bucket
        }) { sum { requests } dimensions { actionType } }
      } }
    }`,
    variables: { id: accountId(), bucket, start: start + "T00:00:00Z", end: new Date(now).toISOString() },
  });
  const parsed = response.safeParse(result);
  if (!parsed.success) throw new SyncError("analytics");
  const account = parsed.data.data.viewer.accounts[0]!;
  return { start, account: count(account.account), bucket: count(account.bucket) };
}
