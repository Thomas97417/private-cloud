import {
  transferPlans,
  type BillingInterval,
  type TransferLimits,
  type TransferPlan,
} from "@private-cloud/backend/shared/plans";
import { MAX_TRANSFER_DOWNLOADS } from "@private-cloud/backend/shared/transfers";
import { Check } from "lucide-react";
import type { ReactNode } from "react";

import { Card, CardHeader, CardTitle } from "@/components/ui/card";
import { formatFileSize } from "@/lib/transfer-format";
import { cn } from "@/lib/utils";

import { AnimatedPrice } from "./animated-price";
import { PixelCardEffect } from "./pixel-card-effect";

const descriptions: Record<TransferPlan, string> = {
  free: "Pour vos envois ponctuels.",
  plus: "Pour envoyer régulièrement des fichiers volumineux.",
  pro: "Pour vos plus gros envois et les usages intensifs.",
};

export function PlanCard({
  plan,
  limits,
  priceAmount,
  interval,
  current,
  children,
}: {
  plan: TransferPlan;
  limits: TransferLimits;
  priceAmount: number | null | undefined;
  interval?: BillingInterval;
  current: boolean;
  children: ReactNode;
}) {
  const featured = plan === "plus";
  const billedYearly = interval === "year";
  const monthlyPrice =
    typeof priceAmount === "number"
      ? priceAmount / 100 / (billedYearly ? 12 : 1)
      : priceAmount;
  const displayedMonthlyPrice =
    plan === "plus" && billedYearly && typeof monthlyPrice === "number"
      ? Math.round(monthlyPrice * 10) / 10
      : monthlyPrice;
  const features = [
    [formatFileSize(limits.maxBytes), "par transfert"],
    [`${limits.maxFiles} fichiers`, "par transfert"],
    [formatFileSize(limits.dailyBytes), "d’envois sur 24\u00a0h"],
    [`${limits.dailyTransfers} transferts`, "sur 24\u00a0h"],
    [`${MAX_TRANSFER_DOWNLOADS} téléchargements`, "par lien"],
  ];

  return (
    <Card
      data-featured={featured ? "" : undefined}
      className={cn(
        "pricing-plan relative isolate min-w-0 rounded-[1.65rem] p-6 sm:p-8 lg:p-6 xl:p-8",
        featured
          ? "shadow-[0_26px_64px_-32px_#e11d4866] lg:py-9 xl:py-11"
          : "lg:my-4",
      )}
    >
      <PixelCardEffect />
      <div className="relative flex flex-1 flex-col">
        <CardHeader className="flex min-h-8 flex-wrap items-center justify-between gap-2 px-0 sm:px-0">
          <CardTitle className="text-[1.35rem] leading-tight font-semibold">
            {transferPlans[plan].name}
          </CardTitle>
          {current && (
            <span className="rounded-full bg-(--plan-chip) px-2.5 py-1 text-xs font-medium text-(color:--plan-ink)">
              Offre actuelle
            </span>
          )}
        </CardHeader>

        <div className="mt-4 flex min-h-12 flex-wrap items-baseline gap-x-1.5 lg:min-h-14">
          {typeof displayedMonthlyPrice === "number" ? (
            <>
              <span className="text-[clamp(2.5rem,4.2vw,3.5rem)] leading-none font-semibold tracking-[-0.072em] tabular-nums">
                {priceAmount === 0 ? (
                  "0 €"
                ) : (
                  <AnimatedPrice value={displayedMonthlyPrice} />
                )}
              </span>
              {plan !== "free" && (
                <span className="text-sm text-(color:--plan-muted)">
                  / mois
                </span>
              )}
            </>
          ) : (
            <p className="self-center text-sm font-medium text-(color:--plan-muted)">
              {priceAmount === undefined
                ? "Chargement du tarif…"
                : "Tarif indisponible"}
            </p>
          )}
        </div>

        <p className="mt-3 mb-auto max-w-[32ch] text-sm leading-6 text-(color:--plan-muted) sm:text-base">
          {descriptions[plan]}
        </p>
        {children}

        <div className="mt-6 border-t border-(--plan-border) pt-5">
          <h3 className="text-sm font-semibold">Inclus dans cette offre</h3>
          <ul role="list" className="mt-4 space-y-3 text-sm text-(color:--plan-muted)">
            {features.map(([value, detail]) => (
              <li key={value + detail} className="flex items-start gap-2.5 leading-5">
                <span className="grid size-5 shrink-0 place-items-center rounded-full bg-(--plan-chip) text-(color:--plan-check)">
                  <Check aria-hidden="true" className="size-3 stroke-[2.4]" />
                </span>
                <span>
                  <strong className="font-semibold text-(color:--plan-ink)">{value}</strong>{" "}
                  {detail}
                </span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </Card>
  );
}
