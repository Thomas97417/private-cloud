import { Accordion } from "@base-ui/react/accordion";
import { transferPlans } from "@private-cloud/backend/shared/plans";
import { MAX_TRANSFER_DOWNLOADS, TRANSFER_LIFETIME_MS } from "@private-cloud/backend/shared/transfers";
import { Link } from "@tanstack/react-router";
import { Minus, Plus } from "lucide-react";

import { formatFileSize } from "@/lib/transfer-format";

const free = transferPlans.free.limits;
const questions = [
  {
    id: "pourquoi",
    question: "Pourquoi utiliser Fugace ?",
    answer:
      "Avec Fugace, vous partagez vos fichiers en quelques gestes, même quand une pièce jointe est trop volumineuse ou que les appareils utilisent des outils de transfert différents. Déposez-les, puis envoyez le lien, dictez le code ou faites scanner le QR code. Le destinataire les télécharge directement dans son navigateur.",
  },
  {
    id: "compte",
    question: "Faut-il un compte pour envoyer ou recevoir ?",
    answer:
      "Connectez-vous pour envoyer vos fichiers. Votre destinataire les télécharge sans compte via le lien, le code de transfert ou le QR code.",
  },
  {
    id: "code",
    question: "Où saisir un code de transfert ?",
    answer: (
      <>
        Sur la page Transfert, choisissez{" "}
        <Link to="/transfert" search={{ mode: "recevoir" }} className="font-semibold underline underline-offset-4">
          Recevoir
        </Link>
        , puis saisissez les quatre groupes de quatre caractères. Les tirets sont
        facultatifs et les majuscules comme les minuscules sont acceptées.
      </>
    ),
  },
  {
    id: "validite",
    question: "Combien de temps le lien reste-t-il valide ?",
    answer: `Le lien, le code de transfert et le QR code restent valables pendant ${TRANSFER_LIFETIME_MS / 3_600_000} heures après la fin de l’envoi. Passé ce délai, renvoyez les fichiers pour obtenir un nouveau lien.`,
  },
  {
    id: "limites",
    question: "Quelles sont les limites d’un transfert ?",
    answer: (
      <>
        L’offre gratuite permet d’envoyer jusqu’à {free.maxFiles} fichiers
        par transfert, pour un total de {formatFileSize(free.maxBytes)}.
        Sur 24 heures glissantes, vous disposez de {free.dailyTransfers} transferts
        et de {formatFileSize(free.dailyBytes)} au total. Les{" "}
        <Link
          to="/pricing"
          className="rounded-sm font-semibold underline underline-offset-4 focus-visible:outline-current"
        >
          offres Plus et Pro
        </Link>{" "}
        permettent d’envoyer des fichiers plus volumineux.
      </>
    ),
  },
  {
    id: "acces",
    question: "Qui peut télécharger mes fichiers ?",
    answer: `Toute personne qui dispose du lien, du code ou du QR code peut télécharger les fichiers. Les destinataires se partagent ${MAX_TRANSFER_DOWNLOADS} téléchargements par transfert. Ouvrir le lien ne compte pas. Télécharger un fichier ou l’archive ZIP complète compte pour un téléchargement.`,
  },
  {
    id: "revocation",
    question: "Puis-je désactiver un lien déjà partagé ?",
    answer:
      "Oui. Dans l’onglet « Envoyer » de la page Transfert, ouvrez la liste « Transferts actifs » et choisissez « Révoquer le lien ». Le lien, le code de transfert et le QR code cessent de donner accès aux fichiers.",
  },
] as const;

export function HomeFaq() {
  return (
    <section id="faq" aria-labelledby="faq-title" className="site-container mt-24 sm:mt-28 lg:mt-36">
      <div className="grid items-start gap-8 border-t pt-12 sm:gap-10 sm:pt-16 md:grid-cols-[minmax(0,0.85fr)_minmax(0,1.55fr)] lg:gap-18 lg:pt-20 xl:gap-24">
        <h2
          id="faq-title"
          className="text-[clamp(2.65rem,5.65vw,5.15rem)] leading-[0.97] font-semibold tracking-[-0.065em]"
        >
          Questions{" "}
          <em className="block font-serif text-[1.14em] leading-[0.9] font-normal tracking-[-0.04em] text-primary">
            fréquentes.
          </em>
        </h2>

        <Accordion.Root defaultValue={[questions[0].id]} className="grid min-w-0 gap-4 lg:gap-5">
          {questions.map(({ id, question, answer }) => (
            <Accordion.Item key={id} value={id}>
              <Accordion.Header className="w-[95%] sm:w-[85%]">
                <Accordion.Trigger className="group flex w-full cursor-pointer items-center gap-2 rounded-[1.4rem] text-left focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring sm:gap-3">
                  <span className="flex min-h-13 flex-1 items-center rounded-[1.4rem] rounded-bl-md border border-primary/10 bg-accent/65 px-4 py-3 text-sm leading-snug font-medium motion-safe:transition-colors group-hover:bg-accent group-data-[panel-open]:bg-secondary sm:min-h-14 sm:px-5 sm:text-base">
                    {question}
                  </span>
                  <span
                    aria-hidden="true"
                    className="grid size-9 shrink-0 place-items-center rounded-full border border-primary/20 bg-card text-primary motion-safe:transition-colors group-hover:border-primary/40 group-data-[panel-open]:border-primary group-data-[panel-open]:bg-primary group-data-[panel-open]:text-primary-foreground sm:size-10"
                  >
                    <Plus className="size-4 group-data-[panel-open]:hidden" />
                    <Minus className="hidden size-4 group-data-[panel-open]:block" />
                  </span>
                </Accordion.Trigger>
              </Accordion.Header>
              <Accordion.Panel keepMounted className="h-(--accordion-panel-height) overflow-hidden motion-safe:transition-[height,opacity] motion-safe:duration-200 data-ending-style:h-0 data-ending-style:opacity-0 data-starting-style:h-0 data-starting-style:opacity-0">
                <div className="pt-3">
                  <p className="ml-auto w-[92%] rounded-[1.4rem] rounded-br-md bg-primary px-4 py-3.5 text-sm leading-relaxed text-pretty text-primary-foreground sm:w-[80%] sm:px-5 sm:py-4 sm:text-base">
                    {answer}
                  </p>
                </div>
              </Accordion.Panel>
            </Accordion.Item>
          ))}
        </Accordion.Root>
      </div>
    </section>
  );
}
