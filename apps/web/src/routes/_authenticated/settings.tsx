import { createFileRoute } from "@tanstack/react-router";

import {
  SettingsPage,
  type SettingsSection,
} from "@/components/settings/settings-page";

export const Route = createFileRoute("/_authenticated/settings")({
  validateSearch: (
    search: Record<string, unknown>,
  ): { section?: SettingsSection } => ({
    section:
      search.section === "security" || search.section === "appearance"
        ? search.section
        : undefined,
  }),
  head: () => ({ meta: [{ title: "Paramètres — Private Cloud" }] }),
  component: SettingsRoute,
});

function SettingsRoute() {
  const { section = "profile" } = Route.useSearch();
  return <SettingsPage section={section} />;
}
