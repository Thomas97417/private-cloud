import type { api } from "@private-cloud/backend/convex/_generated/api";
import { transferPlans } from "@private-cloud/backend/shared/plans";
import type { FunctionReturnType } from "convex/server";
import {
  ArrowUpRight,
  CalendarClock,
  CircleAlert,
  LoaderCircle,
} from "lucide-react";

import { Button } from "@/components/ui/button";

export type BillingAccount =
  | FunctionReturnType<typeof api.billing.getAccount>
  | undefined;

function noticeContent(account: BillingAccount, checkoutReturned: boolean) {
  if (account?.endsAt) {
    const date = new Intl.DateTimeFormat("fr-FR", { dateStyle: "long" }).format(
      new Date(account.endsAt),
    );
    return {
      icon: <CalendarClock className="text-(--pricing-accent)" />,
      title: "Résiliation programmée",
      detail: `Votre offre ${transferPlans[account.plan].name} reste active jusqu’au ${date}.`,
    };
  }

  if (checkoutReturned && !account?.hasOngoingSubscription) {
    return {
      icon: (
        <LoaderCircle className="text-hero-accent motion-safe:animate-spin" />
      ),
      title: "Confirmation en cours",
      detail: "Votre offre sera mise à jour dès la confirmation de Polar.",
    };
  }

  if (account?.plan === "free" && account.hasOngoingSubscription) {
    return {
      icon: <CircleAlert className="text-destructive" />,
      title: "Abonnement à vérifier",
      detail: "Consultez l’état de votre abonnement sur Polar.",
    };
  }

  if (!account?.canManage) return null;

  if (account.plan === "free") {
    return {
      title: "Vos factures",
      detail: "Retrouvez l’historique de vos paiements sur Polar.",
    };
  }

  return {
    title: `Abonnement ${transferPlans[account.plan].name}`,
    interval: account.interval === "year" ? "Annuel" : "Mensuel",
    detail: "Consultez vos factures ou changez d’offre.",
  };
}

export function BillingNotice({
  account,
  checkoutReturned,
  pending,
  portalPending,
  onOpenPortal,
}: {
  account: BillingAccount;
  checkoutReturned: boolean;
  pending: boolean;
  portalPending: boolean;
  onOpenPortal: () => void;
}) {
  const notice = noticeContent(account, checkoutReturned);
  if (!notice) return null;

  return (
    <div className="billing-notice relative isolate mx-auto mb-6 flex max-w-lg flex-col gap-4 overflow-hidden rounded-3xl border border-white/12 p-4 sm:p-5 lg:max-w-none lg:flex-row lg:items-center lg:justify-between lg:px-6">
      <div role="status" className="flex items-center gap-3.5 lg:gap-5">
        <div
          aria-hidden="true"
          className="hidden w-13 shrink-0 place-items-center min-[360px]:grid lg:w-16"
        >
          {notice.icon ? (
            <span className="grid size-11 place-items-center rounded-2xl border border-white/10 bg-white/6 lg:size-12">
              {notice.icon}
            </span>
          ) : (
            <img src="/images/billing-cards.svg" alt="" className="w-full" />
          )}
        </div>
        <div>
          <p className="flex flex-wrap items-center gap-x-2.5 text-base font-semibold tracking-tight lg:text-lg">
            {notice.title}
            {notice.interval && (
              <span className="flex items-center gap-2.5 text-sm font-medium tracking-normal text-hero-accent">
                <span
                  aria-hidden="true"
                  className="size-1 rounded-full bg-current"
                />
                {notice.interval}
              </span>
            )}
          </p>
          <p className="mt-1 text-sm leading-5 text-pretty text-hero-muted">
            {notice.detail}
          </p>
        </div>
      </div>
      {account?.canManage && (
        <Button
          type="button"
          variant="outline"
          className="group min-w-42 rounded-full border-white/20 bg-white/7 px-5 backdrop-blur-md hover:border-white/30 hover:bg-white/15 focus-visible:ring-ring/75 disabled:aria-busy:opacity-90"
          disabled={pending}
          aria-busy={portalPending}
          onClick={onOpenPortal}
        >
          {portalPending ? (
            <>
              <LoaderCircle
                aria-hidden="true"
                className="motion-safe:animate-spin"
              />
              Ouverture…
            </>
          ) : (
            <>
              Gérer sur Polar
              <ArrowUpRight
                aria-hidden="true"
                className="motion-safe:transition-transform motion-safe:group-hover:translate-x-0.5 motion-safe:group-hover:-translate-y-0.5"
              />
            </>
          )}
        </Button>
      )}
    </div>
  );
}
