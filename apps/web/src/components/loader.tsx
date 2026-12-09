import { Loader2 } from "lucide-react";

export default function Loader() {
  return (
    <div role="status" className="grid place-items-center py-16 text-primary">
      <Loader2
        aria-hidden="true"
        className="size-6 animate-spin motion-reduce:animate-none"
      />
      <span className="sr-only">Chargement…</span>
    </div>
  );
}
