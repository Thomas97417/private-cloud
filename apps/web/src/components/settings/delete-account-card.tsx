import { api } from "@private-cloud/backend/convex/_generated/api";
import { Link } from "@tanstack/react-router";
import { useQuery } from "convex/react";
import { Loader2, TriangleAlert } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { Button, buttonVariants } from "@/components/ui/button";
import { authClient } from "@/lib/auth-client";
import { SettingRow, SettingsCard } from "./settings-card";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogMedia,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

export default function DeleteAccountCard() {
  const billing = useQuery(api.billing.getAccount);
  const [deleting, setDeleting] = useState(false);

  async function deleteAccount() {
    setDeleting(true);
    try {
      const { error } = await authClient.deleteUser();
      if (error) {
        toast.error(
          error.code === "SUBSCRIPTION_RENEWS"
            ? "Résiliez votre abonnement depuis les tarifs avant de supprimer votre compte."
            : error.status === 401
              ? "Reconnectez-vous avant de supprimer votre compte."
              : "Impossible de supprimer le compte. Réessayez.",
        );
        return;
      }
      window.location.assign("/");
    } finally {
      setDeleting(false);
    }
  }

  return (
    <SettingsCard className="border-destructive/25">
      <SettingRow
        title="Supprimer le compte"
        description={
          billing?.renews
            ? "Programmez la résiliation de votre abonnement pour pouvoir supprimer votre compte."
            : "Fermez définitivement votre compte Private Cloud."
        }
      >
        {billing?.renews ? (
          <Link
            to="/pricing"
            className={buttonVariants({ size: "sm", variant: "outline" })}
          >
            Gérer l’abonnement
          </Link>
        ) : (
          <AlertDialog>
            <AlertDialogTrigger
              render={<Button type="button" size="sm" variant="destructive" />}
            >
              Supprimer le compte
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogMedia className="bg-destructive/10 text-destructive">
                  <TriangleAlert aria-hidden="true" className="size-5" />
                </AlertDialogMedia>
                <AlertDialogTitle>
                  Supprimer votre compte&nbsp;?
                </AlertDialogTitle>
                <AlertDialogDescription>
                  Votre compte et vos réglages seront supprimés définitivement.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel disabled={deleting}>
                  Annuler
                </AlertDialogCancel>
                <AlertDialogAction
                  variant="destructive"
                  disabled={deleting}
                  onClick={() => void deleteAccount()}
                >
                  {deleting ? (
                    <Loader2 aria-hidden="true" className="animate-spin" />
                  ) : (
                    "Confirmer la suppression"
                  )}
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        )}
      </SettingRow>
    </SettingsCard>
  );
}
