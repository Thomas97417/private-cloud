export interface TransferLimits {
  maxBytes: number;
  maxFiles: number;
  dailyBytes: number;
  dailyTransfers: number;
}

export const transferPlans = {
  free: {
    name: "Gratuit",
    limits: {
      maxBytes: 500_000_000,
      maxFiles: 5,
      dailyBytes: 1_000_000_000,
      dailyTransfers: 5,
    },
  },
  plus: {
    name: "Plus",
    limits: {
      maxBytes: 2_000_000_000,
      maxFiles: 15,
      dailyBytes: 15_000_000_000,
      dailyTransfers: 25,
    },
  },
  pro: {
    name: "Pro",
    limits: {
      maxBytes: 5_000_000_000,
      maxFiles: 20,
      dailyBytes: 50_000_000_000,
      dailyTransfers: 50,
    },
  },
} satisfies Record<string, { name: string; limits: TransferLimits }>;

export const paidPlans = ["plus", "pro"] as const;
export type PaidPlan = (typeof paidPlans)[number];
export type TransferPlan = keyof typeof transferPlans;

export const billingIntervals = ["month", "year"] as const;
export type BillingInterval = (typeof billingIntervals)[number];
