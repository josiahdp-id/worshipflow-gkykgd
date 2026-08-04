import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "@/components/app-shell";
import { SongLibrary } from "@/components/songs/song-library";
import { useAuth } from "@/hooks/use-auth";

export const Route = createFileRoute("/_authenticated/songs")({
  head: () => ({
    meta: [
      { title: "Song library — Worship Flow" },
      {
        name: "description",
        content: "Browse, search and manage the shared worship song library.",
      },
      { property: "og:title", content: "Song library — Worship Flow" },
      {
        property: "og:description",
        content: "Browse, search and manage the shared worship song library.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: SongsPage,
});

function SongsPage() {
  const { displayName, role, isAdmin, isCommittee, roles, loading } = useAuth();
  const canEdit = isAdmin || isCommittee || roles.includes("worship_leader");

  return (
    <AppShell displayName={displayName} role={role} isAdmin={isAdmin} isCommittee={isCommittee}>
      <p className="label-micro text-muted-foreground">Songs</p>
      <h1 className="mt-4 text-4xl font-medium tracking-tight">Song library</h1>
      <div className="mt-8">
        {loading ? (
          <p className="label-micro text-muted-foreground">Loading</p>
        ) : (
          <SongLibrary canEdit={canEdit} isAdmin={isAdmin} />
        )}
      </div>
    </AppShell>
  );
}
