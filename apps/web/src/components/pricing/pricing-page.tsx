import { api } from "@private-cloud/backend/convex/_generated/api";
import {
  paidPlans,
  transferPlans,
  type PaidPlan,
} from "@private-cloud/backend/shared/plans";
import { TRANSFER_LIFETIME_MS } from "@private-cloud/backend/shared/transfers";
import { Link } from "@tanstack/react-router";
import { useAction, useConvexAuth, useQuery } from "convex/react";
import { ArrowUpRight, Clock3, QrCode } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { UploadLink } from "@/components/transfers/upload-link";
import { Button, buttonVariants } from "@/components/ui/button";
import { transferError } from "@/lib/transfer-format";
import { PlanCard } from "./plan-card";

export function PricingPage({
  checkoutReturned,
}: {
  checkoutReturned: boolean;
}) {
  const { isAuthenticated, isLoading } = useConvexAuth();
  const catalog = useQuery(api.billing.getCatalog);
  const account = useQuery(
    api.billing.getAccount,
    isAuthenticated ? {} : "skip",
  );
  const startCheckout = useAction(api.billing.startCheckout);
  const openPortal = useAction(api.billing.openPortal);
  const [pending, setPending] = useState<PaidPlan | "portal" | null>(null);
  const accountLoading =
    isLoading || (isAuthenticated && account === undefined);

  async function followBillingLink(destination: PaidPlan | "portal") {
    setPending(destination);
    try {
      const url =
        destination === "portal"
          ? await openPortal({})
          : await startCheckout({ plan: destination });
      window.location.assign(url);
    } catch (error) {
      toast.error(
        transferError(
          error,
          "La facturation est momentanément indisponible. Réessayez.",
        ),
      );
      setPending(null);
    }
  }

  const free = catalog?.find(({ plan }) => plan === "free");
  const cancellationDate =
    account?.endsAt &&
    new Intl.DateTimeFormat("fr-FR", { dateStyle: "long" }).format(
      new Date(account.endsAt),
    );

  return (
    <main className="site-container py-10 sm:py-16">
      <header className="mx-auto mb-8 max-w-2xl text-center sm:mb-11">
        <h1 className="font-serif text-[clamp(3.35rem,8vw,5.75rem)] leading-[0.94] tracking-tight text-primary">
          Tarifs
        </h1>
        <p className="mt-4 text-pretty leading-relaxed text-muted-foreground">
          Choisissez les limites adaptées à la taille et à la fréquence de vos
          envois.
        </p>
      </header>

      {(checkoutReturned || account?.canManage) && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-card px-4 py-3 sm:px-5">
          <p role="status" className="text-sm text-muted-foreground">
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
              disabled={pending !== null}
              onClick={() => void followBillingLink("portal")}
            >
              {pending === "portal" ? "Ouverture…" : "Gérer sur Polar"}
              <ArrowUpRight aria-hidden="true" />
            </Button>
          )}
        </div>
      )}

      <div className="grid items-stretch gap-4 md:grid-cols-3 lg:gap-5">
        <PlanCard
          plan="free"
          limits={free?.limits ?? transferPlans.free.limits}
          priceAmount={0}
          current={account?.plan === "free"}
        >
          <UploadLink
            className={buttonVariants({
              variant: "outline",
              className: "w-full",
            })}
          >
            Envoyer des fichiers
          </UploadLink>
        </PlanCard>
        {paidPlans.map((plan) => {
          const offer = catalog?.find((entry) => entry.plan === plan);
          const current = account?.plan === plan;
          const available = typeof offer?.priceAmount === "number";
          const variant = plan === "plus" ? "default" : "outline";
          const label = `Choisir ${transferPlans[plan].name}`;

          return (
            <PlanCard
              key={plan}
              plan={plan}
              limits={offer?.limits ?? transferPlans[plan].limits}
              priceAmount={offer?.priceAmount}
              current={current}
            >
              {available && !accountLoading && !isAuthenticated ? (
                <Link
                  to="/sign-in"
                  search={{ next: "pricing" }}
                  className={buttonVariants({ variant, className: "w-full" })}
                >
                  {label} <ArrowUpRight aria-hidden="true" />
                </Link>
              ) : (
                <Button
                  type="button"
                  className="w-full"
                  variant={variant}
                  disabled={
                    !available ||
                    current ||
                    accountLoading ||
                    !account ||
                    pending !== null
                  }
                  onClick={() =>
                    void followBillingLink(
                      account?.hasOngoingSubscription ? "portal" : plan,
                    )
                  }
                >
                  {current
                    ? "Offre sélectionnée"
                    : pending === plan
                      ? "Ouverture…"
                      : account?.hasOngoingSubscription
                        ? "Changer via Polar"
                        : label}
                </Button>
              )}
            </PlanCard>
          );
        })}
      </div>

      <ul className="mt-6 flex flex-wrap justify-center gap-x-6 gap-y-2 text-sm text-muted-foreground">
        <li className="flex items-center gap-2">
          <Clock3 aria-hidden="true" className="size-4 text-primary" />
          Liens valables {TRANSFER_LIFETIME_MS / 3_600_000} heures
        </li>
        <li className="flex items-center gap-2">
          <QrCode aria-hidden="true" className="size-4 text-primary" />
          Réception sans compte par lien ou QR code
        </li>
      </ul>
    </main>
  );
}
