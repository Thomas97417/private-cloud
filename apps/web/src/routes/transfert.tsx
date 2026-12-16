import { createFileRoute } from "@tanstack/react-router";

import { TransferPage } from "@/components/transfers/transfer-page";

export const Route = createFileRoute("/transfert")({
  validateSearch: (search): { mode?: "recevoir" } => ({
    mode: search.mode === "recevoir" ? "recevoir" : undefined,
  }),
  head: () => ({ meta: [{ title: "Transfert — Fugace" }] }),
  headers: () => ({ "Cache-Control": "no-store", "Referrer-Policy": "no-referrer" }),
  component: TransferRoute,
});

function TransferRoute() {
  const { mode } = Route.useSearch();
  const navigate = Route.useNavigate();

  return (
    <TransferPage
      mode={mode ?? "envoyer"}
      onModeChange={(next) => {
        void navigate({
          search: next === "recevoir" ? { mode: next } : {},
          hash: "",
          replace: true,
          resetScroll: false,
        });
      }}
    />
  );
}
