import {
  billingIntervals,
  type BillingInterval,
} from "@private-cloud/backend/shared/plans";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function BillingIntervalPicker({
  interval,
  disabled,
  onChange,
}: {
  interval: BillingInterval;
  disabled: boolean;
  onChange: (interval: BillingInterval) => void;
}) {
  return (
    <div
      role="group"
      aria-label="Fréquence de facturation"
      className="mx-auto mb-6 flex w-fit gap-1 rounded-full border border-white/15 bg-white/5 p-1 [--ring:var(--pricing-accent)]"
    >
      {billingIntervals.map((option) => (
        <Button
          key={option}
          type="button"
          size="sm"
          variant="ghost"
          aria-pressed={interval === option}
          className={cn(
            "min-w-24 rounded-full px-4",
            interval === option
              ? "bg-hero-action text-hero-action-foreground hover:bg-hero-action"
              : "text-hero-muted hover:bg-white/10 hover:text-hero-foreground",
          )}
          disabled={disabled}
          onClick={() => {
            if (interval !== option) onChange(option);
          }}
        >
          {option === "month" ? "Mensuel" : "Annuel"}
        </Button>
      ))}
    </div>
  );
}
