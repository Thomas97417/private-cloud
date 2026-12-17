import { transferPlans } from "@private-cloud/backend/shared/plans";
import { TRANSFER_LIFETIME_MS } from "@private-cloud/backend/shared/transfers";

import type { FileRoutesByFullPath } from "@/routeTree.gen";
import { formatFileSize } from "../transfer-format";

// Only these routes have canonical URLs and appear in the sitemap.
export const publicPages = {
  "/": {
    title: "Transfert de fichiers par lien, code ou QR code — Fugace",
    description: `Partagez gratuitement jusqu’à ${formatFileSize(transferPlans.free.limits.maxBytes)} de fichiers via un lien, un code ou un QR code. Votre destinataire a ${TRANSFER_LIFETIME_MS / 3_600_000} heures pour les télécharger sans compte.`,
  },
  "/pricing": {
    title: "Tarifs et limites de transfert de fichiers — Fugace",
    description:
      "Comparez les offres Gratuit, Plus et Pro de Fugace selon la taille de vos fichiers, le nombre de transferts par jour et la fréquence de facturation.",
  },
  "/terms": {
    title: "Conditions d’utilisation — Fugace",
    description:
      "Les règles de partage de fichiers sur Fugace, les limites d’envoi et les conditions d’abonnement.",
  },
  "/privacy": {
    title: "Politique de confidentialité — Fugace",
    description:
      "Comment Fugace utilise vos données, qui peut accéder à vos fichiers et comment exercer vos droits.",
  },
} satisfies Partial<
  Record<keyof FileRoutesByFullPath, { title: string; description: string }>
>;

export type PublicPath = keyof typeof publicPages;
