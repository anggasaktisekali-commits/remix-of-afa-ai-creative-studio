import { createFileRoute, notFound } from "@tanstack/react-router";
import { PageHeader } from "@/components/studio/app-shell";
import { AdminPanel } from "@/components/studio/admin-panel";
import { useStudio } from "@/components/studio/store";
import { isAdmin } from "@/lib/studio";
import { useI18n } from "@/lib/i18n";

export const Route = createFileRoute("/admin")({
  // No head(): the tab title and page source must not differ from a page that does not exist.
  // The account lives in the browser for now, so a direct request can never be the admin: the server answers
  // "not found" like any missing address. Once a real session exists, check it here on the server instead.
  beforeLoad: () => {
    if (import.meta.env.SSR) throw notFound();
  },
  component: AdminPage,
});

function AdminPage() {
  const { t } = useI18n();
  const { user } = useStudio();
  // Everyone but the admin gets the ordinary "page not found" screen, so nothing hints that a panel exists.
  if (!isAdmin(user?.email)) throw notFound();
  return (
    <div>
      <PageHeader title={t("admin_panel")} subtitle={t("admin_panel_text")} />
      <AdminPanel />
    </div>
  );
}
