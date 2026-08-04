import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { deleteArchivedSchedules } from "@/lib/members.functions";
import { isArchived, todayISO } from "@/lib/archive";

type Schedule = {
  id: string;
  service_date: string;
  service_time: string;
  service_model_id: string | null;
  sermon_topic: string;
  archived_at: string | null;
};

export function ArchivePanel() {
  const qc = useQueryClient();
  const [selected, setSelected] = useState<string[]>([]);
  const [confirming, setConfirming] = useState(false);
  const [done, setDone] = useState<string | null>(null);

  const models = useQuery({
    queryKey: ["service_models"],
    queryFn: async () => {
      const { data, error } = await supabase.from("service_models").select("id,name").order("name");
      if (error) throw error;
      return data;
    },
  });

  const schedules = useQuery({
    queryKey: ["service_schedules_all"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("service_schedules")
        .select("id,service_date,service_time,service_model_id,sermon_topic,archived_at")
        .order("service_date", { ascending: false });
      if (error) throw error;
      return data as Schedule[];
    },
  });

  const archived = (schedules.data ?? []).filter(isArchived);

  const refresh = () => {
    void qc.invalidateQueries({ queryKey: ["service_schedules_all"] });
    void qc.invalidateQueries({ queryKey: ["service_schedules"] });
  };

  const unarchive = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from("service_schedules")
        .update({ archived_at: null, service_date: todayISO() })
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: refresh,
  });

  const bulkDelete = useMutation({
    mutationFn: async () => deleteArchivedSchedules({ data: { ids: selected } }),
    onSuccess: (res) => {
      setDone(`Deleted ${res.deleted} archived service(s).`);
      setSelected([]);
      setConfirming(false);
      refresh();
    },
  });

  const modelName = (id: string | null) =>
    models.data?.find((m) => m.id === id)?.name ?? "No model";

  const toggle = (id: string) =>
    setSelected((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));

  return (
    <section className="border border-border">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-6 py-4">
        <h2 className="label-micro">Archive ({archived.length})</h2>
        <div className="flex gap-2">
          <button
            onClick={() => setSelected(archived.map((s) => s.id))}
            className="label-micro border border-border px-3 py-1 hover:bg-accent"
          >
            All
          </button>
          <button
            onClick={() => setSelected([])}
            className="label-micro border border-border px-3 py-1 hover:bg-accent"
          >
            None
          </button>
        </div>
      </div>

      <p className="border-b border-border px-6 py-4 text-sm text-muted-foreground">
        Services move here automatically the day after they happen.
      </p>

      {schedules.isLoading && <p className="px-6 py-6 text-sm text-muted-foreground">Loading…</p>}
      {!schedules.isLoading && archived.length === 0 && (
        <p className="px-6 py-6 text-sm text-muted-foreground">Nothing archived yet.</p>
      )}

      <ul>
        {archived.map((s) => (
          <li
            key={s.id}
            className="flex flex-wrap items-center justify-between gap-4 border-b border-border px-6 py-4 last:border-b-0"
          >
            <label className="flex flex-1 cursor-pointer items-center gap-3">
              <input
                type="checkbox"
                className="h-4 w-4 accent-foreground"
                checked={selected.includes(s.id)}
                onChange={() => toggle(s.id)}
              />
              <span>
                <span className="label-micro block text-muted-foreground">
                  {s.service_date} · {s.service_time.slice(0, 5)} · {modelName(s.service_model_id)}
                </span>
                <span className="mt-1 block text-sm">{s.sermon_topic || "Untitled service"}</span>
              </span>
            </label>
            <button
              onClick={() => unarchive.mutate(s.id)}
              className="label-micro border border-border px-3 py-2 hover:bg-accent"
            >
              Un-archive
            </button>
          </li>
        ))}
      </ul>

      <div className="flex flex-wrap items-center gap-4 px-6 py-5">
        {!confirming ? (
          <button
            disabled={selected.length === 0}
            onClick={() => setConfirming(true)}
            className="label-micro bg-foreground px-5 py-3 text-background hover:opacity-80 disabled:opacity-40"
          >
            Delete {selected.length} selected
          </button>
        ) : (
          <>
            <span className="text-sm">
              Delete {selected.length} archived service(s) and their liturgy and assignments?
            </span>
            <button
              onClick={() => bulkDelete.mutate()}
              disabled={bulkDelete.isPending}
              className="label-micro bg-foreground px-5 py-3 text-background hover:opacity-80 disabled:opacity-40"
            >
              {bulkDelete.isPending ? "Deleting…" : "Yes, delete"}
            </button>
            <button
              onClick={() => setConfirming(false)}
              className="label-micro border border-border px-4 py-3 hover:bg-accent"
            >
              Cancel
            </button>
          </>
        )}
        {done && <span className="text-xs text-muted-foreground">{done}</span>}
        {bulkDelete.error && (
          <span className="text-xs" role="alert">
            {(bulkDelete.error as Error).message}
          </span>
        )}
      </div>
    </section>
  );
}
