const providers = {
  Convex:
    "Héberge les données de compte, de session et d’abonnement ainsi que les informations sur les transferts.",
  "Cloudflare R2": "Stocke les fichiers envoyés.",
  Sentry:
    "Aide à diagnostiquer les pannes à partir de l’opération concernée, du type d’erreur et de la version de l’application. Sentry peut estimer le pays et la région de connexion. Fugace exclut des rapports les noms de fichiers, les codes de transfert et les adresses e-mail.",
  Resend:
    "Envoie les e-mails de vérification et de réinitialisation du mot de passe.",
  "Google et GitHub":
    "Confirment votre identité si vous choisissez de vous connecter avec l’un de ces services.",
  Polar:
    "Reçoit votre identifiant de compte et votre adresse e-mail dès le début de la souscription pour gérer le paiement et la facturation.",
};

export function PrivacyProviders() {
  return (
    <dl className="divide-y">
      {Object.entries(providers).map(([name, role]) => (
        <div
          key={name}
          className="grid gap-1 py-3 first:pt-0 last:pb-0 sm:grid-cols-[9rem_1fr] sm:gap-4"
        >
          <dt>{name}</dt>
          <dd>{role}</dd>
        </div>
      ))}
    </dl>
  );
}
