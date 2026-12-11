import { useForm } from "@tanstack/react-form";
import { Send } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import z from "zod";

import { Button } from "@/components/ui/button";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { authClient } from "@/lib/auth-client";
import { signInCallback, type AuthNext } from "@/lib/auth-destination";
import { BackToSignIn } from "./auth-layout";
import { AuthScreen } from "./auth-screen";

export function EmailLinkForm({ kind, next }: { kind: "reset" | "verify"; next?: AuthNext }) {
  const [sent, setSent] = useState(false);
  const resetting = kind === "reset";
  const form = useForm({
    defaultValues: { email: "" },
    validators: {
      onSubmit: z.object({
        email: z.email("Saisissez une adresse e-mail valide."),
      }),
    },
    onSubmit: async ({ value }) => {
      const { email } = value;
      const { error } = resetting
        ? await authClient.requestPasswordReset({
            email,
            redirectTo: "/reset-password",
          })
        : await authClient.sendVerificationEmail({
            email,
            callbackURL: signInCallback(next),
          });
      if (error) toast.error("Impossible d’envoyer le lien. Réessayez.");
      else setSent(true);
    },
  });

  if (sent) {
    return (
      <AuthScreen
        title="Vérifiez votre boîte mail"
        description="Si un compte est associé à cette adresse, vous recevrez un e-mail avec votre lien."
      >
        <BackToSignIn next={next} />
      </AuthScreen>
    );
  }

  return (
    <AuthScreen
      title={resetting ? "Mot de passe oublié" : "Vérifier votre adresse"}
      description={
        resetting
          ? "Recevez un lien pour choisir un nouveau mot de passe."
          : "Recevez un nouveau lien de vérification par e-mail."
      }
    >
      <form
        className="space-y-4"
        method="post"
        onSubmit={(event) => {
          event.preventDefault();
          void form.handleSubmit();
        }}
      >
        <form.Field name="email">
          {(field) => {
            const error = field.state.meta.errors[0]?.message;
            return (
              <FormField id="email" label="Adresse e-mail" hideLabel error={error}>
                <Input
                  id="email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  placeholder="Adresse e-mail"
                  aria-invalid={Boolean(error)}
                  aria-describedby={error ? "email-error" : undefined}
                  required
                  value={field.state.value}
                  onBlur={field.handleBlur}
                  onChange={(event) => field.handleChange(event.target.value)}
                />
              </FormField>
            );
          }}
        </form.Field>
        <form.Subscribe>
          {(state) => (
            <Button
              type="submit"
              size="lg"
              className="w-full rounded-full"
              disabled={!state.canSubmit || state.isSubmitting}
            >
              <Send aria-hidden="true" />{" "}
              {state.isSubmitting ? "Envoi…" : "Envoyer le lien"}
            </Button>
          )}
        </form.Subscribe>
      </form>
      <div className="mt-4 flex justify-center">
        <BackToSignIn next={next} />
      </div>
    </AuthScreen>
  );
}
