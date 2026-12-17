import { createFileRoute } from "@tanstack/react-router";

import { AdminDashboard } from "@/components/admin/dashboard";
import Loader from "@/components/loader";
import { PageHeading } from "@/components/page-heading";
import { useCurrentUser } from "@/hooks/use-current-user";

export const Route = createFileRoute("/_authenticated/admin")({
  head: () => ({ meta: [{ title: "Administration — Fugace" }] }),
  component: AdminRoute,
});

function AdminRoute() {
  const user = useCurrentUser();
  if (user === undefined) return <Loader />;
  if (!user?.isAdmin) {
    return (
      <main className="site-container py-12">
        <PageHeading title="Accès réservé" description="Ce compte ne dispose pas des droits d’administration." />
        {user && <p className="mt-6 text-sm text-muted-foreground">Identifiant de votre compte <code className="select-all break-all">{user._id}</code></p>}
      </main>
    );
  }
  return <AdminDashboard />;
}
