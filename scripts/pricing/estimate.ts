import { paidPlans, transferPlans } from "../../packages/backend/shared/plans";
import { MAX_TRANSFER_DOWNLOADS } from "../../packages/backend/shared/transfers";
import { fleetCost, infrastructure, monthlyRevenue, prices, usage } from "./model";

const scenarios = [
  ["Régulier", "regular", 1],
  ["Gros fichiers", "large", 1],
  ["Tous plafonds", "full", 1],
  ["Tous plafonds × 3 lectures", "full", 3],
  [`Tous plafonds × ${MAX_TRANSFER_DOWNLOADS} lectures`, "full", MAX_TRANSFER_DOWNLOADS],
] as const;

const euro = new Intl.NumberFormat("fr-FR", { style: "currency", currency: "EUR", minimumFractionDigits: 3 });
console.log("Par compte sur 30 jours, avant frais fixes et franchises. Hypothèses dans docs/rentabilite.md.");
for (const plan of ["free", ...paidPlans] as const) {
  const { name, limits } = transferPlans[plan];
  const month = plan === "free" ? 0 : monthlyRevenue(prices[plan].month, 1).net;
  const year = plan === "free" ? 0 : monthlyRevenue(prices[plan].year, 12).net;
  console.log(name, "· après TVA et frais variables, mensuel / annuel ramené au mois", euro.format(month), "/", euro.format(year));
  console.table(scenarios.map(([scenario, profile, downloads]) => {
    const activity = usage(limits, profile, downloads);
    const { r2, convex, cost } = infrastructure(activity);
    return {
      Scénario: scenario,
      "Go envoyés": activity.peakGB * 30,
      R2: euro.format(r2),
      Convex: euro.format(convex),
      Coût: euro.format(cost),
      "Marge mensuel": euro.format(month - cost),
      "Marge annuel": euro.format(year - cost),
    };
  }));
}

const free = { users: 1_000, activity: usage(transferPlans.free.limits, "regular") };
const oldFree = { maxBytes: 500_000_000, maxFiles: 5, dailyBytes: 1e9, dailyTransfers: 5 };
console.log("Coût de l’ancien gratuit à tous les plafonds, une lecture", euro.format(infrastructure(usage(oldFree, "full")).cost));

console.log("Abonnés nécessaires pour couvrir 1 000 gratuits et les frais fixes, usage régulier pour tous.");
for (const plan of paidPlans) {
  const activity = usage(transferPlans[plan].limits, "regular");
  for (const interval of ["month", "year"] as const) {
    const { net } = monthlyRevenue(prices[plan][interval], interval === "month" ? 1 : 12);
    for (let users = 1; users <= 1_000; users++) {
      const { cost } = fleetCost([free, { users, activity }], true);
      if (users * net >= cost) {
        console.log(transferPlans[plan].name, interval === "month" ? "mensuel" : "annuel", users);
        break;
      }
      if (users === 1_000) console.log(plan, interval, "seuil non atteint sur 1 000 abonnés");
    }
  }
}
