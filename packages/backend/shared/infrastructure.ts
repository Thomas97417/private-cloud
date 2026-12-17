export const usdPerEuro = 1.0704;

export interface Usage {
  dailyTransfers: number;
  peakGB: number;
  writes: number;
  reads: number;
  calls: number;
  gbHours: number;
}

// Convex Starter, région Irlande. Les franchises sont partagées au niveau de l’équipe.
export function convexCostUSD(calls: number, hours: number, dbGB: number, egressGB: number, fleet: boolean) {
  const over = (value: number, included: number) => fleet ? Math.max(0, value - included) : value;
  return over(calls / 1e6, 1) * 2.86 + over(hours, 20) * 0.429 +
    over(dbGB, 1) * 0.286 + over(egressGB, 1) * 0.1716;
}

export const r2Included = { a: 1_000_000, b: 10_000_000 };

export function operationCostUSD(writes: number, reads: number) {
  return Math.ceil(Math.max(0, writes - r2Included.a) / 1e6) * 4.5 +
    Math.ceil(Math.max(0, reads - r2Included.b) / 1e6) * 0.36;
}

// À l'unité, taux marginaux. Pour le parc, déduire les franchises une seule
// fois, puis arrondir les unités R2 au Go et au million d'opérations.
export function infrastructure(u: Usage, fleet = false) {
  const over = (value: number, included: number) => fleet ? Math.max(0, value - included) : value;
  const units = (value: number) => fleet ? Math.ceil(value) : value;
  const storage = units(over(u.peakGB, 10)) * 0.0185;
  const operations = fleet ? operationCostUSD(u.writes, u.reads) : (u.writes * 4.5 + u.reads * 0.36) / 1e6;
  const r2 = (storage + operations) / usdPerEuro;
  const convex = convexCostUSD(u.calls, u.gbHours, u.calls * 10_000 / 1e9, u.calls * 2_000 / 1e9, fleet) / usdPerEuro;
  return { r2, convex, cost: r2 + convex };
}
