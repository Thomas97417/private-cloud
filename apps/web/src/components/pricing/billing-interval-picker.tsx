import { billingIntervals, type BillingInterval } from "@private-cloud/backend/shared/plans";
import { useId } from "react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function BillingIntervalPicker({
  interval,
  monthsSaved,
  disabled,
  onChange,
}: {
  interval: BillingInterval;
  monthsSaved?: number;
  disabled: boolean;
  onChange: (interval: BillingInterval) => void;
}) {
  const hintId = useId();
  const savings = monthsSaved && `${monthsSaved} mois offert${monthsSaved === 1 ? "" : "s"}`;

  return (
    <div className="relative mx-auto mb-6 max-w-[23rem] has-disabled:opacity-65 lg:mb-7 lg:w-fit">
      <div
        role="group"
        aria-label="Fréquence de facturation"
        className="relative isolate grid grid-cols-2 rounded-full border border-white/15 bg-white/5 p-1 shadow-sm [--ring:var(--pricing-accent)]"
      >
        <span
          aria-hidden="true"
          className={cn(
            "absolute inset-y-1 left-1 -z-10 w-[calc(50%-0.25rem)] rounded-full bg-linear-to-br from-white to-hero-action shadow-md shadow-black/25",
            "motion-safe:transition-transform motion-safe:duration-300 motion-safe:ease-out",
            interval === "year" && "translate-x-full",
          )}
        />
        {billingIntervals.map((option) => (
          <Button
            key={option}
            type="button"
            variant="ghost"
            aria-pressed={interval === option}
            aria-describedby={option === "year" && monthsSaved ? hintId : undefined}
            className="group min-w-0 rounded-full text-hero-muted max-lg:h-11 max-lg:gap-1.5 max-lg:px-1 max-[360px]:flex-col max-[360px]:gap-0 max-[360px]:leading-tight lg:min-w-28 hover:bg-white/6 focus-visible:ring-ring/75 disabled:opacity-100 aria-pressed:text-hero-action-foreground aria-pressed:hover:bg-transparent"
            disabled={disabled}
            onClick={() => {
              if (interval !== option) onChange(option);
            }}
          >
            {option === "month" ? "Mensuel" : "Annuel"}
            {option === "year" && savings && (
              <span
                aria-hidden="true"
                className="text-[0.6875rem] font-semibold tracking-tight text-(--pricing-accent) group-aria-pressed:text-[#8b224a] min-[360px]:rounded-full min-[360px]:bg-rose-300/12 min-[360px]:px-2 min-[360px]:py-0.5 min-[360px]:group-aria-pressed:bg-rose-500/10 lg:hidden"
              >
                {savings}
              </span>
            )}
          </Button>
        ))}
      </div>
      {savings && (
        <span
          id={hintId}
          className="absolute top-1/2 left-full ml-3 hidden -translate-y-1/2 items-center justify-center gap-2 font-serif text-[1.4rem] whitespace-nowrap text-(--pricing-accent) italic lg:flex"
        >
          <svg
            aria-hidden="true"
            viewBox="0 0 52 24"
            fill="none"
            className="w-13"
            stroke="currentColor"
            strokeWidth="1.7"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M50 4C42 18 23 25 3 10m1 10L2 9l12-1" />
          </svg>
          {savings}
        </span>
      )}
    </div>
  );
}
