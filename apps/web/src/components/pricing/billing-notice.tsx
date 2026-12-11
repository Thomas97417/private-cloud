import type { api } from "@private-cloud/backend/convex/_generated/api";
import { transferPlans } from "@private-cloud/backend/shared/plans";
import type { FunctionReturnType } from "convex/server";
import { ArrowUpRight } from "lucide-react";

import { Button } from "@/components/ui/button";

export function BillingNotice({
  account,
  checkoutReturned,
  pending,
  portalPending,
  onOpenPortal,
}: {
  account: FunctionReturnType<typeof api.billing.getAccount> | undefined;
  checkoutReturned: boolean;
  pending: boolean;
  portalPending: boolean;
  onOpenPortal: () => void;
}) {
  if (!checkoutReturned && !account?.canManage) return null;

  const cancellationDate =
    account?.endsAt &&
    new Intl.DateTimeFormat("fr-FR", { dateStyle: "long" }).format(
      new Date(account.endsAt),
    );

  return (
    <div className="mx-auto mb-6 flex w-full max-w-lg flex-wrap items-center justify-between gap-3 rounded-xl border border-white/15 bg-white/5 px-4 py-3 sm:px-5 lg:max-w-none">
      <p role="status" className="text-sm text-hero-muted">
        {account && cancellationDate
          ? `Votre offre ${transferPlans[account.plan].name} prend fin le ${cancellationDate}.`
          : checkoutReturned && !account?.hasOngoingSubscription
            ? "En attente de la confirmation de Polar. L’offre se mettra à jour automatiquement."
            : account?.plan === "free" && account.hasOngoingSubscription
              ? "Vérifiez l’état de votre abonnement dans le portail Polar."
              : "Consultez vos factures et gérez votre abonnement sur Polar."}
      </p>
      {account?.canManage && (
        <Button
          type="button"
          size="sm"
          variant="outline"
          className="rounded-full border-white/20 bg-white/5 hover:bg-white/12"
          disabled={pending}
          onClick={onOpenPortal}
        >
          {portalPending ? "Ouverture…" : "Gérer sur Polar"}
          <ArrowUpRight aria-hidden="true" />
        </Button>
      )}
    </div>
  );
}
