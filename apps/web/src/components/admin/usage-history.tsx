import type { api } from "@private-cloud/backend/convex/_generated/api";
import type { FunctionReturnType } from "convex/server";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatFileSize } from "@/lib/transfer-format";

type History = FunctionReturnType<typeof api.admin.dashboard>["history"];

const date = new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "short", timeZone: "UTC" });
const euros = new Intl.NumberFormat("fr-FR", { style: "currency", currency: "EUR" });

export function UsageHistory({ rows }: { rows: History }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Activité Fugace des cycles en cours</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="max-h-72 overflow-auto">
          <table className="w-full whitespace-nowrap text-right text-sm tabular-nums">
            <caption className="sr-only">Activité quotidienne et dépenses variables cumulées sur les cycles en cours</caption>
            <thead className="sticky top-0 bg-card text-muted-foreground">
              <tr className="[&>th]:pb-3 [&>th]:font-medium [&>th:not(:first-child)]:pl-6">
                <th scope="col" className="text-left">Date UTC</th>
                <th scope="col">Envois</th>
                <th scope="col">Téléchargements</th>
                <th scope="col">Pic de stockage</th>
                <th scope="col">Estimation locale cumulée</th>
              </tr>
            </thead>
            <tbody>
              {rows.map(row => (
                <tr key={row.day} className="border-t [&>td]:py-3 [&>td]:pl-6">
                  <th scope="row" className="text-left font-medium">{date.format(new Date(row.day))}</th>
                  <td>{row.transfers.toLocaleString("fr-FR")}</td>
                  <td>{row.downloads.toLocaleString("fr-FR")}</td>
                  <td>{formatFileSize(row.peakBytes)}</td>
                  <td>{euros.format(row.cumulative)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </CardContent>
    </Card>
  );
}
