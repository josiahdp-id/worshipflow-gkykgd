import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "@/components/app-shell";
import { ServiceCalendar } from "@/components/calendar/service-calendar";
import { ROLE_LABEL, useAuth } from "@/hooks/use-auth";

export const Route = createFileRoute("/_authenticated/dashboard")({
  head: () => ({
    meta: [
      { title: "Calendar — Worship Flow" },
      {
        name: "description",
        content: "Month, week and schedule views of upcoming services, with your assignments highlighted.",
      },
      { property: "og:title", content: "Calendar — Worship Flow" },
      {
        property: "og:description",
        content: "Month, week and schedule views of upcoming services, with your assignments highlighted.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Dashboard,
});

function Dashboard() {
  const { displayName, role, isAdmin, isCommittee, loading, user } = useAuth();

  return (
    <AppShell displayName={displayName} role={role} isAdmin={isAdmin} isCommittee={isCommittee}>
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-border pb-4">
        <div>
          <p className="label-micro text-muted-foreground">Calendar</p>
          <h1 className="mt-2 text-3xl font-medium tracking-tight">
            {loading ? "Loading" : `Hello, ${displayName || "friend"}`}
          </h1>
        </div>
        <p className="label-micro text-muted-foreground">
          {role ? ROLE_LABEL[role] : "No role assigned"}
        </p>
      </div>

      <div className="mt-8">
        <ServiceCalendar userId={user?.id ?? null} />
      </div>
    </AppShell>
  );
}
