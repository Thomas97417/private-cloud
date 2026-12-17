import type { TransferLimits } from "../../packages/backend/shared/plans";
import {
  PARALLEL_UPLOAD_PARTS,
  SINGLE_UPLOAD_LIMIT,
  uploadPartCount,
} from "../../packages/backend/shared/transfers";

// Hypothèses et sources dans docs/rentabilite.md. Les prix Polar restent externes.
export const prices = {
  plus: { month: 5.9, year: 59 },
  pro: { month: 12.9, year: 129 },
};
export const usdPerEuro = 1.0704;

export function monthlyRevenue(priceTtc: number, months: 1 | 12) {
  const exTax = priceTtc / 1.2 / months;
  const payment = (priceTtc * 0.065 + 0.50 / usdPerEuro) / months;
  const payout = (exTax - payment) * 0.005;
  return { exTax, fees: payment + payout, net: exTax - payment - payout };
}

export type Profile = "regular" | "large" | "full";

// Une journée répétée 30 fois. Les fichiers d'un même transfert se partagent
// son volume à parts égales, y compris pour le dernier transfert incomplet.
export function usage(limits: TransferLimits, profile: Profile, downloads = 1, actionMs = 100) {
  const { maxFiles, maxBytes, dailyBytes, dailyTransfers } = limits;
  const perTransfer = profile === "regular" ? Math.min(maxBytes, 500_000_000) : maxBytes;
  const volume = Math.min(dailyBytes * (profile === "regular" ? 0.1 : 1), perTransfer * dailyTransfers);
  const count = profile === "full" ? dailyTransfers : Math.ceil(volume / perTransfer);
  const files = profile === "full" ? maxFiles : 1;
  let writes = 0;
  let signatures = 0;
  for (let i = 0; i < count; i++) {
    const bytes = profile === "full" ? volume / count : Math.min(perTransfer, volume - i * perTransfer);
    const size = bytes / files;
    const parts = size > SINGLE_UPLOAD_LIMIT ? uploadPartCount(size) : 0;
    // R2 facture CreateMultipartUpload, ListParts et CompleteMultipartUpload.
    writes += files * (parts ? parts + 3 : 1);
    signatures += files * (parts ? Math.ceil(parts / PARALLEL_UPLOAD_PARTS) : 1);
  }
  const reads = count * files * (2 + downloads);
  const recipients = count * downloads * (1 + files); // open puis download par fichier
  const calls = signatures + recipients + 4 * count; // create, finish, share, liste active
  // Temps Node de finish proportionnel au nombre de fichiers, purge mutualisée.
  const actionUnits = signatures + recipients + count * (files + 2);
  return {
    dailyTransfers: count,
    peakGB: volume / 1e9,
    writes: writes * 30,
    reads: reads * 30,
    calls: calls * 30,
    gbHours: (actionUnits * 30 * actionMs * 0.5) / 3_600_000,
  };
}

export type Usage = ReturnType<typeof usage>;

// À l'unité, taux marginaux. Pour le parc, déduire les franchises une seule
// fois, puis arrondir les unités R2 au Go et au million d'opérations.
export function infrastructure(u: Usage, fleet = false) {
  const over = (value: number, included: number) => fleet ? Math.max(0, value - included) : value;
  const units = (value: number) => fleet ? Math.ceil(value) : value;
  const storage = units(over(u.peakGB, 10)) * 0.0185;
  const operations = units(over(u.writes / 1e6, 1)) * 4.5 + units(over(u.reads / 1e6, 10)) * 0.36;
  const functions = over(u.calls / 1e6, 1) * 2.86 + over(u.gbHours, 20) * 0.429;
  const io = over(u.calls * 10_000 / 1e9, 1) * 0.286 + over(u.calls * 2_000 / 1e9, 1) * 0.1716;
  const r2 = (storage + operations) / usdPerEuro;
  const convex = (functions + io) / usdPerEuro;
  return { r2, convex, cost: r2 + convex };
}

export function fleetCost(groups: { users: number; activity: Usage }[], hasPayout: boolean) {
  const crons = 30 * 24 * 12; // vérification toutes les cinq minutes, même sans transfert
  const total: Usage = {
    dailyTransfers: 0, peakGB: 0, writes: 0, reads: 0,
    calls: crons + 30 * 24,
    gbHours: crons * 0.1 * 0.5 / 3600,
  };
  for (const { users, activity } of groups) {
    for (const key of Object.keys(total) as (keyof Usage)[]) {
      total[key] += users * activity[key];
    }
  }
  const fixed = (5 + (hasPayout ? 2.25 : 0)) / usdPerEuro;
  const { r2, convex } = infrastructure(total, true);
  return { r2, convex, fixed, cost: r2 + convex + fixed, dailyTransfers: total.dailyTransfers };
}
