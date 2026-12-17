import { transferPlans, type TransferLimits, type TransferPlan } from "@private-cloud/backend/shared/plans";
import type { ReactNode } from "react";

import { Card, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";

import { AnimatedPrice } from "./animated-price";
import { PixelCardEffect } from "./pixel-card-effect";
import { PlanLimits } from "./plan-limits";

export type PlanOffer = {
  plan: TransferPlan;
  limits: TransferLimits;
  monthlyPrice: number | null | undefined;
  annualPrice?: number;
  current: boolean;
};

const descriptions: Record<TransferPlan, string> = {
  free: "Pour vos envois ponctuels.",
  plus: "Pour envoyer régulièrement des fichiers volumineux.",
  pro: "Pour vos plus gros envois et les usages intensifs.",
};

export function PlanCard({
  offer: { plan, limits, monthlyPrice, annualPrice, current },
  selected,
  children,
}: {
  offer: PlanOffer;
  selected: boolean;
  children: ReactNode;
}) {
  const featured = plan === "plus";
  const name = transferPlans[plan].name;

  return (
    <Card
      id={`details-${plan}`}
      data-plan={plan}
      className={cn(
        "pricing-plan relative isolate min-w-0 gap-0 overflow-visible rounded-none border-0 p-0 sm:py-0 lg:overflow-hidden lg:rounded-[1.65rem] lg:border lg:p-6 xl:p-8",
        !selected && "max-lg:hidden",
        featured ? "lg:py-9 lg:shadow-[0_26px_64px_-32px_#e11d4866] xl:py-11" : "lg:my-4",
      )}
    >
      <PixelCardEffect />
      <div className="relative flex flex-1 flex-col">
        <CardHeader className="hidden min-h-8 flex-wrap items-center justify-between gap-2 px-0 sm:px-0 lg:flex">
          <CardTitle className="text-[1.35rem] leading-tight font-semibold">{name}</CardTitle>
          {current && (
            <span className="rounded-full bg-(--plan-chip) px-2.5 py-1 text-xs font-medium text-(color:--plan-ink)">
              Offre actuelle
            </span>
          )}
        </CardHeader>

        <div className="mt-4 hidden min-h-14 flex-wrap items-baseline gap-x-1.5 lg:flex">
          {typeof monthlyPrice === "number" ? (
            <>
              <span className="text-[clamp(2.5rem,4.2vw,3.5rem)] leading-none font-semibold tracking-[-0.072em] tabular-nums">
                {monthlyPrice === 0 ? "0 €" : <AnimatedPrice value={monthlyPrice} />}
              </span>
              {plan !== "free" && <span className="text-sm text-(color:--plan-muted)">/ mois</span>}
            </>
          ) : (
            <p className="self-center text-sm font-medium text-(color:--plan-muted)">
              {monthlyPrice === undefined ? "Chargement du tarif…" : "Tarif indisponible"}
            </p>
          )}
        </div>

        <p className="mt-3 mb-auto hidden max-w-[32ch] text-base leading-6 text-(color:--plan-muted) lg:block">
          {descriptions[plan]}
        </p>
        <div className="max-lg:order-last">{children}</div>
        <PlanLimits plan={plan} limits={limits} annualPrice={annualPrice} />
      </div>
    </Card>
  );
}
