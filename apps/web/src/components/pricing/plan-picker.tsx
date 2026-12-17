import { transferPlans, type TransferPlan } from "@private-cloud/backend/shared/plans";
import { Check } from "lucide-react";

import { Button } from "@/components/ui/button";

import { AnimatedPrice } from "./animated-price";
import type { PlanOffer } from "./plan-card";
import { PlanStack } from "./plan-stack";

export function PlanPicker({
  offers,
  selected,
  disabled,
  onSelect,
}: {
  offers: PlanOffer[];
  selected: TransferPlan;
  disabled: boolean;
  onSelect: (plan: TransferPlan) => void;
}) {
  return (
    <div
      role="group"
      aria-label="Comparer les offres"
      className="mb-6 grid grid-cols-3 gap-2 min-[380px]:gap-2.5 sm:gap-4 lg:hidden"
    >
      {offers.map(({ plan, current, monthlyPrice }) => (
        <Button
          key={plan}
          variant="ghost"
          type="button"
          className="plan-option group relative h-auto min-w-0 flex-col gap-0 rounded-[1.25rem] px-1 pt-3 pb-4 motion-safe:transition-[color,background-color,box-shadow,border-color] motion-safe:duration-200"
          data-plan={plan}
          aria-pressed={plan === selected}
          aria-controls={`details-${plan}`}
          disabled={disabled}
          onClick={() => onSelect(plan)}
        >
          {current && (
            <span className="absolute -top-2.5 rounded-full border border-white/15 bg-[#453954] px-1.5 py-0.5 text-[0.6875rem] font-semibold text-hero-foreground">
              Offre actuelle
            </span>
          )}
          <PlanStack plan={plan} />
          <span className="mt-1 text-[1.0625rem] tracking-[-0.035em]">{transferPlans[plan].name}</span>
          {typeof monthlyPrice === "number" ? (
            <span className="mt-1 text-[clamp(1.125rem,5.6vw,1.625rem)] leading-tight tracking-[-0.06em] tabular-nums">
              {monthlyPrice === 0 ? "0 €" : <AnimatedPrice value={monthlyPrice} />}
              <span className="mt-0.5 block text-xs font-medium tracking-normal opacity-75">par mois</span>
            </span>
          ) : (
            <span className="mt-1 flex min-h-12 items-center text-xs font-medium whitespace-normal opacity-80">
              {monthlyPrice === undefined ? "Chargement…" : "Indisponible"}
            </span>
          )}
          <span
            aria-hidden="true"
            className="mt-3 grid size-[1.125rem] place-items-center rounded-full border border-white/35 group-aria-pressed:border-transparent group-aria-pressed:bg-[#321d2d]"
          >
            {plan === selected && <Check className="size-3 stroke-3 text-white" />}
          </span>
        </Button>
      ))}
    </div>
  );
}
