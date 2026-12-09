import { createFileRoute } from "@tanstack/react-router";

import { ReceiveTransferPage } from "@/components/transfers/receive-transfer-page";

export const Route = createFileRoute("/t")({
  head: () => ({ meta: [{ title: "Recevoir des fichiers — Private Cloud" }, { name: "robots", content: "noindex" }] }),
  headers: () => ({ "Cache-Control": "no-store", "Referrer-Policy": "no-referrer" }),
  component: ReceiveTransferPage,
});
