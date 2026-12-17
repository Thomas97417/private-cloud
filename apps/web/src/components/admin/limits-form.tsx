import { api } from "@private-cloud/backend/convex/_generated/api";
import { useMutation } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import { SlidersHorizontal } from "lucide-react";
import { useState, type FormEvent } from "react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { notify } from "@/lib/notify";
import { transferError } from "@/lib/transfer-format";

type Settings = FunctionReturnType<typeof api.admin.dashboard>["settings"];
const fields = [
  ["storageGB", "Stockage simultané", "Go"],
  ["dailyTransfers", "Transferts par jour", "envois"],
  ["freePercent", "Seuil du gratuit", "%"],
  ["budgetEUR", "Budget variable", "€"],
  ["emergencyPercent", "Seuil d’urgence", "%"],
] as const;

export function LimitsForm({ settings }: { settings: Settings }) {
  const update = useMutation(api.admin.setLimits);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    setSaving(true);
    setError("");
    try {
      await update({
        storageGB: Number(data.get("storageGB")),
        dailyTransfers: Number(data.get("dailyTransfers")),
        freePercent: Number(data.get("freePercent")),
        budgetEUR: Number(data.get("budgetEUR")),
        emergencyPercent: Number(data.get("emergencyPercent")),
        revision: settings.revision,
      });
      notify.success("Limites mises à jour");
    } catch (failure) {
      setError(transferError(failure, "Impossible d’enregistrer les limites. Réessayez."));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <SlidersHorizontal aria-hidden className="size-4 text-primary" /> Limites de service
        </CardTitle>
        <CardDescription>Les modifications s’appliquent aux prochains envois de tous les comptes.</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={submit} className="space-y-5">
          <div className="grid gap-4 sm:grid-cols-2">
            {fields.map(([name, label, unit]) => (
              <div key={name} className="space-y-2">
                <Label htmlFor={name}>{label}</Label>
                <div className="relative">
                  <Input id={name} name={name} type="number" min={name === "emergencyPercent" ? 100 : 1} required
                    max={name === "freePercent" ? 100 : name === "emergencyPercent" ? 1000 : 1_000_000} step={1}
                    defaultValue={settings[name]} className="pr-16 tabular-nums" />
                  <span className="pointer-events-none absolute inset-y-0 right-4 flex items-center text-sm text-muted-foreground">
                    {unit}
                  </span>
                </div>
              </div>
            ))}
          </div>
          <p className="text-sm leading-relaxed text-muted-foreground">
            Le gratuit est suspendu dès que le stockage ou les envois atteignent le pourcentage choisi,
            ou que le budget est atteint. Le seuil d’urgence (100 à 1 000 % du budget) suspend aussi
            les nouveaux envois Plus et Pro. Les liens existants restent accessibles.
          </p>
          {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
          <div className="flex flex-wrap justify-end gap-2">
            <Button type="reset" variant="ghost" disabled={saving} onClick={() => setError("")}>Annuler</Button>
            <Button type="submit" disabled={saving}>{saving ? "Enregistrement…" : "Enregistrer les limites"}</Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
