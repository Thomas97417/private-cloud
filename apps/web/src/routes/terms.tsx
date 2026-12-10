import { createFileRoute, Link } from "@tanstack/react-router";
import {
  MAX_TRANSFER_BYTES,
  MAX_TRANSFER_FILES,
  TRANSFER_LIFETIME_MS,
} from "@private-cloud/backend/shared/transfers";

import { LegalPage, LegalSection } from "@/components/legal/legal-page";
import { formatFileSize } from "@/lib/transfer-format";

export const Route = createFileRoute("/terms")({
  head: () => ({
    meta: [{ title: "Conditions d’utilisation — Private Cloud" }],
  }),
  component: TermsPage,
});

function TermsPage() {
  return (
    <LegalPage
      title="Conditions d’utilisation"
      description="Les règles d’utilisation de Private Cloud et les limites des transferts."
    >
      <LegalSection title="Envoyer et recevoir des fichiers">
        <p>
          Un compte est nécessaire pour envoyer des fichiers. L’offre gratuite
          permet d’envoyer jusqu’à {MAX_TRANSFER_FILES} fichiers et {formatFileSize(MAX_TRANSFER_BYTES)} par
          transfert. Les <Link to="/pricing" className="font-medium text-primary underline">tarifs</Link>{" "}
          présentent les plafonds par offre et les quotas sur 24 heures glissantes.
          Le téléchargement est accessible sans compte.
        </p>
      </LegalSection>
      <LegalSection title="Partager un lien">
        <p>
          Toute personne disposant du lien ou du QR code peut télécharger les
          fichiers pendant les {TRANSFER_LIFETIME_MS / 3_600_000} heures qui
          suivent la fin de l’envoi. Partagez l’accès avec les destinataires de
          votre choix.
        </p>
        <p>
          Vous pouvez révoquer un lien depuis l’espace d’envoi pour fermer
          l’accès au transfert. Les destinataires conservent les copies qu’ils
          ont déjà téléchargées.
        </p>
      </LegalSection>
      <LegalSection title="Utilisation des fichiers">
        <p>
          Transmettez uniquement des fichiers que vous avez le droit de partager
          et respectez les droits ainsi que la vie privée des autres. La
          diffusion de contenus illicites ou de logiciels malveillants est
          interdite.
        </p>
      </LegalSection>
      <LegalSection title="Votre compte">
        <p>
          Vous pouvez gérer vos informations et supprimer votre compte depuis
          les{" "}
          <Link
            to="/settings"
            className="rounded-sm font-medium text-primary underline-offset-4 hover:underline"
          >
            paramètres
          </Link>
          .
        </p>
      </LegalSection>
    </LegalPage>
  );
}
