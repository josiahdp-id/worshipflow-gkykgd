import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "@/components/app-shell";
import { LiturgyView } from "@/components/liturgy/liturgy-view";
import { useAuth } from "@/hooks/use-auth";

export const Route = createFileRoute("/_authenticated/liturgy/$scheduleId")({
  head: () => ({
    meta: [
      { title: "Liturgy — Worship Flow" },
      {
        name: "description",
        content:
          "Read the full order of service, adjust text and page sizes, and print or save it as a PDF.",
      },
      { property: "og:title", content: "Liturgy — Worship Flow" },
      {
        property: "og:description",
        content:
          "Read the full order of service, adjust text and page sizes, and print or save it as a PDF.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: LiturgyPage,
});

function LiturgyPage() {
  const { scheduleId } = Route.useParams();
  const { displayName, role, isAdmin, isCommittee } = useAuth();
  const canEdit = isAdmin || isCommittee || role === "worship_leader";

  return (
    <AppShell displayName={displayName} role={role} isAdmin={isAdmin} isCommittee={isCommittee}>
      <LiturgyView
        scheduleId={scheduleId}
        canEdit={canEdit}
        defaultShowNotes={role !== "singer"}
      />
    </AppShell>
  );
}
