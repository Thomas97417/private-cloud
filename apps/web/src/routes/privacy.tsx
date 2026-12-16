import { TRANSFER_LIFETIME_MS } from "@private-cloud/backend/shared/transfers";
import { createFileRoute, Link } from "@tanstack/react-router";
import {
  Clock3,
  Cookie,
  FolderOpen,
  Server,
  ShieldCheck,
  UserRound,
} from "lucide-react";

import { LegalPage, type LegalSection } from "@/components/legal/legal-page";
import { PrivacyProviders } from "@/components/legal/privacy-providers";
import { TransferLink } from "@/components/transfers/transfer-link";

const description =
  "Comment Fugace utilise vos données, qui peut accéder à vos fichiers et comment exercer vos droits.";

export const Route = createFileRoute("/privacy")({
  head: () => ({
    meta: [
      { title: "Politique de confidentialité — Fugace" },
      { name: "description", content: description },
    ],
  }),
  component: PrivacyPage,
});

const lifetimeHours = TRANSFER_LIFETIME_MS / 3_600_000;

const sections: LegalSection[] = [
  {
    id: "compte",
    title: "Compte et connexion",
    icon: UserRound,
    content: (
      <>
        <p>
          Votre nom et votre adresse e-mail sont nécessaires pour créer un
          compte. La photo de profil est facultative. Si vous choisissez un mot
          de passe, Fugace en conserve une empreinte pour vérifier vos
          connexions.
        </p>
        <p>
          Pour gérer vos sessions, Fugace enregistre le navigateur utilisé, la
          date de dernière activité et, si elle est disponible, votre adresse
          IP. Dans les{" "}
          <Link to="/settings" search={{ section: "security" }}>
            paramètres de sécurité
          </Link>
          , vous pouvez consulter la liste des appareils connectés et les
          déconnecter.
        </p>
      </>
    ),
  },
  {
    id: "fichiers",
    title: "Accès aux fichiers",
    icon: FolderOpen,
    content: (
      <>
        <p>
          Pour permettre le téléchargement, Fugace conserve les fichiers, leur
          nom et leur taille, l’identifiant du compte de l’expéditeur et la date
          d’expiration du lien.
        </p>
        <p>
          <strong>Toute personne qui possède le lien, le code de transfert ou le QR code</strong> peut
          voir le nom et la taille de chaque fichier et le télécharger sans
          compte. Vous pouvez révoquer le lien sur la page{" "}
          <TransferLink>Transfert</TransferLink>.
        </p>
      </>
    ),
  },
  {
    id: "conservation",
    title: "Durées de conservation",
    icon: Clock3,
    content: (
      <>
        <p>
          Le lien, le code de transfert et le QR code expirent{" "}
          <strong>{lifetimeHours}&nbsp;heures après la fin de l’envoi</strong>.
          Un envoi inachevé expire {lifetimeHours}&nbsp;heures après son
          démarrage.
        </p>
        <p>
          Toutes les cinq minutes, Fugace lance la suppression des fichiers et
          des informations des transferts expirés. Une révocation déclenche
          aussi cette suppression. En cas d’échec, Fugace réessaie
          automatiquement.
        </p>
        <p>
          Pour calculer les quotas, Fugace conserve séparément le volume de
          chaque envoi et l’identifiant du compte. Chaque heure, Fugace supprime
          par lots les enregistrements de plus de{" "}
          <strong>24&nbsp;heures</strong>.
        </p>
        <p>
          Les informations de votre profil sont conservées tant que votre compte
          existe. Sa suppression ferme vos sessions. Les liens que vous n’avez
          pas révoqués restent valables jusqu’à leur expiration.
        </p>
      </>
    ),
  },
  {
    id: "prestataires",
    title: "Prestataires",
    icon: Server,
    content: <PrivacyProviders />,
  },
  {
    id: "cookies",
    title: "Cookies et préférences",
    icon: Cookie,
    content: (
      <p>
        Des cookies maintiennent votre session ouverte. Le navigateur
        synchronise les changements de session entre vos onglets et mémorise
        votre position de lecture quand vous revenez sur une page. Il conserve
        aussi votre choix de thème dans son stockage local. Vous pouvez le
        modifier dans les{" "}
        <Link to="/settings" search={{ section: "appearance" }}>
          paramètres d’apparence
        </Link>
        .
      </p>
    ),
  },
  {
    id: "droits",
    title: "Vos droits",
    icon: ShieldCheck,
    content: (
      <>
        <p>
          Dans votre <Link to="/settings">profil</Link>, vous pouvez corriger
          vos informations ou supprimer votre compte. Si votre abonnement se
          renouvelle automatiquement, résiliez-le d’abord depuis la page{" "}
          <Link to="/pricing">Tarifs</Link>.
        </p>
        <p>
          Selon la réglementation applicable, vous pouvez demander à
          l’exploitant de Fugace l’accès à vos données, leur rectification, leur
          effacement ou leur portabilité. Vous pouvez aussi demander la
          limitation de leur traitement ou vous opposer à certains usages.
        </p>
        <p>
          Vous pouvez adresser une réclamation à l’autorité de protection des
          données compétente. En France, vous pouvez{" "}
          <a href="https://www.cnil.fr/fr/plaintes">saisir la CNIL</a>.
        </p>
      </>
    ),
  },
];

function PrivacyPage() {
  return (
    <LegalPage
      title="Politique de"
      accent="confidentialité"
      description={description}
      sections={sections}
      relatedTo="/terms"
    />
  );
}
