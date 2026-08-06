import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { AppShell } from "@/components/app-shell";
import { MembersPanel } from "@/components/admin/members-panel";
import { ServiceModelsPanel } from "@/components/admin/service-models-panel";
import { SchedulesPanel } from "@/components/admin/schedules-panel";
import { ServiceRolesPanel } from "@/components/admin/service-roles-panel";
import { ArchivePanel } from "@/components/admin/archive-panel";
import { ExternalCalendarsPanel } from "@/components/admin/external-calendars-panel";
import { useAuth } from "@/hooks/use-auth";

const TABS = [
  { id: "models", label: "Service models" },
  { id: "schedules", label: "Schedules" },
  { id: "roles", label: "Service roles" },
  { id: "members", label: "Members" },
  { id: "calendars", label: "Calendars" },
  { id: "archive", label: "Archive" },
] as const;


type TabId = (typeof TABS)[number]["id"];


export const Route = createFileRoute("/_authenticated/admin")({
  head: () => ({
    meta: [
      { title: "Admin — Worship Flow" },
      {
        name: "description",
        content: "Create service models, define default liturgy components and manage member roles.",
      },
      { property: "og:title", content: "Admin — Worship Flow" },
      {
        property: "og:description",
        content: "Create service models, define default liturgy components and manage member roles.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: AdminPage,
});

function AdminPage() {
  const { displayName, role, isAdmin, isCommittee, loading } = useAuth();
  const [tab, setTab] = useState<TabId>("models");


  if (loading) {
    return (
      <AppShell displayName={displayName} role={role} isAdmin={isAdmin} isCommittee={isCommittee}>
        <p className="label-micro text-muted-foreground">Loading</p>
      </AppShell>
    );
  }

  if (!isAdmin) {
    return (
      <AppShell displayName={displayName} role={role} isAdmin={isAdmin} isCommittee={isCommittee}>
        <p className="label-micro text-muted-foreground">Restricted</p>
        <h1 className="mt-4 text-3xl font-medium tracking-tight">Admins only</h1>
        <p className="mt-4 text-sm text-muted-foreground">
          This area is limited to administrators.
        </p>
      </AppShell>
    );
  }

  return (
    <AppShell displayName={displayName} role={role} isAdmin={isAdmin} isCommittee={isCommittee}>
      <p className="label-micro text-muted-foreground">Admin</p>
      <h1 className="mt-4 text-4xl font-medium tracking-tight">Service setup</h1>

      <div className="mt-8 inline-flex flex-wrap border border-border">
        {TABS.map((t, i) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`label-micro px-5 py-3 ${i < TABS.length - 1 ? "border-r border-border" : ""} ${
              tab === t.id ? "bg-foreground text-background" : "hover:bg-accent"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="mt-8">
        {tab === "models" && <ServiceModelsPanel />}
        {tab === "schedules" && <SchedulesPanel />}
        {tab === "roles" && <ServiceRolesPanel />}
        {tab === "members" && <MembersPanel />}
        {tab === "calendars" && <ExternalCalendarsPanel />}
        {tab === "archive" && <ArchivePanel />}

      </div>

    </AppShell>
  );
}
