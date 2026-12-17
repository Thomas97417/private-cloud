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
    <div className="relative mx-auto mb-6 has-disabled:opacity-65 lg:mb-7 lg:w-fit">
      <div
        role="group"
        aria-label="Fréquence de facturation"
        className={cn(
          "relative isolate grid [--ring:var(--pricing-accent)]",
          "max-lg:grid-cols-[var(--month-width)_1fr] max-lg:shadow-[inset_0_-1px_#ffffff21]",
          savings ? "[--month-width:39%]" : "[--month-width:50%]",
          "lg:grid-cols-2 lg:rounded-full lg:border lg:border-white/15 lg:bg-white/5 lg:p-1 lg:shadow-sm",
        )}
      >
        <span
          aria-hidden="true"
          className={cn(
            "pointer-events-none absolute -z-10 rounded-full motion-safe:duration-200 motion-safe:ease-out",
            "max-lg:bottom-0 max-lg:h-0.5 max-lg:bg-(--pricing-accent) motion-safe:max-lg:transition-[left,width]",
            "lg:inset-y-1 lg:left-1 lg:w-[calc(50%-0.25rem)] lg:bg-linear-to-br lg:from-white lg:to-hero-action lg:shadow-md lg:shadow-black/25 motion-safe:lg:transition-transform motion-safe:lg:duration-300",
            interval === "year"
              ? "max-lg:left-(--month-width) max-lg:w-[calc(100%-var(--month-width))] lg:translate-x-full"
              : "max-lg:left-0 max-lg:w-(--month-width)",
          )}
        />
        {billingIntervals.map((option) => (
          <Button
            key={option}
            type="button"
            variant="ghost"
            aria-pressed={interval === option}
            aria-describedby={option === "year" && monthsSaved ? hintId : undefined}
            className={cn(
              "min-w-0 text-hero-muted hover:bg-white/6 focus-visible:ring-ring/75 disabled:opacity-100 aria-pressed:hover:bg-transparent",
              "max-lg:h-13 max-lg:gap-2.5 max-lg:rounded-none max-lg:px-1 max-lg:pb-1 max-lg:text-[0.9375rem] max-lg:font-[550] max-lg:tracking-tight",
              "max-lg:aria-pressed:font-[650] max-lg:aria-pressed:text-hero-foreground max-[350px]:gap-1.5",
              "lg:min-w-28 lg:rounded-full lg:aria-pressed:text-hero-action-foreground",
            )}
            disabled={disabled}
            onClick={() => {
              if (interval !== option) onChange(option);
            }}
          >
            {option === "month" ? "Mensuel" : "Annuel"}
            {option === "year" && savings && (
              <span
                aria-hidden="true"
                className="border-l border-(--pricing-accent)/35 pl-2.5 text-xs leading-tight font-medium text-(--pricing-accent) max-[350px]:pl-1.5 max-[350px]:text-[0.6875rem] lg:hidden"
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
          className="absolute top-1/2 left-full ml-3 hidden -translate-y-1/2 items-center gap-2 font-serif text-[1.4rem] whitespace-nowrap text-(--pricing-accent) italic lg:flex"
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
