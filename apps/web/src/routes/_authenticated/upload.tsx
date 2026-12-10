import { createFileRoute } from "@tanstack/react-router";

import { UploadTransferPage } from "@/components/transfers/upload-transfer-page";

export const Route = createFileRoute("/_authenticated/upload")({
  head: () => ({ meta: [{ title: "Envoyer des fichiers — Private Cloud" }] }),
  component: UploadTransferPage,
});
