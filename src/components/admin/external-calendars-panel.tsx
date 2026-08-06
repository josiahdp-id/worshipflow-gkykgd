import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";

type Feed = { id: string; name: string; ics_url: string; is_active: boolean };

const inputClass =
  "w-full border border-input bg-background px-3 py-2 text-sm outline-none focus:border-foreground";

export function ExternalCalendarsPanel() {
  const qc = useQueryClient();
  const [name, setName] = useState("");
  const [url, setUrl] = useState("");

  const feeds = useQuery({
    queryKey: ["external_calendars"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("external_calendars")
        .select("id,name,ics_url,is_active")
        .order("created_at");
      if (error) throw error;
      return data as Feed[];
    },
  });

  const refresh = () => {
    void qc.invalidateQueries({ queryKey: ["external_calendars"] });
    void qc.invalidateQueries({ queryKey: ["calendar_external"] });
  };

  const addFeed = useMutation({
    mutationFn: async () => {
      const { error } = await supabase
        .from("external_calendars")
        .insert({ name: name.trim(), ics_url: url.trim() });
      if (error) throw error;
    },
    onSuccess: () => {
      setName("");
      setUrl("");
      refresh();
    },
  });

  const updateFeed = useMutation({
    mutationFn: async ({ id, patch }: { id: string; patch: Partial<Feed> }) => {
      const { error } = await supabase.from("external_calendars").update(patch).eq("id", id);
      if (error) throw error;
    },
    onSuccess: refresh,
  });

  const deleteFeed = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("external_calendars").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: refresh,
  });

  return (
    <div className="space-y-8">
      <section className="border border-border">
        <div className="border-b border-border px-6 py-4">
          <h2 className="label-micro">Add a calendar feed</h2>
          <p className="mt-2 text-xs text-muted-foreground">
            Paste a public iCal/ICS link (Google Calendar → Settings → Secret/Public address in iCal
            format). Feeds are read-only and visible to everyone.
          </p>
        </div>
        <form
          className="grid grid-cols-1 gap-3 px-6 py-5 md:grid-cols-[240px_1fr_auto]"
          onSubmit={(e) => {
            e.preventDefault();
            if (name.trim() && url.trim()) addFeed.mutate();
          }}
        >
          <input
            className={inputClass}
            placeholder="Calendar name"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
          <input
            className={inputClass}
            placeholder="https://calendar.google.com/…/basic.ics"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
          />
          <button
            type="submit"
            disabled={addFeed.isPending}
            className="label-micro bg-foreground px-5 py-3 text-background hover:opacity-80 disabled:opacity-40"
          >
            Add
          </button>
          {addFeed.error && (
            <p className="text-xs md:col-span-3" role="alert">
              {(addFeed.error as Error).message}
            </p>
          )}
        </form>
      </section>

      <section className="border border-border">
        <div className="border-b border-border px-6 py-4">
          <h2 className="label-micro">Connected calendars</h2>
        </div>
        {feeds.isLoading && <p className="px-6 py-5 text-sm text-muted-foreground">Loading…</p>}
        {feeds.data?.length === 0 && (
          <p className="px-6 py-5 text-sm text-muted-foreground">No external calendars yet.</p>
        )}
        <ul>
          {feeds.data?.map((f) => (
            <li
              key={f.id}
              className="grid grid-cols-1 gap-3 border-b border-border px-6 py-4 last:border-b-0 md:grid-cols-[240px_1fr_auto_auto] md:items-center"
            >
              <input
                className={inputClass}
                value={f.name}
                onChange={(e) => updateFeed.mutate({ id: f.id, patch: { name: e.target.value } })}
              />
              <span className="truncate text-xs text-muted-foreground">{f.ics_url}</span>
              <label className="label-micro flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={f.is_active}
                  onChange={(e) =>
                    updateFeed.mutate({ id: f.id, patch: { is_active: e.target.checked } })
                  }
                />
                Active
              </label>
              <button
                onClick={() => deleteFeed.mutate(f.id)}
                className="label-micro border border-border px-3 py-2 hover:bg-accent"
              >
                Delete
              </button>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
