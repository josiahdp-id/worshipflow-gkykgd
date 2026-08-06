import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { isActiveSchedule } from "@/lib/archive";
import { ServiceCalendar } from "@/components/calendar/service-calendar";
import { useAuth } from "@/hooks/use-auth";


type Schedule = {
  id: string;
  service_date: string;
  service_time: string;
  service_model_id: string | null;
  sermon_topic: string;
  bible_verses: string;
  archived_at: string | null;
};

type Song = { id: string; title: string; author: string; default_key: string; lyrics: string };
type Item = {
  id: string;
  service_schedule_id: string | null;
  label: string;
  kind: string;
  position: number;
  content: string;
  song_id: string | null;
};

const inputClass =
  "w-full border border-input bg-background px-3 py-2 text-sm outline-none focus:border-foreground";

export function CommitteeWorkspace() {
  const qc = useQueryClient();
  const [activeId, setActiveId] = useState<string | null>(null);
  const [songTitle, setSongTitle] = useState("");
  const [songAuthor, setSongAuthor] = useState("");
  const [songKey, setSongKey] = useState("");
  const [songLyrics, setSongLyrics] = useState("");
  const [syncMsg, setSyncMsg] = useState<string | null>(null);

  const schedules = useQuery({
    queryKey: ["service_schedules"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("service_schedules")
        .select("id,service_date,service_time,service_model_id,sermon_topic,bible_verses,archived_at")
        .order("service_date")
        .order("service_time");
      if (error) throw error;
      return (data as Schedule[]).filter(isActiveSchedule);
    },
  });


  const songs = useQuery({
    queryKey: ["songs"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("songs")
        .select("id,title,author,default_key,lyrics")
        .order("title");
      if (error) throw error;
      return data as Song[];
    },
  });

  const active = schedules.data?.find((s) => s.id === activeId) ?? null;

  const items = useQuery({
    queryKey: ["liturgy_items", activeId],
    enabled: !!activeId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("liturgy_items")
        .select("id,service_schedule_id,label,kind,position,content,song_id")
        .eq("service_schedule_id", activeId!)
        .order("position");
      if (error) throw error;
      return data as Item[];
    },
  });

  const sameDate = useMemo(
    () =>
      active
        ? (schedules.data ?? []).filter(
            (s) => s.service_date === active.service_date && s.id !== active.id,
          )
        : [],
    [active, schedules.data],
  );

  const refreshItems = () => void qc.invalidateQueries({ queryKey: ["liturgy_items", activeId] });

  const loadFromModel = useMutation({
    mutationFn: async () => {
      if (!active?.service_model_id) throw new Error("This schedule has no service model.");
      const { data: comps, error } = await supabase
        .from("service_model_components")
        .select("label,kind,position")
        .eq("service_model_id", active.service_model_id)
        .order("position");
      if (error) throw error;
      if (!comps || comps.length === 0) throw new Error("The service model has no components.");
      const { error: insErr } = await supabase.from("liturgy_items").insert(
        comps.map((c) => ({
          service_schedule_id: active.id,
          label: c.label,
          kind: c.kind,
          position: c.position,
        })),
      );
      if (insErr) throw insErr;
    },
    onSuccess: refreshItems,
  });

  const clearItems = useMutation({
    mutationFn: async () => {
      const { error } = await supabase
        .from("liturgy_items")
        .delete()
        .eq("service_schedule_id", activeId!);
      if (error) throw error;
    },
    onSuccess: refreshItems,
  });

  const updateItem = useMutation({
    mutationFn: async ({ id, patch }: { id: string; patch: Partial<Item> }) => {
      const { error } = await supabase.from("liturgy_items").update(patch).eq("id", id);
      if (error) throw error;
    },
    onSuccess: refreshItems,
  });

  const createSong = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from("songs").insert({
        title: songTitle.trim(),
        author: songAuthor.trim(),
        default_key: songKey.trim(),
        lyrics: songLyrics,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      setSongTitle("");
      setSongAuthor("");
      setSongKey("");
      setSongLyrics("");
      void qc.invalidateQueries({ queryKey: ["songs"] });
    },
  });

  const syncSongs = useMutation({
    mutationFn: async () => {
      const source = items.data ?? [];
      if (!active || source.length === 0) throw new Error("Nothing to sync yet.");
      for (const target of sameDate) {
        const { error: delErr } = await supabase
          .from("liturgy_items")
          .delete()
          .eq("service_schedule_id", target.id);
        if (delErr) throw delErr;
        const { error: insErr } = await supabase.from("liturgy_items").insert(
          source.map((i) => ({
            service_schedule_id: target.id,
            label: i.label,
            kind: i.kind,
            position: i.position,
            content: i.content,
            song_id: i.song_id,
          })),
        );
        if (insErr) throw insErr;
      }
      return sameDate.length;
    },
    onSuccess: (n) => {
      setSyncMsg(`Synced to ${n} other service(s) on this date.`);
      void qc.invalidateQueries({ queryKey: ["liturgy_items"] });
    },
  });

  const songLabel = (id: string | null) => songs.data?.find((s) => s.id === id)?.title ?? "";

  return (
    <div className="grid grid-cols-1 gap-10 lg:grid-cols-[320px_1fr]">
      <section className="border border-border">
        <div className="border-b border-border px-6 py-4">
          <h2 className="label-micro">Services</h2>
        </div>
        {schedules.isLoading && <p className="px-6 py-5 text-sm text-muted-foreground">Loading…</p>}
        {schedules.data?.length === 0 && (
          <p className="px-6 py-5 text-sm text-muted-foreground">No schedules yet.</p>
        )}
        <ul>
          {schedules.data?.map((s) => (
            <li key={s.id} className="border-b border-border last:border-b-0">
              <button
                onClick={() => {
                  setActiveId(s.id);
                  setSyncMsg(null);
                }}
                className={`w-full px-6 py-4 text-left ${
                  activeId === s.id ? "bg-foreground text-background" : "hover:bg-accent"
                }`}
              >
                <span className="label-micro block opacity-70">
                  {s.service_date} · {s.service_time.slice(0, 5)}
                </span>
                <span className="mt-1 block text-sm">{s.sermon_topic || "Untitled service"}</span>
              </button>
            </li>
          ))}
        </ul>
      </section>

      <div className="space-y-10">
        {!active && (
          <p className="text-sm text-muted-foreground">Select a service to assign its songs.</p>
        )}

        {active && (
          <>
            <section className="border border-border">
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border px-6 py-4">
                <div>
                  <h2 className="label-micro">Service order</h2>
                  <p className="mt-1 text-sm">
                    {active.service_date} · {active.service_time.slice(0, 5)}
                    {active.sermon_topic ? ` · ${active.sermon_topic}` : ""}
                  </p>
                  {active.bible_verses && (
                    <p className="text-xs text-muted-foreground">{active.bible_verses}</p>
                  )}
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    onClick={() => loadFromModel.mutate()}
                    disabled={loadFromModel.isPending}
                    className="label-micro border border-border px-3 py-2 hover:bg-accent disabled:opacity-40"
                  >
                    Load from model
                  </button>
                  <button
                    onClick={() => clearItems.mutate()}
                    disabled={clearItems.isPending || (items.data?.length ?? 0) === 0}
                    className="label-micro border border-border px-3 py-2 hover:bg-accent disabled:opacity-40"
                  >
                    Clear
                  </button>
                </div>
              </div>

              {loadFromModel.error && (
                <p className="px-6 pt-4 text-xs" role="alert">
                  {(loadFromModel.error as Error).message}
                </p>
              )}

              {(items.data?.length ?? 0) === 0 ? (
                <p className="px-6 py-6 text-sm text-muted-foreground">
                  No liturgy yet — load the default components from the service model.
                </p>
              ) : (
                <ul>
                  {items.data?.map((i) => (
                    <li
                      key={i.id}
                      className="grid grid-cols-1 gap-3 border-b border-border px-6 py-4 md:grid-cols-[1fr_1fr] md:items-center"
                    >
                      <div>
                        <span className="label-micro text-muted-foreground">
                          {i.position}. {i.kind}
                        </span>
                        <p className="mt-1 text-sm">{i.label}</p>
                        {i.song_id && (
                          <p className="text-xs text-muted-foreground">{songLabel(i.song_id)}</p>
                        )}
                      </div>
                      <label className="space-y-2">
                        <span className="label-micro block">Song</span>
                        <select
                          className={inputClass}
                          value={i.song_id ?? ""}
                          onChange={(e) =>
                            updateItem.mutate({
                              id: i.id,
                              patch: { song_id: e.target.value || null },
                            })
                          }
                        >
                          <option value="">No song</option>
                          {songs.data?.map((s) => (
                            <option key={s.id} value={s.id}>
                              {s.title}
                              {s.default_key ? ` (${s.default_key})` : ""}
                            </option>
                          ))}
                        </select>
                      </label>
                    </li>
                  ))}
                </ul>
              )}

              <div className="flex flex-wrap items-center gap-4 px-6 py-5">
                <button
                  onClick={() => {
                    setSyncMsg(null);
                    syncSongs.mutate();
                  }}
                  disabled={syncSongs.isPending || sameDate.length === 0}
                  className="label-micro bg-foreground px-5 py-3 text-background hover:opacity-80 disabled:opacity-40"
                >
                  {syncSongs.isPending
                    ? "Syncing…"
                    : `Sync to ${sameDate.length} other service(s) on this date`}
                </button>
                {syncMsg && <span className="text-xs text-muted-foreground">{syncMsg}</span>}
                {syncSongs.error && (
                  <span className="text-xs" role="alert">
                    {(syncSongs.error as Error).message}
                  </span>
                )}
              </div>
            </section>

            <section className="border border-border">
              <div className="border-b border-border px-6 py-4">
                <h2 className="label-micro">Song library</h2>
              </div>
              <form
                className="grid grid-cols-1 gap-3 px-6 py-5 md:grid-cols-3"
                onSubmit={(e) => {
                  e.preventDefault();
                  if (songTitle.trim()) createSong.mutate();
                }}
              >
                <input
                  className={inputClass}
                  placeholder="Title"
                  value={songTitle}
                  onChange={(e) => setSongTitle(e.target.value)}
                />
                <input
                  className={inputClass}
                  placeholder="Author"
                  value={songAuthor}
                  onChange={(e) => setSongAuthor(e.target.value)}
                />
                <input
                  className={inputClass}
                  placeholder="Key"
                  value={songKey}
                  onChange={(e) => setSongKey(e.target.value)}
                />
                <textarea
                  className={`${inputClass} md:col-span-3`}
                  rows={4}
                  placeholder="Lyrics"
                  value={songLyrics}
                  onChange={(e) => setSongLyrics(e.target.value)}
                />
                <button
                  type="submit"
                  disabled={createSong.isPending}
                  className="label-micro border border-border px-4 py-3 hover:bg-accent disabled:opacity-40 md:col-span-1"
                >
                  Add song
                </button>
              </form>
              <ul className="border-t border-border">
                {songs.data?.map((s) => (
                  <li key={s.id} className="border-b border-border px-6 py-3 last:border-b-0">
                    <span className="text-sm">{s.title}</span>
                    <span className="label-micro ml-3 text-muted-foreground">
                      {[s.author, s.default_key].filter(Boolean).join(" · ")}
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          </>
        )}
      </div>
    </div>
  );
}
