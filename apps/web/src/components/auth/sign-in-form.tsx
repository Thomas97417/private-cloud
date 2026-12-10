import { useForm } from "@tanstack/react-form";
import { Link } from "@tanstack/react-router";
import { ArrowUpRight } from "lucide-react";
import { toast } from "sonner";
import z from "zod";

import { Button } from "@/components/ui/button";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import PasswordInput from "@/components/ui/password-input";
import { authClient } from "@/lib/auth-client";
import { authDestination, type AuthNext } from "@/lib/auth-destination";
import { AuthLayout, authLinkClass } from "./auth-layout";
import { SocialLoginButtons } from "./social-login-buttons";

export default function SignInForm({ next }: { next?: AuthNext }) {
  const returnTo = authDestination(next);
  const form = useForm({
    defaultValues: { email: "", password: "" },
    validators: {
      onSubmit: z.object({
        email: z.email("Saisissez une adresse e-mail valide."),
        password: z.string().min(1, "Saisissez votre mot de passe."),
      }),
    },
    onSubmit: async ({ value }) => {
      const { error } = await authClient.signIn.email(value);
      if (error) {
        if (error.status === 403)
          toast.error("Vérifiez votre adresse e-mail avant de vous connecter.");
        else if (error.status === 401)
          toast.error("Adresse e-mail ou mot de passe incorrect.");
        else toast.error("La connexion a échoué. Réessayez.");
        return;
      }
      window.location.assign(returnTo);
    },
  });

  return (
    <AuthLayout
      title="Connexion"
      description="Connectez-vous pour envoyer des fichiers et gérer vos liens actifs."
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
              <FormField id="email" label="Adresse e-mail" error={error}>
                <Input
                  id="email"
                  name="email"
                  type="email"
                  autoComplete="email"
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

        <form.Field name="password">
          {(field) => {
            const error = field.state.meta.errors[0]?.message;
            return (
              <FormField
                id="password"
                label="Mot de passe"
                error={error}
                action={
                  <Link
                    to="/forgot-password"
                    className={`text-xs ${authLinkClass}`}
                  >
                    Mot de passe oublié&nbsp;?
                  </Link>
                }
              >
                <PasswordInput
                  id="password"
                  autoComplete="current-password"
                  aria-invalid={Boolean(error)}
                  aria-describedby={error ? "password-error" : undefined}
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
              className="w-full"
              disabled={!state.canSubmit || state.isSubmitting}
            >
              {state.isSubmitting ? "Connexion…" : "Se connecter"}
              <ArrowUpRight aria-hidden="true" />
            </Button>
          )}
        </form.Subscribe>
      </form>

      <SocialLoginButtons callbackURL={returnTo} />
      <div className="mt-5 flex flex-wrap items-baseline gap-x-4 gap-y-2 border-t pt-4 text-sm">
        <Link
          to="/sign-up"
          search={{ next }}
          className={authLinkClass}
        >
          Créer un compte
        </Link>
        <Link
          to="/verify-email"
          search={{ next }}
          className="rounded-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
        >
          Vérifier mon adresse e-mail
        </Link>
      </div>
    </AuthLayout>
  );
}
