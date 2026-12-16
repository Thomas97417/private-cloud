import { Link } from "@tanstack/react-router";
import { ArrowUpRight, Upload } from "lucide-react";

import { buttonVariants } from "@/components/ui/button";
import { TransferEntryCard } from "./transfer-entry-card";

export function SendSignIn({ pending }: { pending: boolean }) {
  return (
    <TransferEntryCard icon={<Upload strokeWidth={1.65} />}>
      <div className="space-y-1.5">
        <h2 className="text-xl font-semibold tracking-tight sm:text-2xl">Envoyer des fichiers</h2>
        <p className="text-sm leading-relaxed text-muted-foreground">
          Connectez-vous pour partager vos fichiers par lien, code ou QR code.
        </p>
      </div>
      {pending ? (
        <p role="status" className="text-sm text-muted-foreground">Connexion au compte…</p>
      ) : (
        <div className="flex flex-col items-center gap-3">
          <Link
            to="/sign-in"
            search={{ next: "transfert" }}
            className={buttonVariants({ size: "lg", className: "rounded-full px-6" })}
          >
            Se connecter <ArrowUpRight aria-hidden="true" />
          </Link>
          <Link to="/sign-up" search={{ next: "transfert" }} className="text-sm font-medium text-primary hover:underline">
            Créer un compte
          </Link>
        </div>
      )}
    </TransferEntryCard>
  );
}
