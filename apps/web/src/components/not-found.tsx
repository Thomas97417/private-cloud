import { FileQuestion } from "lucide-react";

import { ErrorScreen } from "./errors/error-screen";

export default function NotFound() {
  return (
    <ErrorScreen
      status="Erreur 404"
      title="Page"
      accent="introuvable."
      description="Vérifiez l’adresse saisie. La page a peut-être été déplacée."
      icon={FileQuestion}
    />
  );
}
