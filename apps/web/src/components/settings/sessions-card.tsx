import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Loader2, LogOut, Monitor, Smartphone } from "lucide-react";
import { useState } from "react";

import { authClient } from "@/lib/auth-client";
import { notify } from "@/lib/notify";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { SettingsCard } from "./settings-card";

const sessionDate = new Intl.DateTimeFormat("fr-FR", {
  dateStyle: "medium",
  timeStyle: "short",
});

function browserName(userAgent: string) {
  if (/firefox|fxios/i.test(userAgent)) return "Firefox";
  if (/edg/i.test(userAgent)) return "Edge";
  if (/opera|opr/i.test(userAgent)) return "Opera";
  if (/chrome|crios/i.test(userAgent)) return "Chrome";
  if (/safari/i.test(userAgent)) return "Safari";
  return "Navigateur inconnu";
}

export default function SessionsCard() {
  const queryClient = useQueryClient();
  const [pending, setPending] = useState<string>();
  const sessions = useQuery({
    queryKey: ["sessions"],
    queryFn: async () => {
      const { data, error } = await authClient.listSessions();
      if (error) throw error;
      return data;
    },
  });
  const current = useQuery({
    queryKey: ["current-session"],
    queryFn: async () => {
      const { data, error } = await authClient.getSession();
      if (error) throw error;
      return data?.session.id;
    },
  });
  const otherSessions =
    sessions.data?.filter((session) => session.id !== current.data) ?? [];

  async function revoke(token?: string, currentSession = false) {
    setPending(token ?? "others");
    try {
      const { error } = token
        ? await authClient.revokeSession({ token })
        : await authClient.revokeOtherSessions();
      if (error) throw error;
      if (currentSession) {
        window.location.assign("/");
        return;
      }
      notify.success(
        token ? "Appareil déconnecté" : "Autres appareils déconnectés",
      );
      await queryClient.invalidateQueries({ queryKey: ["sessions"] });
    } catch {
      notify.error(
        token
          ? "Impossible de déconnecter cet appareil"
          : "Impossible de déconnecter les appareils",
      );
    } finally {
      setPending(undefined);
    }
  }

  return (
    <SettingsCard>
      <section className="space-y-4 px-4 py-5 sm:px-6 sm:py-6">
        <h3 className="font-semibold tracking-tight">Appareils connectés</h3>

        {sessions.isPending || current.isPending ? (
          <div role="status" className="space-y-2.5">
            <span className="sr-only">Chargement des appareils…</span>
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-12 w-full" />
          </div>
        ) : sessions.isError || current.isError ? (
          <div className="flex flex-wrap items-center gap-3">
            <p role="alert" className="text-sm text-muted-foreground">
              Impossible de charger les appareils connectés.
            </p>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => {
                void sessions.refetch();
                void current.refetch();
              }}
            >
              Réessayer
            </Button>
          </div>
        ) : sessions.data?.length ? (
          <ul className="divide-y overflow-hidden rounded-xl border">
            {sessions.data.map((session) => {
              const isCurrent = session.id === current.data;
              const device = session.userAgent ?? "";
              const Icon = /mobile|android|iphone|ipad/i.test(device)
                ? Smartphone
                : Monitor;
              const browser = browserName(device);
              const label = isCurrent
                ? "Déconnecter cet appareil"
                : `Déconnecter la session ${browser}`;
              const trigger = (
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  aria-label={label}
                  title={label}
                  disabled={pending !== undefined}
                />
              );
              const icon =
                pending === session.token ? (
                  <Loader2 aria-hidden="true" className="animate-spin" />
                ) : (
                  <LogOut
                    aria-hidden="true"
                    className="text-muted-foreground"
                  />
                );
              return (
                <li
                  key={session.id}
                  className="flex items-center justify-between gap-2 p-2.5 sm:p-3"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="grid size-9 shrink-0 place-items-center rounded-md bg-accent text-accent-foreground">
                      <Icon aria-hidden="true" className="size-4.5" />
                    </span>
                    <div className="min-w-0 space-y-0.5">
                      <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm font-medium">
                        {browser}
                        {isCurrent && (
                          <span className="rounded-full bg-accent px-2 py-0.5 text-[0.68rem] text-accent-foreground">
                            Cet appareil
                          </span>
                        )}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        Activité le{" "}
                        {sessionDate.format(new Date(session.updatedAt))}
                      </p>
                    </div>
                  </div>
                  {isCurrent ? (
                    <AlertDialog>
                      <AlertDialogTrigger render={trigger}>
                        {icon}
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>
                            Déconnecter cet appareil&nbsp;?
                          </AlertDialogTitle>
                          <AlertDialogDescription>
                            Vous reviendrez à l’accueil après la déconnexion.
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel disabled={pending !== undefined}>
                            Annuler
                          </AlertDialogCancel>
                          <AlertDialogAction
                            variant="destructive"
                            disabled={pending !== undefined}
                            onClick={() => void revoke(session.token, true)}
                          >
                            Déconnecter
                          </AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  ) : (
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      aria-label={label}
                      title={label}
                      disabled={pending !== undefined}
                      onClick={() => void revoke(session.token)}
                    >
                      {icon}
                    </Button>
                  )}
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="text-sm text-muted-foreground">
            Aucun appareil connecté.
          </p>
        )}

        {current.data && otherSessions.length > 0 && (
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={pending !== undefined}
            onClick={() => void revoke()}
          >
            {pending === "others"
              ? "Déconnexion…"
              : "Déconnecter les autres appareils"}
          </Button>
        )}
      </section>
    </SettingsCard>
  );
}
