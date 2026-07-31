import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { ROLE_LABEL, type AppRole } from "@/hooks/use-auth";

type Member = {
  id: string;
  display_name: string;
  roles: AppRole[];
};

export function MembersPanel() {
  const qc = useQueryClient();

  const members = useQuery({
    queryKey: ["members"],
    queryFn: async (): Promise<Member[]> => {
      const [{ data: profiles, error: pErr }, { data: roles, error: rErr }] = await Promise.all([
        supabase.from("profiles").select("id,display_name").order("created_at"),
        supabase.from("user_roles").select("user_id,role"),
      ]);
      if (pErr) throw pErr;
      if (rErr) throw rErr;
      return (profiles ?? []).map((p) => ({
        id: p.id,
        display_name: p.display_name,
        roles: (roles ?? [])
          .filter((r) => r.user_id === p.id)
          .map((r) => r.role as AppRole),
      }));
    },
  });

  const toggleCommittee = useMutation({
    mutationFn: async ({ userId, grant }: { userId: string; grant: boolean }) => {
      if (grant) {
        const { error } = await supabase
          .from("user_roles")
          .insert({ user_id: userId, role: "committee" });
        if (error) throw error;
      } else {
        const { error } = await supabase
          .from("user_roles")
          .delete()
          .eq("user_id", userId)
          .eq("role", "committee");
        if (error) throw error;
      }
    },
    onSuccess: () => void qc.invalidateQueries({ queryKey: ["members"] }),
  });

  return (
    <section className="border border-border">
      <div className="border-b border-border px-6 py-4">
        <h2 className="label-micro">Members</h2>
      </div>
      {members.isLoading && <p className="px-6 py-6 text-sm text-muted-foreground">Loading…</p>}
      <ul>
        {members.data?.map((m) => {
          const hasCommittee = m.roles.includes("committee");
          return (
            <li
              key={m.id}
              className="flex flex-wrap items-center justify-between gap-4 border-b border-border px-6 py-4 last:border-b-0"
            >
              <div>
                <span className="text-sm">{m.display_name || "Unnamed member"}</span>
                <span className="label-micro ml-3 text-muted-foreground">
                  {m.roles.map((r) => ROLE_LABEL[r]).join(" · ") || "No role"}
                </span>
              </div>
              <button
                onClick={() => toggleCommittee.mutate({ userId: m.id, grant: !hasCommittee })}
                className="label-micro border border-border px-3 py-2 hover:bg-accent"
              >
                {hasCommittee ? "Revoke committee" : "Grant committee"}
              </button>
            </li>
          );
        })}
      </ul>
      {members.error && (
        <p className="px-6 py-4 text-xs" role="alert">
          {(members.error as Error).message}
        </p>
      )}
    </section>
  );
}
