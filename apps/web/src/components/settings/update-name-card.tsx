import { useForm } from "@tanstack/react-form";
import { toast } from "sonner";
import z from "zod";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { authClient } from "@/lib/auth-client";
import { SettingRow } from "./settings-card";

export default function UpdateNameCard({ name }: { name: string }) {
  const form = useForm({
    defaultValues: { name },
    validators: {
      onSubmit: z.object({
        name: z.string().trim().min(2, "Saisissez au moins deux caractères."),
      }),
    },
    onSubmit: async ({ value }) => {
      const updatedName = value.name.trim();
      const { error } = await authClient.updateUser({ name: updatedName });
      if (error) {
        toast.error("Impossible de modifier le nom. Réessayez.");
        return;
      }
      form.reset({ name: updatedName });
      toast.success("Nom enregistré.");
    },
  });

  return (
    <SettingRow
      title="Nom affiché"
      description="Ce nom apparaît dans votre menu de compte."
    >
      <form
        className="space-y-3"
        onSubmit={(event) => {
          event.preventDefault();
          void form.handleSubmit();
        }}
      >
        <form.Field name="name">
          {(field) => {
            const error = field.state.meta.errors[0]?.message;
            return (
              <div>
                <Input
                  name="name"
                  aria-label="Nom affiché"
                  aria-invalid={Boolean(error)}
                  aria-describedby={error ? "name-error" : undefined}
                  autoComplete="name"
                  required
                  value={field.state.value}
                  onBlur={field.handleBlur}
                  onChange={(event) => field.handleChange(event.target.value)}
                />
                {error && (
                  <p
                    id="name-error"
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
        <form.Subscribe>
          {(state) => (
            <Button
              type="submit"
              size="sm"
              disabled={
                !state.isDirty || !state.canSubmit || state.isSubmitting
              }
            >
              {state.isSubmitting ? "Enregistrement…" : "Enregistrer le nom"}
            </Button>
          )}
        </form.Subscribe>
      </form>
    </SettingRow>
  );
}
