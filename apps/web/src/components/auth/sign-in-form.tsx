import { useForm } from "@tanstack/react-form";
import { Link } from "@tanstack/react-router";
import { ArrowUpRight } from "lucide-react";
import z from "zod";

import { Button } from "@/components/ui/button";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import PasswordInput from "@/components/ui/password-input";
import { authClient } from "@/lib/auth-client";
import { authDestination, type AuthNext } from "@/lib/auth-destination";
import { notify } from "@/lib/notify";
import { authLinkClass } from "./auth-links";
import { AuthScreen } from "./auth-screen";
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
        notify.error(
          "Connexion impossible",
          error.status === 403
            ? "Vérifiez votre adresse e-mail avant de vous connecter."
            : error.status === 401
              ? "Adresse e-mail ou mot de passe incorrect."
              : undefined,
        );
        return;
      }
      window.location.assign(returnTo);
    },
  });

  return (
    <AuthScreen title="Connexion">
      <SocialLoginButtons callbackURL={returnTo} />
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

        <form.Field name="password">
          {(field) => {
            const error = field.state.meta.errors[0]?.message;
            return (
              <FormField id="password" label="Mot de passe" hideLabel error={error}>
                <PasswordInput
                  id="password"
                  autoComplete="current-password"
                  placeholder="Mot de passe"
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
              size="lg"
              className="w-full rounded-full"
              disabled={!state.canSubmit || state.isSubmitting}
            >
              {state.isSubmitting ? "Connexion…" : "Se connecter"}
              <ArrowUpRight aria-hidden="true" />
            </Button>
          )}
        </form.Subscribe>
      </form>

      <div className="mt-4 flex flex-wrap justify-center gap-x-4 gap-y-2 text-[0.82rem] text-muted-foreground">
        <Link
          to="/forgot-password"
          className="rounded-sm underline-offset-4 hover:text-foreground hover:underline"
        >
          Mot de passe oublié&nbsp;?
        </Link>
        <Link
          to="/verify-email"
          search={{ next }}
          className="rounded-sm underline-offset-4 hover:text-foreground hover:underline"
        >
          Vérifier mon adresse e-mail
        </Link>
      </div>
      <p className="mt-5 text-center text-sm text-muted-foreground">
        Pas encore de compte&nbsp;?{" "}
        <Link to="/sign-up" search={{ next }} className={authLinkClass}>
          Créer un compte
        </Link>
      </p>
    </AuthScreen>
  );
}
