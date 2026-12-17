import type { TransferLimits } from "@private-cloud/backend/shared/plans";
import { TRANSFER_LIFETIME_MS } from "@private-cloud/backend/shared/transfers";
import { Link } from "@tanstack/react-router";
import { ArrowUpRight, Clock3, Files, Gauge } from "lucide-react";

import { formatFileSize } from "@/lib/transfer-format";
import { UploadCardFooter } from "./upload-card-layout";

export function UploadPlanSummary({
  planName,
  limits,
  limitsUnavailable,
}: {
  planName?: string;
  limits?: TransferLimits;
  limitsUnavailable: boolean;
}) {
  const limitLabel = limits
    ? `${limits.maxFiles} fichiers et ${formatFileSize(limits.maxBytes)} par envoi`
    : limitsUnavailable ? "Limites d’envoi indisponibles" : "Chargement des limites…";

  return (
    <UploadCardFooter className="flex-col items-stretch gap-2.5 py-3.5">
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
        <dl className="flex min-w-0 items-center gap-2.5">
          <dt className="text-sm font-medium text-muted-foreground">Forfait actuel</dt>
          <dd
            aria-live="polite"
            className="inline-flex min-h-7 min-w-16 items-center justify-center rounded-full bg-accent px-2.5 py-1 text-sm leading-tight font-semibold text-accent-foreground"
          >
            {planName ?? "—"}
          </dd>
        </dl>
        <Link
          to="/pricing"
          className="inline-flex min-h-9 shrink-0 items-center gap-1.5 rounded-lg text-xs font-medium text-primary underline-offset-4 hover:underline sm:text-sm"
        >
          Voir les offres <ArrowUpRight aria-hidden="true" className="size-3.5" />
        </Link>
      </div>
      <ul className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1.5 text-xs text-muted-foreground sm:text-sm">
        <li className="flex items-center gap-2 tabular-nums" aria-live="polite">
          <Files aria-hidden="true" className="size-4 shrink-0 text-primary" />
          {limitLabel}
        </li>
        {limits && (
          <li className="flex items-center gap-2 tabular-nums">
            <Gauge aria-hidden="true" className="size-4 shrink-0 text-primary" />
            {limits.dailyTransfers} envois et {formatFileSize(limits.dailyBytes)} sur 24 h
          </li>
        )}
        <li className="flex items-center gap-2">
          <Clock3 aria-hidden="true" className="size-4 shrink-0 text-primary" />
          Lien valable {TRANSFER_LIFETIME_MS / 3_600_000} heures
        </li>
      </ul>
    </UploadCardFooter>
  );
}
