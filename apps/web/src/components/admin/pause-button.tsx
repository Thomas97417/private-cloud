import { api } from "@private-cloud/backend/convex/_generated/api";
import { useMutation } from "convex/react";
import { Pause, Play } from "lucide-react";
import { useState } from "react";

import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { notify } from "@/lib/notify";
import { transferError } from "@/lib/transfer-format";

export function PauseButton({ paused }: { paused: boolean }) {
  const setPaused = useMutation(api.admin.setPaused);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const label = paused ? "Lever la suspension" : "Suspendre les envois";
  const Icon = paused ? Play : Pause;

  async function confirm() {
    setBusy(true);
    try {
      await setPaused({ paused: !paused });
      notify.success(paused ? "Suspension manuelle levée" : "Nouveaux envois suspendus");
      setOpen(false);
    } catch (error) {
      notify.error("Modification impossible", transferError(error, "Réessayez dans un instant."));
    } finally {
      setBusy(false);
    }
  }

  return (
    <AlertDialog open={open} onOpenChange={setOpen}>
      <AlertDialogTrigger render={<Button variant={paused ? "default" : "destructive"} />}>
        <Icon aria-hidden /> {label}
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{label} ?</AlertDialogTitle>
          <AlertDialogDescription>
            {paused
              ? "Les limites automatiques continueront de s’appliquer après la reprise."
              : "Aucun nouveau transfert ne pourra démarrer, y compris sur Plus et Pro. Les envois déjà réservés et les téléchargements restent disponibles."}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={busy}>Annuler</AlertDialogCancel>
          <AlertDialogAction disabled={busy} onClick={confirm} variant={paused ? "default" : "destructive"}>
            {label}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
