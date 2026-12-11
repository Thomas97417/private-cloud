import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { test } from "node:test";

import {
  validateEvent,
  WebhookVerificationError,
} from "@polar-sh/sdk/webhooks";

const productId = "1e450756-9ee9-451e-bac6-5a7d5840537a";
const timestamp = new Date().toISOString();
const body = JSON.stringify({
  type: "product.created",
  timestamp,
  api_version: "2026-10",
  data: {
    id: productId,
    name: "Fugace Plus",
    created_at: timestamp,
    modified_at: null,
    description: null,
    visibility: "public",
    trial_interval: null,
    trial_interval_count: null,
    recurring_interval: "month",
    recurring_interval_count: 1,
    is_recurring: true,
    is_archived: false,
    organization_id: "8e14935c-a81a-44af-9f2d-c897a81d4111",
    metadata: {},
    prices: [],
    benefits: [],
    medias: [],
    attached_custom_fields: [],
  },
});

const standardKey = Buffer.alloc(32, 0xfd);
const secret = `whsec_${standardKey.toString("base64")}`;

function signedHeaders(
  key: string | Buffer,
  seconds = Math.floor(Date.now() / 1000),
) {
  const id = "fugace-test-webhook";
  const signature = createHmac("sha256", key)
    .update(`${id}.${seconds}.${body}`)
    .digest("base64");
  return {
    "webhook-id": id,
    "webhook-timestamp": String(seconds),
    "webhook-signature": `v1,${signature}`,
  };
}

test("validates a Standard Webhooks signature and parses the Polar event", () => {
  const event = validateEvent(body, signedHeaders(standardKey), secret);
  assert.equal(event.type, "product.created");
  assert.equal(event.data.id, productId);
});

test("still validates Polar's legacy signatures", () => {
  const legacySecret = "whsec_legacy-test-secret";
  assert.equal(
    validateEvent(body, signedHeaders(secret), secret).type,
    "product.created",
  );
  assert.equal(
    validateEvent(body, signedHeaders(legacySecret), legacySecret).type,
    "product.created",
  );
});

test("rejects a modified webhook body", () => {
  assert.throws(
    () =>
      validateEvent(
        body.replace("Fugace Plus", "Fugace Pro"),
        signedHeaders(standardKey),
        secret,
      ),
    WebhookVerificationError,
  );
});

test("rejects an expired webhook signature", () => {
  const oldTimestamp = Math.floor(Date.now() / 1000) - 600;
  assert.throws(
    () => validateEvent(body, signedHeaders(standardKey, oldTimestamp), secret),
    WebhookVerificationError,
  );
});
