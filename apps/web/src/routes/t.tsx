import { createFileRoute } from "@tanstack/react-router";

import { ReceiveTransferPage } from "@/components/transfers/receive-transfer-page";
import { privatePageHeaders } from "@/lib/seo/robots";

export const Route = createFileRoute("/t")({
  head: () => ({ meta: [{ title: "Recevoir des fichiers — Fugace" }] }),
  headers: privatePageHeaders,
  component: ReceiveTransferPage,
});
