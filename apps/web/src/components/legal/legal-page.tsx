import { env } from "@private-cloud/env/web";
import type { ReactNode } from "react";

import { PageHeading } from "@/components/page-heading";

export function LegalSection({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <section className="space-y-2.5 px-5 py-5 sm:px-7 sm:py-6">
      <h2 className="text-lg font-semibold tracking-tight">{title}</h2>
      <div className="space-y-2.5 text-sm leading-relaxed text-muted-foreground sm:text-[0.94rem]">
        {children}
      </div>
    </section>
  );
}

export function LegalPage({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: ReactNode;
}) {
  const operator = env.VITE_LEGAL_OPERATOR;
  const contactEmail = env.VITE_LEGAL_CONTACT_EMAIL;

  return (
    <main className="site-container py-9 sm:py-14">
      <article className="mx-auto max-w-3xl">
        <PageHeading title={title} description={description} />
        <div className="mt-7 divide-y rounded-2xl border bg-card sm:mt-9">
          {children}
          <LegalSection title="Exploitant et contact">
            {operator && <p>Private Cloud est exploité par {operator}.</p>}
            {contactEmail && (
              <p>
                Pour une question ou une demande relative à vos données, écrivez
                à{" "}
                <a
                  href={`mailto:${contactEmail}`}
                  className="rounded-sm font-medium break-all text-primary underline-offset-4 hover:underline"
                >
                  {contactEmail}
                </a>
                .
              </p>
            )}
            {(!operator || !contactEmail) && (
              <p>
                Les coordonnées de l’exploitant restent à renseigner pour cette
                instance.
              </p>
            )}
          </LegalSection>
        </div>
      </article>
    </main>
  );
}
