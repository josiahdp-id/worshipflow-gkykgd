import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { importSongsFromSheet } from "@/lib/songs-sheet.functions";

type Song = { id: string; title: string; author: string; default_key: string; lyrics: string };
type Config = {
  id: string;
  spreadsheet_id: string;
  sheet_range: string;
  col_title: string;
  col_author: string;
  col_key: string;
  col_lyrics: string;
  last_import_at: string | null;
};

const inputClass =
  "w-full border border-input bg-background px-3 py-2 text-sm outline-none focus:border-foreground";

export function SongLibrary({ canEdit, isAdmin }: { canEdit: boolean; isAdmin: boolean }) {
  const qc = useQueryClient();
  const [search, setSearch] = useState("");
  const [title, setTitle] = useState("");
  const [author, setAuthor] = useState("");
  const [songKey, setSongKey] = useState("");
  const [lyrics, setLyrics] = useState("");
  const [editing, setEditing] = useState<string | null>(null);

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

  const refresh = () => void qc.invalidateQueries({ queryKey: ["songs"] });

  const addSong = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from("songs").insert({
        title: title.trim(),
        author: author.trim(),
        default_key: songKey.trim(),
        lyrics,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      setTitle("");
      setAuthor("");
      setSongKey("");
      setLyrics("");
      refresh();
    },
  });

  const saveSong = useMutation({
    mutationFn: async ({ id, patch }: { id: string; patch: Partial<Song> }) => {
      const { error } = await supabase.from("songs").update(patch).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      setEditing(null);
      refresh();
    },
  });

  const removeSong = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("songs").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: refresh,
  });

  const q = search.trim().toLowerCase();
  const visible = (songs.data ?? []).filter(
    (s) => !q || s.title.toLowerCase().includes(q) || s.author.toLowerCase().includes(q),
  );

  return (
    <div className="space-y-10">
      {isAdmin && <SheetSource />}

      {canEdit && (
        <section className="border border-border">
          <div className="border-b border-border px-6 py-4">
            <h2 className="label-micro">Add song</h2>
          </div>
          <form
            className="grid grid-cols-1 gap-3 px-6 py-5 md:grid-cols-3"
            onSubmit={(e) => {
              e.preventDefault();
              if (title.trim()) addSong.mutate();
            }}
          >
            <input
              className={inputClass}
              placeholder="Title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
            <input
              className={inputClass}
              placeholder="Author"
              value={author}
              onChange={(e) => setAuthor(e.target.value)}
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
              value={lyrics}
              onChange={(e) => setLyrics(e.target.value)}
            />
            <button
              type="submit"
              disabled={addSong.isPending}
              className="label-micro border border-border px-4 py-3 hover:bg-accent disabled:opacity-40"
            >
              Add song
            </button>
          </form>
        </section>
      )}

      <section className="border border-border">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-6 py-4">
          <h2 className="label-micro">Songs ({visible.length})</h2>
          <input
            className="w-56 border border-input bg-background px-3 py-2 text-sm outline-none focus:border-foreground"
            placeholder="Search title or author"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        {songs.isLoading && <p className="px-6 py-6 text-sm text-muted-foreground">Loading…</p>}
        {!songs.isLoading && visible.length === 0 && (
          <p className="px-6 py-6 text-sm text-muted-foreground">No songs yet.</p>
        )}
        <ul>
          {visible.map((s) => (
            <li key={s.id} className="border-b border-border last:border-b-0">
              <div className="flex flex-wrap items-center justify-between gap-4 px-6 py-4">
                <div>
                  <span className="text-sm">{s.title}</span>
                  <span className="label-micro ml-3 text-muted-foreground">
                    {[s.author, s.default_key].filter(Boolean).join(" · ")}
                  </span>
                </div>
                {canEdit && (
                  <div className="flex gap-2">
                    <button
                      onClick={() => setEditing(editing === s.id ? null : s.id)}
                      className="label-micro border border-border px-3 py-2 hover:bg-accent"
                    >
                      {editing === s.id ? "Close" : "Edit"}
                    </button>
                    <button
                      onClick={() => removeSong.mutate(s.id)}
                      className="label-micro border border-border px-3 py-2 hover:bg-accent"
                    >
                      Delete
                    </button>
                  </div>
                )}
              </div>
              {editing === s.id && (
                <div className="grid grid-cols-1 gap-3 border-t border-border bg-accent/40 px-6 py-5 md:grid-cols-3">
                  <input
                    className={inputClass}
                    defaultValue={s.title}
                    onBlur={(e) => saveSong.mutate({ id: s.id, patch: { title: e.target.value } })}
                  />
                  <input
                    className={inputClass}
                    defaultValue={s.author}
                    onBlur={(e) => saveSong.mutate({ id: s.id, patch: { author: e.target.value } })}
                  />
                  <input
                    className={inputClass}
                    defaultValue={s.default_key}
                    onBlur={(e) =>
                      saveSong.mutate({ id: s.id, patch: { default_key: e.target.value } })
                    }
                  />
                  <textarea
                    className={`${inputClass} md:col-span-3`}
                    rows={6}
                    defaultValue={s.lyrics}
                    onBlur={(e) => saveSong.mutate({ id: s.id, patch: { lyrics: e.target.value } })}
                  />
                </div>
              )}
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

function SheetSource() {
  const qc = useQueryClient();
  const [msg, setMsg] = useState<string | null>(null);
  const [errors, setErrors] = useState<string[]>([]);

  const config = useQuery({
    queryKey: ["song_source_config"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("song_source_config")
        .select("*")
        .limit(1)
        .maybeSingle();
      if (error) throw error;
      return (data as Config | null) ?? null;
    },
  });

  const save = useMutation({
    mutationFn: async (patch: Partial<Config>) => {
      if (config.data) {
        const { error } = await supabase
          .from("song_source_config")
          .update(patch)
          .eq("id", config.data.id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from("song_source_config").insert(patch);
        if (error) throw error;
      }
    },
    onSuccess: () => void qc.invalidateQueries({ queryKey: ["song_source_config"] }),
  });

  const runImport = useMutation({
    mutationFn: async () => importSongsFromSheet(),
    onSuccess: (res) => {
      setErrors(res.errors);
      setMsg(`Added ${res.imported}, updated ${res.updated}.`);
      void qc.invalidateQueries({ queryKey: ["songs"] });
      void qc.invalidateQueries({ queryKey: ["song_source_config"] });
    },
    onError: (e) => setErrors([e instanceof Error ? e.message : "Import failed."]),
  });

  const c = config.data;

  return (
    <section className="border border-border">
      <div className="border-b border-border px-6 py-4">
        <h2 className="label-micro">Google Sheet source</h2>
      </div>
      <div className="space-y-4 px-6 py-5">
        <p className="text-sm text-muted-foreground">
          Link a sheet and import songs from it. The import is read-only — songs edited here are
          never written back to the sheet.
        </p>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          <label className="space-y-2">
            <span className="label-micro block">Spreadsheet ID or URL</span>
            <input
              className={inputClass}
              defaultValue={c?.spreadsheet_id ?? ""}
              placeholder="1BxiMVs0XRA5nFMdKvBdBZjgmUUqptlbs74OgVE2upms"
              onBlur={(e) => {
                const raw = e.target.value.trim();
                const match = raw.match(/\/d\/([a-zA-Z0-9-_]+)/);
                save.mutate({ spreadsheet_id: match ? match[1] : raw });
              }}
            />
          </label>
          <label className="space-y-2">
            <span className="label-micro block">Range</span>
            <input
              className={inputClass}
              defaultValue={c?.sheet_range ?? "Sheet1!A1:D1000"}
              onBlur={(e) => save.mutate({ sheet_range: e.target.value.trim() })}
            />
          </label>
        </div>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          {(
            [
              ["col_title", "Title column"],
              ["col_author", "Author column"],
              ["col_key", "Key column"],
              ["col_lyrics", "Lyrics column"],
            ] as const
          ).map(([field, label]) => (
            <label key={field} className="space-y-2">
              <span className="label-micro block">{label}</span>
              <input
                className={inputClass}
                defaultValue={(c?.[field] as string) ?? ""}
                onBlur={(e) => save.mutate({ [field]: e.target.value.trim() } as Partial<Config>)}
              />
            </label>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-4">
          <button
            onClick={() => {
              setMsg(null);
              setErrors([]);
              runImport.mutate();
            }}
            disabled={runImport.isPending}
            className="label-micro bg-foreground px-5 py-3 text-background hover:opacity-80 disabled:opacity-40"
          >
            {runImport.isPending ? "Importing…" : "Import from Sheet"}
          </button>
          {c?.last_import_at && (
            <span className="text-xs text-muted-foreground">
              Last import {new Date(c.last_import_at).toLocaleString()}
            </span>
          )}
          {msg && <span className="text-xs text-muted-foreground">{msg}</span>}
        </div>
        {errors.length > 0 && (
          <ul className="border border-border px-4 py-3 text-xs" role="alert">
            {errors.map((e, i) => (
              <li key={i}>{e}</li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
