import {
  transferPlans,
  type TransferLimits,
  type TransferPlan,
} from "@private-cloud/backend/shared/plans";
import type { ReactNode } from "react";

import {
  Card,
  CardAction,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { formatFileSize } from "@/lib/transfer-format";
import { cn } from "@/lib/utils";

const euro = new Intl.NumberFormat("fr-FR", {
  style: "currency",
  currency: "EUR",
});

export function PlanCard({
  plan,
  limits,
  priceAmount,
  current,
  children,
}: {
  plan: TransferPlan;
  limits: TransferLimits;
  priceAmount: number | null | undefined;
  current: boolean;
  children: ReactNode;
}) {
  const rows = [
    { label: "Taille par transfert", value: formatFileSize(limits.maxBytes) },
    { label: "Fichiers par transfert", value: limits.maxFiles },
    { label: "Volume sur 24 h", value: formatFileSize(limits.dailyBytes) },
    { label: "Transferts sur 24 h", value: limits.dailyTransfers },
  ];

  return (
    <Card
      className={cn(
        plan === "plus" &&
          "border-primary/50 bg-linear-to-b from-accent/65 to-card to-50%",
      )}
    >
      <CardHeader>
        <CardTitle>{transferPlans[plan].name}</CardTitle>
        {current && (
          <CardAction className="rounded-full bg-accent px-2.5 py-1 text-xs font-medium text-accent-foreground">
            Offre actuelle
          </CardAction>
        )}
      </CardHeader>
      <CardContent className="flex-1">
        <div className="mb-5 flex min-h-12 flex-wrap items-baseline gap-x-1.5">
          {typeof priceAmount === "number" ? (
            <>
              <span className="text-[2.4rem] leading-none font-semibold tracking-[-0.06em] tabular-nums">
                {priceAmount === 0 ? "0 €" : euro.format(priceAmount / 100)}
              </span>
              {plan !== "free" && (
                <span className="text-sm text-muted-foreground">/ mois</span>
              )}
            </>
          ) : (
            <span className="self-center text-sm text-muted-foreground">
              {priceAmount === undefined
                ? "Chargement du tarif…"
                : "Indisponible pour le moment"}
            </span>
          )}
        </div>
        <dl className="divide-y border-y text-sm">
          {rows.map(({ label, value }) => (
            <div
              key={label}
              className="flex items-baseline justify-between gap-2 py-2.5"
            >
              <dt className="text-muted-foreground">{label}</dt>
              <dd className="text-right font-semibold tabular-nums">{value}</dd>
            </div>
          ))}
        </dl>
      </CardContent>
      <CardFooter className="mt-auto border-t-0 pt-0">{children}</CardFooter>
    </Card>
  );
}
