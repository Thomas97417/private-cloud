import { Link, createFileRoute } from "@tanstack/react-router";
import { ArrowDownUp, ArrowUpRight, Clock, Laptop, QrCode, Smartphone } from "lucide-react";

import { buttonVariants } from "@/components/ui/button";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Private Cloud — Transférer des fichiers" },
      { name: "description", content: "Transférez vos fichiers d’un appareil à l’autre par lien ou QR code." },
    ],
  }),
  component: HomePage,
});

function HomePage() {
  return (
    <main lang="fr" className="mx-auto w-full max-w-5xl px-5 py-12 sm:px-8 sm:py-20">
      <section className="grid items-center gap-10 md:grid-cols-[1.25fr_1fr]">
        <div className="space-y-6">
          <h1 className="max-w-[13ch] text-4xl font-semibold leading-[1.05] tracking-tight sm:text-6xl">
            Vos fichiers, d’un appareil à l’autre.
          </h1>
          <p className="max-w-md leading-relaxed text-muted-foreground">
            Envoyez jusqu’à 1 Go de fichiers. Sur l’autre appareil, ouvrez le lien ou scannez le QR code pour les récupérer sans compte.
          </p>
          <Link to="/upload" className={buttonVariants({ size: "lg" })}>
            Envoyer des fichiers <ArrowUpRight aria-hidden="true" />
          </Link>
        </div>

        <div
          aria-hidden="true"
          className="flex aspect-[4/3] items-center justify-center gap-3 rounded-3xl border bg-[radial-gradient(ellipse_at_center,var(--accent),var(--card))] p-5 sm:gap-4"
        >
          <div className="grid size-16 place-items-center rounded-2xl border bg-card shadow-sm sm:size-20">
            <Laptop className="size-8 sm:size-10" strokeWidth={1.5} />
          </div>
          <div className="grid size-10 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground">
            <ArrowDownUp className="size-4 rotate-90" />
          </div>
          <div className="grid size-16 place-items-center rounded-2xl border bg-card shadow-sm sm:size-20">
            <Smartphone className="size-8 sm:size-10" strokeWidth={1.5} />
          </div>
        </div>
      </section>

      <ul className="mt-10 grid gap-4 border-t pt-6 text-sm sm:mt-14 sm:grid-cols-2 sm:gap-6">
        <li className="flex items-start gap-3">
          <QrCode aria-hidden="true" className="mt-0.5 size-5 shrink-0" />
          <div>
            <p className="font-medium">Lien à partager ou QR code à scanner</p>
            <p className="mt-1 text-muted-foreground">Le téléchargement se fait dans le navigateur.</p>
          </div>
        </li>
        <li className="flex items-start gap-3">
          <Clock aria-hidden="true" className="mt-0.5 size-5 shrink-0" />
          <div>
            <p className="font-medium">Disponible pendant deux heures</p>
            <p className="mt-1 text-muted-foreground">Les fichiers sont automatiquement supprimés après expiration.</p>
          </div>
        </li>
      </ul>
    </main>
  );
}
