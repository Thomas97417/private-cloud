import { useForm } from "@tanstack/react-form";
import { Link } from "@tanstack/react-router";
import { ArrowUpRight, MailCheck } from "lucide-react";
import { useState } from "react";
import z from "zod";

import { Button, buttonVariants } from "@/components/ui/button";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import PasswordInput from "@/components/ui/password-input";
import { authClient } from "@/lib/auth-client";
import { authDestination, signInCallback, type AuthNext } from "@/lib/auth-destination";
import { notify } from "@/lib/notify";
import { authLinkClass } from "./auth-links";
import { AuthScreen } from "./auth-screen";
import { SocialLoginButtons } from "./social-login-buttons";

const profileFields = [
  { id: "name", label: "Nom affiché", type: "text", autoComplete: "name" },
  {
    id: "email",
    label: "Adresse e-mail",
    type: "email",
    autoComplete: "email",
  },
] as const;

export default function SignUpForm({ next }: { next?: AuthNext }) {
  const [submitted, setSubmitted] = useState(false);
  const returnTo = authDestination(next);
  const form = useForm({
    defaultValues: { name: "", email: "", password: "" },
    validators: {
      onSubmit: z.object({
        name: z.string().trim().min(2, "Saisissez au moins deux caractères."),
        email: z.email("Saisissez une adresse e-mail valide."),
        password: z
          .string()
          .min(8, "Saisissez au moins huit caractères.")
          .regex(
            /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z\d]).{8,}$/,
            "Ajoutez une majuscule, une minuscule, un chiffre et un caractère spécial.",
          ),
      }),
    },
    onSubmit: async ({ value }) => {
      const { error } = await authClient.signUp.email({
        ...value,
        name: value.name.trim(),
        callbackURL: signInCallback(next),
      });
      if (error) {
        notify.error(
          "Inscription impossible",
          error.status === 422
            ? "Vérifiez vos informations ou connectez-vous si vous avez déjà un compte."
            : undefined,
        );
        return;
      }
      setSubmitted(true);
    },
  });

  if (submitted) {
    return (
      <AuthScreen
        title="Vérifiez votre boîte mail"
        description="Ouvrez le lien de vérification reçu par e-mail pour activer votre compte."
      >
        <div className="flex flex-wrap gap-3">
          <Link
            to="/sign-in"
            search={{ next }}
            className={buttonVariants({ className: "rounded-full" })}
          >
            Se connecter
          </Link>
          <Link
            to="/verify-email"
            search={{ next }}
            className={buttonVariants({
              variant: "outline",
              className: "rounded-full",
            })}
          >
            <MailCheck aria-hidden="true" /> Renvoyer le lien
          </Link>
        </div>
      </AuthScreen>
    );
  }

  return (
    <AuthScreen title="Créer un compte">
      <SocialLoginButtons callbackURL={returnTo} />
      <form
        className="space-y-4"
        method="post"
        onSubmit={(event) => {
          event.preventDefault();
          void form.handleSubmit();
        }}
      >
        {profileFields.map(({ id, label, type, autoComplete }) => (
          <form.Field key={id} name={id}>
            {(field) => {
              const error = field.state.meta.errors[0]?.message;
              return (
                <FormField id={id} label={label} hideLabel error={error}>
                  <Input
                    id={id}
                    name={id}
                    type={type}
                    autoComplete={autoComplete}
                    placeholder={label}
                    aria-invalid={Boolean(error)}
                    aria-describedby={error ? `${id}-error` : undefined}
                    required
                    value={field.state.value}
                    onBlur={field.handleBlur}
                    onChange={(event) => field.handleChange(event.target.value)}
                  />
                </FormField>
              );
            }}
          </form.Field>
        ))}
        <form.Field name="password">
          {(field) => {
            const error = field.state.meta.errors[0]?.message;
            return (
              <div className="space-y-2">
                <FormField id="password" label="Mot de passe" hideLabel error={error}>
                  <PasswordInput
                    id="password"
                    autoComplete="new-password"
                    placeholder="Mot de passe"
                    aria-invalid={Boolean(error)}
                    aria-describedby={
                      error ? "password-error password-hint" : "password-hint"
                    }
                    value={field.state.value}
                    onBlur={field.handleBlur}
                    onChange={(event) => field.handleChange(event.target.value)}
                  />
                </FormField>
                <p
                  id="password-hint"
                  className="text-xs leading-relaxed text-muted-foreground"
                >
                  8 caractères minimum, dont une majuscule, une minuscule, un
                  chiffre et un caractère spécial.
                </p>
              </div>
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
              {state.isSubmitting ? "Création…" : "Créer mon compte"}
              <ArrowUpRight aria-hidden="true" />
            </Button>
          )}
        </form.Subscribe>
      </form>
      <p className="mt-5 text-center text-sm text-muted-foreground">
        Vous avez déjà un compte&nbsp;?{" "}
        <Link to="/sign-in" search={{ next }} className={authLinkClass}>
          Se connecter
        </Link>
      </p>
      <nav
        aria-label="Informations légales"
        className="mt-3 flex flex-wrap justify-center gap-x-5 gap-y-2 text-xs text-muted-foreground"
      >
        <Link
          to="/terms"
          className="rounded-sm underline-offset-4 hover:text-foreground hover:underline"
        >
          Conditions d’utilisation
        </Link>
        <Link
          to="/privacy"
          className="rounded-sm underline-offset-4 hover:text-foreground hover:underline"
        >
          Confidentialité
        </Link>
      </nav>
    </AuthScreen>
  );
}
