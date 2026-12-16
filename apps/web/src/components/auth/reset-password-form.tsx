import { useForm } from "@tanstack/react-form";
import { Link, useNavigate } from "@tanstack/react-router";
import z from "zod";

import { Button, buttonVariants } from "@/components/ui/button";
import { FormField } from "@/components/ui/form-field";
import PasswordInput from "@/components/ui/password-input";
import { authClient } from "@/lib/auth-client";
import { notify } from "@/lib/notify";
import { BackToSignIn } from "./auth-links";
import { AuthScreen } from "./auth-screen";

const passwordFields = [
  { id: "newPassword", label: "Nouveau mot de passe" },
  { id: "confirmPassword", label: "Confirmer le mot de passe" },
] as const;

export default function ResetPasswordForm({ token }: { token?: string }) {
  const navigate = useNavigate();
  const form = useForm({
    defaultValues: { newPassword: "", confirmPassword: "" },
    validators: {
      onSubmit: z
        .object({
          newPassword: z.string().min(8, "Saisissez au moins huit caractères."),
          confirmPassword: z.string(),
        })
        .refine((value) => value.newPassword === value.confirmPassword, {
          message: "Les mots de passe doivent correspondre.",
          path: ["confirmPassword"],
        }),
    },
    onSubmit: async ({ value }) => {
      if (!token) return;
      const { error } = await authClient.resetPassword({
        newPassword: value.newPassword,
        token,
      });
      if (error) {
        notify.error(
          "Réinitialisation impossible",
          error.code === "INVALID_TOKEN"
            ? "Ce lien est invalide ou a expiré. Demandez un nouveau lien."
            : undefined,
        );
        return;
      }
      notify.success("Mot de passe réinitialisé");
      await navigate({ to: "/sign-in" });
    },
  });

  if (!token) {
    return (
      <AuthScreen
        title="Lien indisponible"
        description="Ce lien de réinitialisation est invalide ou a expiré."
      >
        <Link
          to="/forgot-password"
          className={buttonVariants({ size: "lg", className: "w-full rounded-full" })}
        >
          Demander un nouveau lien
        </Link>
      </AuthScreen>
    );
  }

  return (
    <AuthScreen
      title="Nouveau mot de passe"
      description="Choisissez un mot de passe d’au moins huit caractères."
    >
      <form
        className="space-y-4"
        method="post"
        onSubmit={(event) => {
          event.preventDefault();
          void form.handleSubmit();
        }}
      >
        {passwordFields.map(({ id, label }) => (
          <form.Field key={id} name={id}>
            {(field) => {
              const error = field.state.meta.errors[0]?.message;
              return (
                <FormField id={id} label={label} error={error}>
                  <PasswordInput
                    id={id}
                    autoComplete="new-password"
                    aria-invalid={Boolean(error)}
                    aria-describedby={error ? `${id}-error` : undefined}
                    value={field.state.value}
                    onBlur={field.handleBlur}
                    onChange={(event) => field.handleChange(event.target.value)}
                  />
                </FormField>
              );
            }}
          </form.Field>
        ))}
        <form.Subscribe>
          {(state) => (
            <Button
              type="submit"
              size="lg"
              className="w-full rounded-full"
              disabled={!state.canSubmit || state.isSubmitting}
            >
              {state.isSubmitting
                ? "Enregistrement…"
                : "Enregistrer le mot de passe"}
            </Button>
          )}
        </form.Subscribe>
      </form>
      <div className="mt-4 flex justify-center">
        <BackToSignIn />
      </div>
    </AuthScreen>
  );
}
