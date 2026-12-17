import { v, type Infer, type Validator } from "convex/values";

function reading<T extends Validator<any, "required", any>>(value: T) {
  return v.object({
    at: v.optional(v.number()),
    error: v.optional(v.string()),
    value: v.optional(value),
  });
}

export const cycleFields = v.object({ start: v.string(), end: v.string() });
const operations = v.object({ a: v.number(), b: v.number() });

export const reports = v.object({
  cloudCycle: v.optional(cycleFields),
  operations: v.optional(reading(v.object({ start: v.string(), account: operations, bucket: operations }))),
  inventory: reading(v.object({ bytes: v.number(), objects: v.number() })),
  cloudflare: reading(v.object({
    cycle: v.optional(cycleFields),
    confirmed: v.optional(v.boolean()),
    apiVersion: v.optional(v.union(v.literal("v1"), v.literal("v2"))),
    r2: v.union(v.number(), v.null()), workers: v.union(v.number(), v.null()),
    total: v.number(), through: v.string(),
  })),
  worker: reading(v.object({
    requests: v.number(), errors: v.number(), name: v.string(),
    daily: v.optional(v.object({ day: v.string(), requests: v.number() })),
  })),
  workersPlan: v.optional(reading(v.union(v.literal("free"), v.literal("subscribed"), v.literal("unknown")))),
  convex: reading(v.object({
    calls: v.number(), dbGB: v.number(), egressGB: v.number(), gbHours: v.number(),
    estimatedUSD: v.number(),
  })),
  polar: reading(v.object({
    revenue: v.number(), net: v.number(), orders: v.number(), sandbox: v.boolean(),
    filtered: v.boolean(), currency: v.string(),
  })),
});

export type Reports = Infer<typeof reports>;
export type Reading<K extends Exclude<keyof Reports, "cloudCycle">> = NonNullable<NonNullable<Reports[K]>["value"]>;
export const syncTimeout = 150_000;
