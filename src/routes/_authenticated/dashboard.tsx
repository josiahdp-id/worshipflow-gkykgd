import { createFileRoute, Link } from "@tanstack/react-router";
import { AppShell } from "@/components/app-shell";
import { ROLE_LABEL, useAuth } from "@/hooks/use-auth";

export const Route = createFileRoute("/_authenticated/dashboard")({
  head: () => ({
    meta: [
      { title: "Dashboard — Worship Flow" },
      { name: "description", content: "Your worship planning home, tailored to your role." },
      { property: "og:title", content: "Dashboard — Worship Flow" },
      { property: "og:description", content: "Your worship planning home, tailored to your role." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Dashboard,
});

const NEXT_UP: Record<string, string> = {
  admin: "Create your service models and their default liturgy components.",
  committee: "Song assignment and same-date sync arrive in the next phase.",
  worship_leader: "Liturgy formatting and notes arrive in the next phase.",
  singer: "The reading view with the notes toggle arrives in the next phase.",
  musician: "The songs-only view with key, style, tempo and tone arrives in the next phase.",
};

function Dashboard() {
  const { displayName, role, isAdmin, isCommittee, loading } = useAuth();

  return (
    <AppShell displayName={displayName} role={role} isAdmin={isAdmin} isCommittee={isCommittee}>
      <p className="label-micro text-muted-foreground">Dashboard</p>
      <h1 className="mt-4 text-4xl font-medium tracking-tight">
        {loading ? "Loading" : `Hello, ${displayName || "friend"}`}
      </h1>

      <div className="mt-10 border border-border">
        <div className="border-b border-border px-6 py-4">
          <span className="label-micro">Your role</span>
          <p className="mt-2 text-lg">{role ? ROLE_LABEL[role] : "No role assigned"}</p>
        </div>
        <div className="px-6 py-4">
          <span className="label-micro">Next up</span>
          <p className="mt-2 text-sm text-muted-foreground">
            {role ? NEXT_UP[role] : "Ask an admin to assign you a role."}
          </p>
        </div>
      </div>

      <div className="mt-8 flex flex-wrap gap-3">
        {isAdmin && (
          <Link
            to="/admin"
            className="label-micro inline-block bg-foreground px-6 py-3 text-background hover:opacity-80"
          >
            Open admin
          </Link>
        )}
        {(isAdmin || isCommittee) && (
          <Link
            to="/committee"
            className="label-micro inline-block border border-border px-6 py-3 hover:bg-accent"
          >
            Open committee workspace
          </Link>
        )}
      </div>

    </AppShell>
  );
}
