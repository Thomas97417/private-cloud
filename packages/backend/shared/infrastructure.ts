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

// À l'unité, taux marginaux. Pour le parc, déduire les franchises une seule
// fois, puis arrondir les unités R2 au Go et au million d'opérations.
export function infrastructure(u: Usage, fleet = false) {
  const over = (value: number, included: number) => fleet ? Math.max(0, value - included) : value;
  const units = (value: number) => fleet ? Math.ceil(value) : value;
  const storage = units(over(u.peakGB, 10)) * 0.0185;
  const operations = units(over(u.writes / 1e6, 1)) * 4.5 + units(over(u.reads / 1e6, 10)) * 0.36;
  const r2 = (storage + operations) / usdPerEuro;
  const convex = convexCostUSD(u.calls, u.gbHours, u.calls * 10_000 / 1e9, u.calls * 2_000 / 1e9, fleet) / usdPerEuro;
  return { r2, convex, cost: r2 + convex };
}
