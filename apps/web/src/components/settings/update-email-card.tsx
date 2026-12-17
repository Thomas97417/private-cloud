import { useForm } from "@tanstack/react-form";
import { useState } from "react";
import z from "zod";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { authClient } from "@/lib/auth-client";
import { notify } from "@/lib/notify";
import { SettingRow } from "./settings-card";

export default function UpdateEmailCard({
  email,
  hasPassword,
}: {
  email: string;
  hasPassword: boolean | undefined;
}) {
  const [pendingEmail, setPendingEmail] = useState<string>();
  const form = useForm({
    defaultValues: { newEmail: email },
    validators: {
      onSubmit: z.object({
        newEmail: z.email("Saisissez une adresse e-mail valide."),
      }),
    },
    onSubmit: async ({ value }) => {
      const { error } = await authClient.changeEmail({
        newEmail: value.newEmail,
        callbackURL: "/settings",
      });
      if (error) {
        notify.error(
          "Adresse e-mail inchangée",
          error.status === 422 ? "Cette adresse est déjà utilisée." : undefined,
        );
        return;
      }
      setPendingEmail(value.newEmail);
      form.reset({ newEmail: email });
      notify.success("Demande de changement enregistrée");
    },
  });

  return (
    <SettingRow
      title="Adresse e-mail"
      description="Adresse utilisée pour vous connecter à Fugace."
    >
      {hasPassword === undefined ? (
        <div role="status">
          <span className="sr-only">Chargement du mode de connexion…</span>
          <Skeleton className="h-11 w-full" />
        </div>
      ) : hasPassword ? (
        <form
          className="space-y-3"
          onSubmit={(event) => {
            event.preventDefault();
            void form.handleSubmit();
          }}
        >
          <form.Field name="newEmail">
            {(field) => {
              const error = field.state.meta.errors[0]?.message;
              return (
                <div>
                  <Input
                    type="email"
                    name="newEmail"
                    aria-label="Adresse e-mail"
                    aria-invalid={Boolean(error)}
                    aria-describedby={error ? "email-error" : undefined}
                    autoComplete="email"
                    required
                    value={field.state.value}
                    onBlur={field.handleBlur}
                    onChange={(event) => field.handleChange(event.target.value)}
                  />
                  {error && (
                    <p
                      id="email-error"
                      role="alert"
                      className="mt-2 text-sm text-destructive"
                    >
                      {error}
                    </p>
                  )}
                </div>
              );
            }}
          </form.Field>
          {pendingEmail && pendingEmail !== email && (
            <p
              role="status"
              className="text-sm break-words text-accent-foreground"
            >
              Si cette adresse est disponible, confirmez le changement depuis {email},
              puis vérifiez {pendingEmail}.
            </p>
          )}
          <form.Subscribe>
            {(state) => (
              <Button
                type="submit"
                size="sm"
                disabled={
                  state.values.newEmail.toLowerCase() === email.toLowerCase() ||
                  !state.canSubmit ||
                  state.isSubmitting
                }
              >
                {state.isSubmitting ? "Envoi…" : "Modifier l’adresse"}
              </Button>
            )}
          </form.Subscribe>
        </form>
      ) : (
        <div className="rounded-lg bg-muted/65 p-3.5">
          <p className="text-sm font-medium break-words">{email}</p>
          <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
            Cette adresse est gérée par votre fournisseur de connexion.
          </p>
        </div>
      )}
    </SettingRow>
  );
}
