import { createFileRoute } from "@tanstack/react-router";

import { HomePage } from "@/components/home/home-page";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Private Cloud — Transférer des fichiers" },
      {
        name: "description",
        content:
          "Transférez vos fichiers d’un appareil à l’autre par lien ou QR code.",
      },
    ],
  }),
  component: HomePage,
});
