import { createFileRoute, redirect } from "@tanstack/react-router";

import { UploadTransferPage } from "@/components/transfers/upload-transfer-page";

export const Route = createFileRoute("/upload")({
  head: () => ({ meta: [{ title: "Envoyer des fichiers — Private Cloud" }] }),
  beforeLoad: ({ context }) => {
    if (!context.isAuthenticated) {
      throw redirect({ to: "/sign-in", search: { next: "upload" } });
    }
  },
  component: UploadTransferPage,
});
