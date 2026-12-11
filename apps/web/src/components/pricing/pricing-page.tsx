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
import { cn } from "@/lib/utils";

import { BillingNotice } from "./billing-notice";
import { PlanCard } from "./plan-card";
import "./pricing.css";

const planActionClass =
  "mt-5 w-full rounded-full bg-(--plan-action) text-(color:--plan-action-ink) hover:bg-(--plan-action-hover)";
const planLinkClass = cn(buttonVariants({ size: "lg" }), planActionClass);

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

  return (
    <main id="pricing-hero" className="pricing-surface text-hero-foreground">
      <div className="site-container pt-[calc(var(--site-header-height)+2.5rem)] pb-10 sm:pt-[calc(var(--site-header-height)+3.25rem)] sm:pb-14">
        <header className="mx-auto mb-8 max-w-4xl text-center md:mb-10">
          <h1 className="text-[clamp(2.5rem,5.6vw,4.6rem)] leading-[1.02] font-[650] tracking-[-0.065em] text-balance">
            Commencez gratuitement.
            <em className="block font-serif text-[1.19em] leading-[0.99] font-normal tracking-[-0.04em] text-(color:--pricing-accent)">
              Envoyez davantage.
            </em>
          </h1>
          <p className="mx-auto mt-4 max-w-xl text-sm leading-relaxed text-balance text-hero-muted sm:mt-5 sm:text-base">
            Choisissez l’offre adaptée à la taille et à la fréquence de vos envois.
          </p>
        </header>

        <BillingNotice
          account={account}
          checkoutReturned={checkoutReturned}
          pending={pending !== null}
          portalPending={pending === "portal"}
          onOpenPortal={() => void followBillingLink("portal")}
        />

        <div className="mx-auto grid max-w-lg gap-4 lg:max-w-none lg:grid-cols-3 lg:gap-6">
          <PlanCard
            plan="free"
            limits={free?.limits ?? transferPlans.free.limits}
            priceAmount={0}
            current={account?.plan === "free"}
          >
            <UploadLink className={planLinkClass}>
              Envoyer des fichiers <ArrowUpRight aria-hidden="true" />
            </UploadLink>
          </PlanCard>
          {paidPlans.map((plan) => {
            const offer = catalog?.find((entry) => entry.plan === plan);
            const current = account?.plan === plan;
            const available = typeof offer?.priceAmount === "number";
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
                    className={planLinkClass}
                  >
                    {label} <ArrowUpRight aria-hidden="true" />
                  </Link>
                ) : (
                  <Button
                    type="button"
                    size="lg"
                    className={planActionClass}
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

        <ul className="mx-auto mt-7 flex max-w-lg flex-col items-start justify-center gap-x-7 gap-y-3 border-t border-white/12 pt-5 text-sm text-hero-muted sm:flex-row sm:flex-wrap sm:items-center lg:max-w-none">
          <li className="flex items-center gap-2">
            <Clock3 aria-hidden="true" className="size-4 shrink-0 text-(color:--pricing-accent)" />
            Liens valables {TRANSFER_LIFETIME_MS / 3_600_000} heures
          </li>
          <li className="flex items-center gap-2">
            <QrCode aria-hidden="true" className="size-4 shrink-0 text-(color:--pricing-accent)" />
            Réception sans compte par lien ou QR code
          </li>
        </ul>
      </div>
    </main>
  );
}
