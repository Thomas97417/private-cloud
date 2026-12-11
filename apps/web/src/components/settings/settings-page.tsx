import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { ChevronRight, Monitor, ShieldCheck, UserRound } from "lucide-react";

import { PageHeading } from "@/components/page-heading";
import { buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useCurrentUser } from "@/hooks/use-current-user";
import { authClient } from "@/lib/auth-client";
import { AppearanceSettings } from "./appearance-settings";
import ChangePasswordCard from "./change-password-card";
import DeleteAccountCard from "./delete-account-card";
import ProfileImageCard from "./profile-image-card";
import SessionsCard from "./sessions-card";
import { SettingRow, SettingsCard } from "./settings-card";
import UpdateEmailCard from "./update-email-card";
import UpdateNameCard from "./update-name-card";

export type SettingsSection = "profile" | "security" | "appearance";

const sections = {
  profile: {
    label: "Profil",
    description: "Gérez votre photo, votre nom et votre adresse e-mail.",
    icon: UserRound,
  },
  security: {
    label: "Sécurité",
    description: "Gérez votre mot de passe et les appareils connectés.",
    icon: ShieldCheck,
  },
  appearance: {
    label: "Apparence",
    description: "Choisissez le thème à utiliser sur cet appareil.",
    icon: Monitor,
  },
} satisfies Record<
  SettingsSection,
  { label: string; description: string; icon: typeof UserRound }
>;

export function SettingsPage({ section }: { section: SettingsSection }) {
  const user = useCurrentUser();
  const accounts = useQuery({
    queryKey: ["accounts", user?._id],
    enabled: Boolean(user) && section !== "appearance",
    queryFn: async () => {
      const { data, error } = await authClient.listAccounts();
      if (error) throw error;
      return data;
    },
  });
  const hasPassword =
    accounts.data?.some((account) => account.providerId === "credential") ??
    (accounts.isError ? true : undefined);
  const selected = sections[section];

  return (
    <main className="site-container py-9 sm:py-13">
      <PageHeading title="Paramètres" />
      <div className="mt-7 grid items-start gap-6 sm:mt-9 md:grid-cols-[12.5rem_minmax(0,1fr)] lg:grid-cols-[14rem_minmax(0,1fr)] lg:gap-10">
        <nav
          aria-label="Rubriques des paramètres"
          className="grid grid-cols-3 gap-1 rounded-xl border bg-card p-1.5 md:sticky md:top-24 md:grid-cols-1"
        >
          {(Object.keys(sections) as SettingsSection[]).map((id) => {
            const { label, icon: Icon } = sections[id];
            return (
              <Link
                key={id}
                to="/settings"
                search={{ section: id === "profile" ? undefined : id }}
                activeOptions={{ exact: true }}
                aria-current={section === id ? "page" : undefined}
                className="flex min-h-11 items-center justify-center gap-2 rounded-md px-1 text-[0.82rem] font-semibold text-muted-foreground transition-colors hover:bg-muted hover:text-foreground aria-[current=page]:bg-accent aria-[current=page]:text-accent-foreground min-[420px]:px-2.5 sm:text-sm md:justify-start"
              >
                <Icon
                  aria-hidden="true"
                  className="hidden size-4 shrink-0 min-[420px]:block"
                />
                {label}
                <ChevronRight
                  aria-hidden="true"
                  className="ml-auto hidden size-3.5 md:block"
                />
              </Link>
            );
          })}
        </nav>

        <section
          aria-labelledby="settings-section"
          className="max-w-[52rem] space-y-5"
        >
          <div>
            <h2
              id="settings-section"
              className="text-2xl font-semibold tracking-[-0.045em] sm:text-[1.85rem]"
            >
              {selected.label}
            </h2>
            <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
              {selected.description}
            </p>
          </div>
          {section === "appearance" ? (
            <AppearanceSettings />
          ) : user === undefined ? (
            <div
              role="status"
              className="space-y-3 rounded-2xl border bg-card p-5"
            >
              <span className="sr-only">Chargement des paramètres…</span>
              <Skeleton className="h-5 w-32" />
              <Skeleton className="h-11 max-w-sm" />
              <Skeleton className="h-11 max-w-sm" />
            </div>
          ) : !user ? (
            <p
              role="status"
              className="rounded-2xl border bg-card p-5 text-sm text-muted-foreground"
            >
              Impossible de charger votre compte.
            </p>
          ) : section === "profile" ? (
            <>
              <SettingsCard>
                <ProfileImageCard image={user.image ?? undefined} />
                <UpdateNameCard name={user.name} />
                <UpdateEmailCard email={user.email} hasPassword={hasPassword} />
              </SettingsCard>
              <SettingsCard>
                <SettingRow title="Abonnement" description="Consultez votre offre et gérez votre facturation.">
                  <Link to="/pricing" className={buttonVariants({ variant: "outline", size: "sm" })}>
                    Gérer l’offre
                  </Link>
                </SettingRow>
              </SettingsCard>
              <DeleteAccountCard />
            </>
          ) : (
            <>
              <ChangePasswordCard hasPassword={hasPassword} />
              <SessionsCard />
            </>
          )}
        </section>
      </div>
    </main>
  );
}
