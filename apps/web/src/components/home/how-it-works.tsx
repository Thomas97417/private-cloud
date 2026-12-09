import { ArrowDownToLine, FileUp, QrCode } from "lucide-react";

const steps = [
  {
    icon: FileUp,
    title: "Ajoutez vos fichiers",
    description:
      "Connectez-vous, puis choisissez les fichiers à envoyer ou déposez-les dans la zone de transfert.",
  },
  {
    icon: QrCode,
    title: "Partagez le lien",
    description:
      "Copiez le lien à envoyer à votre destinataire ou affichez le QR code sur votre écran.",
  },
  {
    icon: ArrowDownToLine,
    title: "Récupérez les fichiers",
    description:
      "Ouvrez le lien sur l’autre appareil et téléchargez les fichiers avant l’expiration du transfert.",
  },
];

export function HowItWorks() {
  return (
    <section
      id="fonctionnement"
      aria-labelledby="how-title"
      className="border-t bg-card/60 py-11 sm:py-16"
    >
      <div className="site-container">
        <h2
          id="how-title"
          className="mb-6 text-3xl font-semibold tracking-[-0.048em] sm:mb-8 sm:text-4xl"
        >
          Un transfert en trois étapes
        </h2>
        <ol className="grid gap-3 sm:grid-cols-3 sm:gap-4 lg:gap-5">
          {steps.map(({ icon: Icon, title, description }) => (
            <li key={title} className="rounded-2xl border bg-card p-5 sm:p-6">
              <Icon
                aria-hidden="true"
                className="mb-5 size-6 text-primary"
                strokeWidth={1.65}
              />
              <h3 className="font-semibold tracking-tight">{title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                {description}
              </p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
