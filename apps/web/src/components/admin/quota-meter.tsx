const number = new Intl.NumberFormat("fr-FR");
const percent = new Intl.NumberFormat("fr-FR", { style: "percent", maximumFractionDigits: 3 });

export function QuotaMeter({ label, used, limit }: { label: string; used: number; limit: number }) {
  const ratio = used / limit;
  const count = number.format(used) + " / " + number.format(limit);
  return (
    <div className="space-y-1.5">
      <div className="flex flex-wrap justify-between gap-x-2 text-sm tabular-nums">
        <span>{count} requêtes</span>
        <strong className={ratio >= 0.9 ? "text-destructive" : "text-primary"}>{percent.format(ratio)}</strong>
      </div>
      <div role="meter" aria-label={label}
        aria-valuenow={Math.min(used, limit)} aria-valuemin={0} aria-valuemax={limit}
        aria-valuetext={count + " requêtes"}
        className="h-2 overflow-hidden rounded-full bg-secondary">
        <div className={ratio >= 0.9 ? "h-full bg-destructive" : "h-full bg-primary"}
          style={{ width: Math.min(ratio * 100, 100) + "%", minWidth: used > 0 ? 2 : 0 }} />
      </div>
    </div>
  );
}
