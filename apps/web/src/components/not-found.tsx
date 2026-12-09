import { Link } from "@tanstack/react-router";
import { ArrowLeft, FileQuestion } from "lucide-react";

import { PageHeading } from "./page-heading";
import { buttonVariants } from "./ui/button";

export default function NotFound() {
  return (
    <main className="site-container flex flex-col items-center gap-5 py-16 text-center sm:py-24">
      <span className="grid size-14 place-items-center rounded-xl bg-accent text-accent-foreground">
        <FileQuestion aria-hidden="true" className="size-6" />
      </span>
      <PageHeading
        title="Page introuvable"
        description="Vérifiez l’adresse ou revenez à l’accueil."
      />
      <Link to="/" className={buttonVariants({ variant: "outline" })}>
        <ArrowLeft aria-hidden="true" /> Retour à l’accueil
      </Link>
    </main>
  );
}
