import { createFileRoute, Link } from "@tanstack/react-router";
import { TRANSFER_LIFETIME_MS } from "@private-cloud/backend/shared/transfers";

import { LegalPage, LegalSection } from "@/components/legal/legal-page";

export const Route = createFileRoute("/privacy")({
  head: () => ({
    meta: [{ title: "Politique de confidentialité — Private Cloud" }],
  }),
  component: PrivacyPage,
});

function PrivacyPage() {
  return (
    <LegalPage
      title="Politique de confidentialité"
      description="Les données utilisées pour gérer votre compte et vos transferts."
    >
      <LegalSection title="Compte et connexion">
        <p>
          Votre nom et votre adresse e-mail servent à gérer votre compte. La
          photo de profil est facultative. Pour la connexion par e-mail, une
          empreinte de votre mot de passe est conservée. Les informations de
          session servent à vérifier les connexions et à afficher vos appareils
          connectés.
        </p>
      </LegalSection>
      <LegalSection title="Fichiers et durée de conservation">
        <p>
          Pour permettre le partage, nous stockons les fichiers et les
          informations nécessaires au transfert, dont leur nom, leur taille, le
          compte émetteur et la date d’expiration. Le lien et le QR code donnent
          accès aux fichiers pendant {TRANSFER_LIFETIME_MS / 3_600_000} heures
          après l’envoi.
        </p>
        <p>
          Une tâche de purge efface les fichiers et les données du transfert
          après son expiration ou sa révocation. Le volume et le nombre d’envois
          sont comptabilisés pour appliquer les quotas sur 24 heures.
        </p>
      </LegalSection>
      <LegalSection title="Prestataires">
        <p>
          Convex héberge les données du compte et les informations de transfert.
          Cloudflare R2 stocke les fichiers et les photos de profil. Resend
          envoie les e-mails liés au compte. Si vous choisissez Google ou GitHub
          pour vous connecter, le fournisseur choisi intervient dans la
          connexion.
        </p>
      </LegalSection>
      <LegalSection title="Cookies et préférences">
        <p>
          Des cookies maintiennent votre session. Le thème est mémorisé dans le
          stockage local de votre navigateur.
        </p>
      </LegalSection>
      <LegalSection title="Vos choix et vos droits">
        <p>
          Dans les{" "}
          <Link
            to="/settings"
            className="rounded-sm font-medium text-primary underline-offset-4 hover:underline"
          >
            paramètres
          </Link>
          , vous pouvez modifier votre profil, fermer des sessions ou supprimer
          votre compte.
        </p>
        <p>
          Selon la réglementation applicable, vous pouvez demander l’accès à vos
          données, leur rectification, leur effacement, leur portabilité ou la
          limitation de leur traitement, vous opposer à certains traitements et
          saisir l’autorité de protection des données compétente.
        </p>
      </LegalSection>
    </LegalPage>
  );
}
