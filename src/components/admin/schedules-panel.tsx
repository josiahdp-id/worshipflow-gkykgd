import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { ScheduleCsvImport } from "./schedule-csv-import";
import { BulkAssign } from "./bulk-assign";
import { AssignmentCsvImport } from "./assignment-csv-import";
import { MemberOptions } from "./member-options";
import { useEligibleMembers } from "@/lib/eligible-members";
import { isActiveSchedule } from "@/lib/archive";

type Model = { id: string; name: string };
type Role = { id: string; name: string; position: number };
type Schedule = {
  id: string;
  service_date: string;
  service_time: string;
  service_model_id: string | null;
  sermon_topic: string;
  bible_verses: string;
  archived_at: string | null;
};

type Assignment = {
  id: string;
  schedule_id: string;
  service_role_id: string;
  user_id: string;
};

const inputClass =
  "w-full border border-input bg-background px-3 py-2 text-sm outline-none focus:border-foreground";

export function SchedulesPanel() {
  const qc = useQueryClient();
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [modelId, setModelId] = useState("");
  const [topic, setTopic] = useState("");
  const [verses, setVerses] = useState("");
  const [openId, setOpenId] = useState<string | null>(null);

  const models = useQuery({
    queryKey: ["service_models"],
    queryFn: async () => {
      const { data, error } = await supabase.from("service_models").select("id,name").order("name");
      if (error) throw error;
      return data as Model[];
    },
  });

  const roles = useQuery({
    queryKey: ["service_roles"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("service_roles")
        .select("id,name,position")
        .order("position");
      if (error) throw error;
      return data as Role[];
    },
  });

  const members = useQuery({
    queryKey: ["members_simple"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("profiles")
        .select("id,display_name")
        .order("display_name");
      if (error) throw error;
      return data as Member[];
    },
  });

  const schedules = useQuery({
    queryKey: ["service_schedules"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("service_schedules")
        .select("id,service_date,service_time,service_model_id,sermon_topic,bible_verses")
        .order("service_date")
        .order("service_time");
      if (error) throw error;
      return data as Schedule[];
    },
  });

  const assignments = useQuery({
    queryKey: ["schedule_assignments"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("schedule_assignments")
        .select("id,schedule_id,service_role_id,user_id");
      if (error) throw error;
      return data as Assignment[];
    },
  });

  const refreshSchedules = () => {
    void qc.invalidateQueries({ queryKey: ["service_schedules"] });
  };

  const createSchedule = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from("service_schedules").insert({
        service_date: date,
        service_time: time.length === 5 ? `${time}:00` : time,
        service_model_id: modelId || null,
        sermon_topic: topic.trim(),
        bible_verses: verses.trim(),
      });
      if (error) throw error;
    },
    onSuccess: () => {
      setTopic("");
      setVerses("");
      refreshSchedules();
    },
  });

  const deleteSchedule = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("service_schedules").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: refreshSchedules,
  });

  const updateSchedule = useMutation({
    mutationFn: async ({ id, patch }: { id: string; patch: Partial<Schedule> }) => {
      const { error } = await supabase.from("service_schedules").update(patch).eq("id", id);
      if (error) throw error;
    },
    onSuccess: refreshSchedules,
  });

  const setAssignment = useMutation({
    mutationFn: async ({
      scheduleId,
      roleId,
      userId,
      existingId,
    }: {
      scheduleId: string;
      roleId: string;
      userId: string;
      existingId?: string;
    }) => {
      if (!userId) {
        if (existingId) {
          const { error } = await supabase
            .from("schedule_assignments")
            .delete()
            .eq("id", existingId);
          if (error) throw error;
        }
        return;
      }
      if (existingId) {
        const { error } = await supabase
          .from("schedule_assignments")
          .update({ user_id: userId })
          .eq("id", existingId);
        if (error) throw error;
      } else {
        const { error } = await supabase
          .from("schedule_assignments")
          .insert({ schedule_id: scheduleId, service_role_id: roleId, user_id: userId });
        if (error) throw error;
      }
    },
    onSuccess: () => void qc.invalidateQueries({ queryKey: ["schedule_assignments"] }),
  });

  const modelName = (id: string | null) =>
    models.data?.find((m) => m.id === id)?.name ?? "No model";

  return (
    <div className="space-y-10">
      <div className="grid grid-cols-1 gap-10 lg:grid-cols-[380px_1fr]">
        <section className="border border-border">
          <div className="border-b border-border px-6 py-4">
            <h2 className="label-micro">New schedule</h2>
          </div>
          <form
            className="space-y-4 px-6 py-5"
            onSubmit={(e) => {
              e.preventDefault();
              if (date && time) createSchedule.mutate();
            }}
          >
            <div className="grid grid-cols-2 gap-3">
              <label className="space-y-2">
                <span className="label-micro block">Date</span>
                <input
                  type="date"
                  className={inputClass}
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                />
              </label>
              <label className="space-y-2">
                <span className="label-micro block">Time</span>
                <input
                  type="time"
                  className={inputClass}
                  value={time}
                  onChange={(e) => setTime(e.target.value)}
                />
              </label>
            </div>
            <label className="block space-y-2">
              <span className="label-micro block">Service model</span>
              <select
                className={inputClass}
                value={modelId}
                onChange={(e) => setModelId(e.target.value)}
              >
                <option value="">Select a model</option>
                {models.data?.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="block space-y-2">
              <span className="label-micro block">Sermon topic</span>
              <input
                className={inputClass}
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                placeholder="The Good Shepherd"
              />
            </label>
            <label className="block space-y-2">
              <span className="label-micro block">Bible verses</span>
              <input
                className={inputClass}
                value={verses}
                onChange={(e) => setVerses(e.target.value)}
                placeholder="John 10:1-18"
              />
            </label>
            <button
              type="submit"
              disabled={createSchedule.isPending}
              className="label-micro w-full bg-foreground px-4 py-3 text-background hover:opacity-80 disabled:opacity-40"
            >
              Create schedule
            </button>
            {createSchedule.error && (
              <p className="text-xs" role="alert">
                {(createSchedule.error as Error).message}
              </p>
            )}
          </form>
        </section>

        <div className="space-y-10">
          <ScheduleCsvImport models={models.data ?? []} onDone={refreshSchedules} />

          <BulkAssign
            roles={roles.data ?? []}
            members={members.data ?? []}
            schedules={schedules.data ?? []}
            assignments={assignments.data ?? []}
          />



          <section className="border border-border">
            <div className="border-b border-border px-6 py-4">
              <h2 className="label-micro">Schedules</h2>
            </div>
            {schedules.isLoading && (
              <p className="px-6 py-6 text-sm text-muted-foreground">Loading…</p>
            )}
            {schedules.data?.length === 0 && (
              <p className="px-6 py-6 text-sm text-muted-foreground">No schedules yet.</p>
            )}
            <ul>
              {schedules.data?.map((s) => {
                const open = openId === s.id;
                return (
                  <li key={s.id} className="border-b border-border">
                    <div className="flex flex-wrap items-center justify-between gap-4 px-6 py-4">
                      <button
                        onClick={() => setOpenId(open ? null : s.id)}
                        className="flex-1 text-left"
                      >
                        <span className="label-micro text-muted-foreground">
                          {s.service_date} · {s.service_time.slice(0, 5)} · {modelName(s.service_model_id)}
                        </span>
                        <span className="mt-1 block text-sm">
                          {s.sermon_topic || "Untitled service"}
                        </span>
                        {s.bible_verses && (
                          <span className="mt-1 block text-xs text-muted-foreground">
                            {s.bible_verses}
                          </span>
                        )}
                      </button>
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => setOpenId(open ? null : s.id)}
                          className="label-micro border border-border px-3 py-2 hover:bg-accent"
                        >
                          {open ? "Close" : "Assign"}
                        </button>
                        <button
                          onClick={() => deleteSchedule.mutate(s.id)}
                          className="label-micro border border-border px-3 py-2 hover:bg-accent"
                        >
                          Delete
                        </button>
                      </div>
                    </div>

                    {open && (
                      <div className="space-y-5 border-t border-border bg-accent/40 px-6 py-5">
                        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                          <label className="space-y-2">
                            <span className="label-micro block">Sermon topic</span>
                            <input
                              className={inputClass}
                              defaultValue={s.sermon_topic}
                              onBlur={(e) =>
                                updateSchedule.mutate({
                                  id: s.id,
                                  patch: { sermon_topic: e.target.value },
                                })
                              }
                            />
                          </label>
                          <label className="space-y-2">
                            <span className="label-micro block">Bible verses</span>
                            <input
                              className={inputClass}
                              defaultValue={s.bible_verses}
                              onBlur={(e) =>
                                updateSchedule.mutate({
                                  id: s.id,
                                  patch: { bible_verses: e.target.value },
                                })
                              }
                            />
                          </label>
                        </div>

                        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                          {roles.data?.map((r) => {
                            const existing = assignments.data?.find(
                              (a) => a.schedule_id === s.id && a.service_role_id === r.id,
                            );
                            return (
                              <label key={r.id} className="space-y-2">
                                <span className="label-micro block">{r.name}</span>
                                <select
                                  className={inputClass}
                                  value={existing?.user_id ?? ""}
                                  onChange={(e) =>
                                    setAssignment.mutate({
                                      scheduleId: s.id,
                                      roleId: r.id,
                                      userId: e.target.value,
                                      ...(existing ? { existingId: existing.id } : {}),
                                    })
                                  }
                                >
                                  <option value="">Unassigned</option>
                                  {members.data?.map((m) => (
                                    <option key={m.id} value={m.id}>
                                      {m.display_name}
                                    </option>
                                  ))}
                                </select>
                              </label>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          </section>
        </div>
      </div>
    </div>
  );
}
