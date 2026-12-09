import { createFileRoute, redirect } from "@tanstack/react-router";

import {
  SettingsPage,
  type SettingsSection,
} from "@/components/settings/settings-page";

export const Route = createFileRoute("/settings")({
  validateSearch: (
    search: Record<string, unknown>,
  ): { section?: SettingsSection } => ({
    section:
      search.section === "security" || search.section === "appearance"
        ? search.section
        : undefined,
  }),
  head: () => ({ meta: [{ title: "Paramètres — Private Cloud" }] }),
  beforeLoad: ({ context }) => {
    if (!context.isAuthenticated) {
      throw redirect({ to: "/sign-in", search: { next: "settings" } });
    }
  },
  component: SettingsRoute,
});

function SettingsRoute() {
  const { section = "profile" } = Route.useSearch();
  return <SettingsPage section={section} />;
}
