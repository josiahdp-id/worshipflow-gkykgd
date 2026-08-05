import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { MemberOptions } from "./member-options";
import type { EligibleMember } from "@/lib/eligible-members";

type Role = { id: string; name: string; position: number };
type Member = EligibleMember;

type Schedule = {
  id: string;
  service_date: string;
  service_time: string;
  sermon_topic: string;
};
type Assignment = {
  id: string;
  schedule_id: string;
  service_role_id: string;
  user_id: string;
};

const inputClass =
  "w-full border border-input bg-background px-3 py-2 text-sm outline-none focus:border-foreground";

export function BulkAssign({
  roles,
  members,
  schedules,
  assignments,
}: {
  roles: Role[];
  members: Member[];
  schedules: Schedule[];
  assignments: Assignment[];
}) {
  const qc = useQueryClient();
  const [roleId, setRoleId] = useState("");
  const [userId, setUserId] = useState("");
  const [selected, setSelected] = useState<string[]>([]);
  const [done, setDone] = useState<string | null>(null);

  const toggle = (id: string) =>
    setSelected((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));

  const apply = useMutation({
    mutationFn: async () => {
      for (const scheduleId of selected) {
        const existing = assignments.find(
          (a) => a.schedule_id === scheduleId && a.service_role_id === roleId,
        );
        if (!userId) {
          if (existing) {
            const { error } = await supabase
              .from("schedule_assignments")
              .delete()
              .eq("id", existing.id);
            if (error) throw error;
          }
          continue;
        }
        if (existing) {
          const { error } = await supabase
            .from("schedule_assignments")
            .update({ user_id: userId })
            .eq("id", existing.id);
          if (error) throw error;
        } else {
          const { error } = await supabase
            .from("schedule_assignments")
            .insert({ schedule_id: scheduleId, service_role_id: roleId, user_id: userId });
          if (error) throw error;
        }
      }
    },
    onSuccess: () => {
      setDone(`Updated ${selected.length} schedule(s).`);
      setSelected([]);
      void qc.invalidateQueries({ queryKey: ["schedule_assignments"] });
    },
  });

  return (
    <section className="border border-border">
      <div className="border-b border-border px-6 py-4">
        <h2 className="label-micro">Bulk assign</h2>
      </div>
      <div className="space-y-5 px-6 py-5">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          <label className="space-y-2">
            <span className="label-micro block">Service role</span>
            <select className={inputClass} value={roleId} onChange={(e) => setRoleId(e.target.value)}>
              <option value="">Select a role</option>
              {roles.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name}
                </option>
              ))}
            </select>
          </label>
          <label className="space-y-2">
            <span className="label-micro block">Member</span>
            <select className={inputClass} value={userId} onChange={(e) => setUserId(e.target.value)}>
              <option value="">Unassign / clear</option>
              {members.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.display_name}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="border border-border">
          <div className="flex items-center justify-between border-b border-border px-4 py-3">
            <span className="label-micro">Schedules ({selected.length} selected)</span>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setSelected(schedules.map((s) => s.id))}
                className="label-micro border border-border px-3 py-1 hover:bg-accent"
              >
                All
              </button>
              <button
                type="button"
                onClick={() => setSelected([])}
                className="label-micro border border-border px-3 py-1 hover:bg-accent"
              >
                None
              </button>
            </div>
          </div>
          <ul className="max-h-72 overflow-auto">
            {schedules.length === 0 && (
              <li className="px-4 py-4 text-sm text-muted-foreground">No schedules yet.</li>
            )}
            {schedules.map((s) => (
              <li key={s.id} className="border-b border-border last:border-b-0">
                <label className="flex cursor-pointer items-center gap-3 px-4 py-3">
                  <input
                    type="checkbox"
                    checked={selected.includes(s.id)}
                    onChange={() => toggle(s.id)}
                    className="h-4 w-4 accent-foreground"
                  />
                  <span className="text-sm">
                    {s.service_date} · {s.service_time.slice(0, 5)}
                    {s.sermon_topic ? ` · ${s.sermon_topic}` : ""}
                  </span>
                </label>
              </li>
            ))}
          </ul>
        </div>

        <div className="flex flex-wrap items-center gap-4">
          <button
            type="button"
            disabled={!roleId || selected.length === 0 || apply.isPending}
            onClick={() => {
              setDone(null);
              apply.mutate();
            }}
            className="label-micro bg-foreground px-5 py-3 text-background hover:opacity-80 disabled:opacity-40"
          >
            {apply.isPending ? "Applying…" : "Apply to selected"}
          </button>
          {done && <span className="text-xs text-muted-foreground">{done}</span>}
          {apply.error && (
            <span className="text-xs" role="alert">
              {(apply.error as Error).message}
            </span>
          )}
        </div>
      </div>
    </section>
  );
}
