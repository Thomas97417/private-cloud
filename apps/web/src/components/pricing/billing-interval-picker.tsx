import {
  billingIntervals,
  type BillingInterval,
} from "@private-cloud/backend/shared/plans";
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

  return (
    <div className="relative mx-auto mb-6 w-fit has-disabled:opacity-65 sm:mb-7">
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
            aria-describedby={
              option === "year" && monthsSaved ? hintId : undefined
            }
            className="min-w-28 rounded-full text-hero-muted hover:bg-white/6 focus-visible:ring-ring/75 disabled:opacity-100 aria-pressed:text-hero-action-foreground aria-pressed:hover:bg-transparent"
            disabled={disabled}
            onClick={() => {
              if (interval !== option) onChange(option);
            }}
          >
            {option === "month" ? "Mensuel" : "Annuel"}
          </Button>
        ))}
      </div>
      {monthsSaved && (
        <span
          id={hintId}
          className="mt-1 flex items-center justify-center gap-2 font-serif text-xl whitespace-nowrap text-(--pricing-accent) italic sm:absolute sm:top-1/2 sm:left-full sm:mt-0 sm:ml-3 sm:-translate-y-1/2 sm:text-[1.4rem]"
        >
          <svg
            aria-hidden="true"
            viewBox="0 0 52 24"
            fill="none"
            className="w-9 max-sm:order-last max-sm:-rotate-30 max-sm:-scale-x-100 sm:w-13"
            stroke="currentColor"
            strokeWidth="1.7"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M50 4C42 18 23 25 3 10m1 10L2 9l12-1" />
          </svg>
          {monthsSaved} mois offert{monthsSaved === 1 ? "" : "s"}
        </span>
      )}
    </div>
  );
}
