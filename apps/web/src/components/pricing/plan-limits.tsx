import { transferPlans, type TransferPlan, type TransferLimits } from "@private-cloud/backend/shared/plans";
import { MAX_TRANSFER_DOWNLOADS } from "@private-cloud/backend/shared/transfers";
import { ArrowUpFromLine, Check, Download, Files, Layers, Send } from "lucide-react";

import { formatFileSize } from "@/lib/transfer-format";

import { euro } from "./animated-price";

export function PlanLimits({
  plan,
  limits,
  annualPrice,
}: {
  plan: TransferPlan;
  limits: TransferLimits;
  annualPrice?: number;
}) {
  const features = [
    {
      icon: ArrowUpFromLine,
      label: "Taille par transfert",
      value: formatFileSize(limits.maxBytes),
      detail: "par transfert",
    },
    {
      icon: Files,
      label: "Fichiers par transfert",
      value: limits.maxFiles,
      unit: " fichiers",
      detail: "par transfert",
    },
    {
      icon: Layers,
      label: "Volume sur 24 h",
      value: formatFileSize(limits.dailyBytes),
      detail: "d’envois sur 24 h",
    },
    {
      icon: Send,
      label: "Transferts sur 24 h",
      value: limits.dailyTransfers,
      unit: " transferts",
      detail: "sur 24 h",
    },
    {
      icon: Download,
      label: "Téléchargements par lien",
      value: MAX_TRANSFER_DOWNLOADS,
      unit: " téléchargements",
      detail: "par lien",
    },
  ];

  return (
    <div className="px-1 lg:mt-6 lg:border-t lg:border-(--plan-border) lg:px-0 lg:pt-5">
      <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-1 lg:hidden">
        <h2 className="text-xl font-semibold tracking-[-0.04em]">
          {plan === "free" ? "Inclus gratuitement" : `Inclus avec ${transferPlans[plan].name}`}
        </h2>
        {annualPrice !== undefined && (
          <span className="text-[0.8125rem] font-medium text-hero-muted">
            Facturé {euro.format(annualPrice)}/an
          </span>
        )}
      </div>
      <h3 className="hidden text-sm font-semibold lg:block">Inclus dans cette offre</h3>
      <ul
        role="list"
        className="mt-2 divide-y divide-white/9 text-sm text-hero-muted lg:mt-4 lg:space-y-3 lg:divide-none lg:text-(color:--plan-muted)"
      >
        {features.map(({ icon: Icon, label, value, unit, detail }) => (
          <li
            key={label}
            className="flex items-center gap-2.5 py-[clamp(0.5rem,4svh-1.375rem,0.875rem)] leading-5 lg:items-start lg:py-0"
          >
            <Icon
              aria-hidden="true"
              className="size-[1.125rem] shrink-0 stroke-[1.7] text-(--sheet-light) lg:hidden"
            />
            <span className="mr-auto lg:hidden">{label}</span>
            <span className="hidden size-5 shrink-0 place-items-center rounded-full bg-(--plan-chip) text-(color:--plan-check) lg:grid">
              <Check aria-hidden="true" className="size-3 stroke-[2.4]" />
            </span>
            <span className="shrink-0 lg:shrink">
              <strong className="font-semibold max-lg:text-[0.9375rem] max-lg:text-hero-foreground lg:text-(color:--plan-ink)">
                {value}
                <span className="hidden lg:inline">{unit}</span>
              </strong>{" "}
              <span className="hidden lg:inline">{detail}</span>
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
