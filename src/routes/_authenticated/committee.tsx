import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "@/components/app-shell";
import { CommitteeWorkspace } from "@/components/committee/committee-workspace";
import { useAuth } from "@/hooks/use-auth";

export const Route = createFileRoute("/_authenticated/committee")({
  head: () => ({
    meta: [
      { title: "Committee — Worship Flow" },
      {
        name: "description",
        content: "Assign songs to each service order and sync them across services on the same date.",
      },
      { property: "og:title", content: "Committee — Worship Flow" },
      {
        property: "og:description",
        content: "Assign songs to each service order and sync them across services on the same date.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: CommitteePage,
});

function CommitteePage() {
  const { displayName, role, isAdmin, isCommittee, loading } = useAuth();

  if (loading) {
    return (
      <AppShell displayName={displayName} role={role} isAdmin={isAdmin} isCommittee={isCommittee}>
        <p className="label-micro text-muted-foreground">Loading</p>
      </AppShell>
    );
  }

  if (!isCommittee && !isAdmin) {
    return (
      <AppShell displayName={displayName} role={role} isAdmin={isAdmin} isCommittee={isCommittee}>
        <p className="label-micro text-muted-foreground">Restricted</p>
        <h1 className="mt-4 text-3xl font-medium tracking-tight">Committee only</h1>
        <p className="mt-4 text-sm text-muted-foreground">
          This area is limited to committee members and administrators.
        </p>
      </AppShell>
    );
  }

  return (
    <AppShell displayName={displayName} role={role} isAdmin={isAdmin} isCommittee={isCommittee}>
      <p className="label-micro text-muted-foreground">Committee</p>
      <h1 className="mt-4 text-4xl font-medium tracking-tight">Songs &amp; liturgy</h1>
      <div className="mt-8">
        <CommitteeWorkspace />
      </div>
    </AppShell>
  );
}
