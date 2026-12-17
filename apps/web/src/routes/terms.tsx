import { transferPlans } from "@private-cloud/backend/shared/plans";
import { MAX_TRANSFER_DOWNLOADS, TRANSFER_LIFETIME_MS } from "@private-cloud/backend/shared/transfers";
import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowLeftRight,
  CreditCard,
  Files,
  Gauge,
  Link2,
  UserRound,
} from "lucide-react";

import { LegalPage, type LegalSection } from "@/components/legal/legal-page";
import { TransferLink } from "@/components/transfers/transfer-link";
import { publicPageHead } from "@/lib/seo/head";
import { publicPages } from "@/lib/seo/pages";
import { formatFileSize } from "@/lib/transfer-format";

export const Route = createFileRoute("/terms")({
  head: publicPageHead,
  component: TermsPage,
});

const { maxBytes, maxFiles } = transferPlans.free.limits;
const sections: LegalSection[] = [
  {
    id: "envoi",
    title: "Envoi et réception",
    icon: ArrowLeftRight,
    content: (
      <>
        <p>
          Pour envoyer des fichiers, connectez-vous à votre compte Fugace. Une
          fois l’envoi terminé, vous obtenez un lien, un code de transfert et un QR code valables
          pendant{" "}
          <strong>{TRANSFER_LIFETIME_MS / 3_600_000}&nbsp;heures</strong>.
        </p>
        <p>
          Le destinataire télécharge les fichiers <strong>sans compte</strong>,
          un par un ou dans une archive ZIP. Gardez les originaux pour pouvoir
          les renvoyer après l’expiration du lien.
        </p>
      </>
    ),
  },
  {
    id: "partage",
    title: "Accès et révocation",
    icon: Link2,
    content: (
      <>
        <p>
          Toute personne qui dispose du lien, du code de transfert ou du QR code peut accéder aux
          fichiers. Si votre destinataire transmet le lien à quelqu’un d’autre,
          cette personne aura le même accès.
        </p>
        <p>
          Chaque transfert autorise <strong>{MAX_TRANSFER_DOWNLOADS} téléchargements au total</strong>,
          tous destinataires et modes d’accès confondus. L’ouverture du lien est libre.
          Chaque fichier demandé séparément compte pour un téléchargement, tout comme
          l’archive ZIP complète. Un téléchargement autorisé reste décompté même
          en cas d’interruption.
        </p>
        <p>
          Pour arrêter le partage, ouvrez les transferts actifs sur la page{" "}
          <TransferLink>Transfert</TransferLink> et choisissez «&nbsp;Révoquer
          le lien&nbsp;». Le lien, le code de transfert et le QR code cessent de fonctionner. Les
          destinataires conservent les copies déjà téléchargées.
        </p>
      </>
    ),
  },
  {
    id: "limites",
    title: "Limites d’envoi",
    icon: Gauge,
    content: (
      <>
        <p>
          Avec l’offre gratuite, chaque transfert peut contenir jusqu’à{" "}
          <strong>{maxFiles}&nbsp;fichiers</strong> pour un total de{" "}
          <strong className="whitespace-nowrap">
            {formatFileSize(maxBytes)}
          </strong>
          . La page <Link to="/pricing">Tarifs</Link> détaille les plafonds de
          chaque offre.
        </p>
        <p>
          Votre quota dépend du nombre d’envois et de leur volume sur les
          24&nbsp;dernières heures. Chaque transfert est décompté dès sa
          création, même si vous l’annulez ou révoquez le lien ensuite.
        </p>
      </>
    ),
  },
  {
    id: "contenus",
    title: "Contenus autorisés",
    icon: Files,
    content: (
      <p>
        Envoyez uniquement des fichiers que vous avez le droit de partager.
        Respectez les droits d’auteur et la vie privée des personnes concernées.
        Il est interdit d’utiliser Fugace pour diffuser des contenus illicites
        ou des logiciels malveillants.
      </p>
    ),
  },
  {
    id: "abonnements",
    title: "Abonnements",
    icon: CreditCard,
    content: (
      <>
        <p>
          Les offres Plus et Pro augmentent les limites d’envoi. Le prix et la
          fréquence de facturation sont indiqués avant le paiement sur Polar.
          Avec la formule annuelle, vous payez l’année en une seule fois.
        </p>
        <p>
          L’abonnement se renouvelle chaque mois ou chaque année jusqu’à sa
          résiliation. Sur la page <Link to="/pricing">Tarifs</Link>, choisissez
          «&nbsp;Gérer sur Polar&nbsp;» pour consulter vos factures, changer
          d’offre ou arrêter le renouvellement.
        </p>
      </>
    ),
  },
  {
    id: "compte",
    title: "Gestion du compte",
    icon: UserRound,
    content: (
      <>
        <p>
          Gardez vos identifiants confidentiels. Si vous ne reconnaissez pas un
          appareil, déconnectez-le dans les{" "}
          <Link to="/settings" search={{ section: "security" }}>
            paramètres de sécurité
          </Link>
          .
        </p>
        <p>
          Si le renouvellement automatique est actif, vous devez résilier votre
          abonnement avant de supprimer votre compte. Pensez aussi à révoquer
          vos liens actifs. Dans votre <Link to="/settings">profil</Link>,
          choisissez ensuite «&nbsp;Supprimer le compte&nbsp;». Cette action est
          définitive.
        </p>
      </>
    ),
  },
];

function TermsPage() {
  return (
    <LegalPage
      title="Conditions"
      accent="d’utilisation"
      description={publicPages["/terms"].description}
      sections={sections}
      relatedTo="/privacy"
    />
  );
}
