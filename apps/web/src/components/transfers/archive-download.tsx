import { Archive } from "lucide-react";
import { useId, useState } from "react";

import { Button } from "@/components/ui/button";

interface ArchiveDownloadProps {
  token: string;
  onUnavailable: () => void;
  onError: (message: string) => void;
}

export function ArchiveDownload({
  token,
  onUnavailable,
  onError,
}: ArchiveDownloadProps) {
  const target = useId();
  const [requested, setRequested] = useState(false);

  return (
    <form
      action="/api/transfers/archive"
      method="post"
      target={target}
      onSubmit={(event) => {
        if (window.location.hash !== `#${token}`) {
          event.preventDefault();
          return;
        }
        onError("");
        setRequested(true);
      }}
    >
      <input type="hidden" name="token" value={token} />
      <Button
        type="submit"
        size="lg"
        className="w-full justify-between rounded-xl sm:w-auto"
      >
        <span className="flex items-center gap-2">
          <Archive aria-hidden="true" />
          Tout télécharger
        </span>
        <span className="rounded-md bg-primary-foreground/10 px-1.5 py-0.5 text-[0.65rem] font-bold tracking-wide">
          ZIP
        </span>
      </Button>
      <p role="status" className="sr-only">
        {requested ? "Téléchargement de l’archive demandé." : ""}
      </p>
      <iframe
        name={target}
        title="Téléchargement du lot"
        sandbox="allow-same-origin allow-downloads"
        hidden
        onLoad={(event) => {
          const result = event.currentTarget.contentDocument;
          if (
            window.location.hash !== `#${token}` ||
            !result ||
            result.URL === "about:blank"
          ) {
            return;
          }
          setRequested(false);
          if (result.querySelector('[data-archive-error="unavailable"]')) {
            onUnavailable();
          } else {
            onError("Impossible de télécharger le lot. Réessayez.");
          }
        }}
      />
    </form>
  );
}
