import { isShareToken } from "@private-cloud/backend/shared/transfers";
import { useNavigate } from "@tanstack/react-router";
import { useLayoutEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import { CardContent, CardDescription, CardTitle } from "@/components/ui/card";
import { useExpired } from "@/hooks/use-expired";
import { transferError } from "@/lib/transfer-format";
import { ReceiveCodeForm } from "./receive-code-form";
import { ReceivedAttachments } from "./received-attachments";
import { useOpenTransfer, type OpenTransfer } from "./use-open-transfer";

type View =
  | { kind: "loading" }
  | { kind: "entry"; token: string }
  | { kind: "error"; message: string }
  | ({ kind: "ready"; token: string } & OpenTransfer);

export function ReceiveTransfer() {
  const navigate = useNavigate();
  const open = useOpenTransfer();
  const [view, setView] = useState<View>({ kind: "loading" });
  const [retry, setRetry] = useState(0);
  const expired = useExpired(view.kind === "ready" ? view.localDeadline : undefined);

  // Only a direct link or a history change needs an initial lookup.
  useLayoutEffect(() => {
    let request = 0;
    async function load() {
      const current = ++request;
      const token = window.location.hash.slice(1);
      if (!isShareToken(token)) {
        setView({ kind: "entry", token });
        return;
      }

      setView({ kind: "loading" });
      try {
        const result = await open(token);
        if (current !== request) return;
        setView(result ? { kind: "ready", token, ...result } : { kind: "entry", token });
      } catch (error) {
        if (current === request) {
          setView({ kind: "error", message: transferError(error, "Vérifiez votre connexion, puis réessayez.") });
        }
      }
    }
    void load();
    window.addEventListener("hashchange", load);
    return () => {
      request += 1;
      window.removeEventListener("hashchange", load);
    };
  }, [open, retry]);

  if (view.kind === "loading") {
    return <p role="status" className="p-6 text-center text-sm">Ouverture du transfert…</p>;
  }

  if (view.kind === "entry" || (view.kind === "ready" && expired)) {
    return (
      <ReceiveCodeForm
        key={view.token}
        token={view.token}
        onOpen={(token, result) => {
          setView({ kind: "ready", token, ...result });
          void navigate({ hash: token, search: true, resetScroll: false });
        }}
      />
    );
  }

  return (
    <>
      {view.kind === "ready" ? (
        <ReceivedAttachments
          key={view.token}
          token={view.token}
          transfer={view.transfer}
          onUnavailable={() => setView({ kind: "entry", token: view.token })}
        />
      ) : (
        <CardContent className="space-y-3 pt-6 text-center">
          <CardTitle>Impossible d’ouvrir le transfert</CardTitle>
          <CardDescription>{view.message}</CardDescription>
          <Button type="button" variant="outline" onClick={() => setRetry((value) => value + 1)}>
            Réessayer
          </Button>
        </CardContent>
      )}
      <Button
        type="button"
        variant="outline"
        className="mb-5 self-center rounded-full"
        onClick={() => { window.location.hash = ""; }}
      >
        Saisir un autre code
      </Button>
    </>
  );
}
