import { infrastructure, usdPerEuro } from "../../shared/infrastructure";
import {
  PARALLEL_UPLOAD_PARTS, SINGLE_UPLOAD_LIMIT, uploadPartCount, type TransferFile,
} from "../../shared/transfers";
import type { Doc } from "../_generated/dataModel";
import type { MutationCtx, QueryCtx } from "../_generated/server";

type Day = Omit<Doc<"transferUsage">, "_id" | "_creationTime">;

export function dayKey(now: number) {
  return new Date(now).toISOString().slice(0, 10);
}

function emptyDay(day: string): Day {
  return {
    day, peakBytes: 0, transfers: 0, freeTransfers: 0, files: 0, signatures: 0,
    writes: 0, downloads: 0, downloadFiles: 0, archives: 0,
  };
}

function readDay(ctx: QueryCtx, day: string) {
  return ctx.db.query("transferUsage").withIndex("by_day", q => q.eq("day", day)).unique();
}

export async function recordPeak(ctx: MutationCtx, bytes: number) {
  const day = dayKey(Date.now());
  const current = await readDay(ctx, day);
  if (!current) await ctx.db.insert("transferUsage", { ...emptyDay(day), peakBytes: bytes });
  else if (bytes > current.peakBytes) await ctx.db.patch(current._id, { peakBytes: bytes });
}

export async function updateDay(ctx: MutationCtx, change: (row: Day) => void) {
  const day = dayKey(Date.now());
  const current = await readDay(ctx, day);
  if (!current) {
    const next = emptyDay(day);
    change(next);
    await ctx.db.insert("transferUsage", next);
    return;
  }
  const { _id, _creationTime, ...next } = current;
  change(next);
  await ctx.db.replace(_id, next);
}

export function addUpload(day: Day, files: TransferFile[], free: boolean, bytes: number) {
  day.transfers++;
  if (free) day.freeTransfers++;
  day.peakBytes = Math.max(day.peakBytes, bytes);
  day.files += files.length;
  for (const { size } of files) {
    const parts = size > SINGLE_UPLOAD_LIMIT ? uploadPartCount(size) : 0;
    day.writes += parts ? parts + 3 : 1;
    day.signatures += parts ? Math.ceil(parts / PARALLEL_UPLOAD_PARTS) : 1;
  }
}

// Réservations et autorisations, même si le client interrompt le transfert.
export function estimate(days: Day[], daysInMonth: number) {
  let transfers = 0, peakBytes = 0, writes = 0, reads = 0, calls = 0, units = 0;
  let downloads = 0, archives = 0;
  for (const day of days) {
    transfers += day.transfers;
    peakBytes += day.peakBytes;
    writes += day.writes;
    reads += day.files * 2 + day.downloadFiles;
    const actions = day.signatures + day.downloads + day.downloadFiles;
    calls += actions + 4 * day.transfers;
    units += actions + day.files + 2 * day.transfers;
    downloads += day.downloads;
    archives += day.archives;
  }
  const { r2, convex } = infrastructure({
    dailyTransfers: transfers, peakGB: peakBytes / daysInMonth / 1e9, writes, reads, calls,
    gbHours: units * 100 * 0.5 / 3_600_000,
  }, true);
  // Provision de 1 seconde CPU par ZIP, hors abonnement fixe Workers.
  const workers = (Math.max(0, downloads / 1e6 - 10) * 0.30 +
    Math.max(0, archives / 1e3 - 30) * 0.02) / usdPerEuro;
  return { r2, convex, workers, total: r2 + convex + workers, transfers, downloads };
}

export async function monthUsage(ctx: QueryCtx, bytes: number) {
  const now = new Date(Date.now());
  const day = dayKey(now.getTime());
  const first = day.slice(0, 8) + "01";
  const rows: Day[] = await ctx.db.query("transferUsage")
    .withIndex("by_day", q => q.gte("day", first)).take(32);
  if (rows[rows.length - 1]?.day !== day) rows.push(emptyDay(day));
  const today = rows[rows.length - 1]!;
  today.peakBytes = Math.max(today.peakBytes, bytes);
  const length = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 0)).getUTCDate();
  return { today, costs: estimate(rows, length), rows, length };
}
