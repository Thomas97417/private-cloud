import { useForm } from "@tanstack/react-form";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import z from "zod";

import { Button } from "@/components/ui/button";
import { FormField } from "@/components/ui/form-field";
import PasswordInput from "@/components/ui/password-input";
import { Skeleton } from "@/components/ui/skeleton";
import { authClient } from "@/lib/auth-client";
import { SettingRow, SettingsCard } from "./settings-card";

const fields = [
  {
    name: "currentPassword",
    label: "Mot de passe actuel",
    placeholder: "Votre mot de passe actuel",
    autoComplete: "current-password",
  },
  {
    name: "newPassword",
    label: "Nouveau mot de passe",
    placeholder: "Au moins 8 caractères",
    autoComplete: "new-password",
  },
  {
    name: "confirmPassword",
    label: "Confirmer le mot de passe",
    placeholder: "Retapez le mot de passe",
    autoComplete: "new-password",
  },
] as const;

export default function ChangePasswordCard({
  hasPassword,
}: {
  hasPassword: boolean | undefined;
}) {
  const queryClient = useQueryClient();
  const form = useForm({
    defaultValues: {
      currentPassword: "",
      newPassword: "",
      confirmPassword: "",
    },
    validators: {
      onSubmit: z
        .object({
          currentPassword: z
            .string()
            .min(1, "Saisissez votre mot de passe actuel."),
          newPassword: z.string().min(8, "Saisissez au moins huit caractères."),
          confirmPassword: z.string(),
        })
        .refine((value) => value.newPassword === value.confirmPassword, {
          message: "Les mots de passe doivent correspondre.",
          path: ["confirmPassword"],
        }),
    },
    onSubmit: async ({ value }) => {
      const { error } = await authClient.changePassword({
        currentPassword: value.currentPassword,
        newPassword: value.newPassword,
        revokeOtherSessions: true,
      });
      if (error) {
        toast.error(
          error.code === "INVALID_PASSWORD"
            ? "Le mot de passe actuel est incorrect."
            : "Impossible de modifier le mot de passe. Réessayez.",
        );
        return;
      }
      form.reset();
      toast.success("Mot de passe modifié.");
      await queryClient.invalidateQueries({ queryKey: ["sessions"] });
    },
  });

  return (
    <SettingsCard>
      <SettingRow
        title="Mot de passe"
        description={
          hasPassword
            ? "Le nouveau mot de passe doit comporter au moins huit caractères. Les autres appareils seront déconnectés."
            : undefined
        }
      >
        {hasPassword === undefined ? (
          <div role="status">
            <span className="sr-only">Chargement du mode de connexion…</span>
            <Skeleton className="h-11 w-full" />
          </div>
        ) : hasPassword ? (
          <form
            className="space-y-4"
            onSubmit={(event) => {
              event.preventDefault();
              void form.handleSubmit();
            }}
          >
            {fields.map(({ name, label, placeholder, autoComplete }) => (
              <form.Field key={name} name={name}>
                {(field) => {
                  const error = field.state.meta.errors[0]?.message;
                  return (
                    <FormField id={name} label={label} error={error}>
                      <PasswordInput
                        id={name}
                        placeholder={placeholder}
                        autoComplete={autoComplete}
                        aria-invalid={Boolean(error)}
                        aria-describedby={error ? `${name}-error` : undefined}
                        value={field.state.value}
                        onBlur={field.handleBlur}
                        onChange={(event) =>
                          field.handleChange(event.target.value)
                        }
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
                  size="sm"
                  disabled={
                    !state.isDirty || !state.canSubmit || state.isSubmitting
                  }
                >
                  {state.isSubmitting
                    ? "Enregistrement…"
                    : "Modifier le mot de passe"}
                </Button>
              )}
            </form.Subscribe>
          </form>
        ) : (
          <p className="text-sm leading-relaxed text-muted-foreground">
            Votre mot de passe est géré par votre fournisseur de connexion.
          </p>
        )}
      </SettingRow>
    </SettingsCard>
  );
}
