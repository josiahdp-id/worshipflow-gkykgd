import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { SongCsvImport } from "@/components/songs/song-csv-import";
import {
  LANGUAGES,
  LANGUAGE_BADGE,
  LANGUAGE_LABEL,
  type SongLanguage,
} from "@/lib/song-lyrics";

type Song = { id: string; title: string; author: string; default_key: string };
type LyricRow = { id: string; song_id: string; language: string; lyrics: string };

const inputClass =
  "w-full border border-input bg-background px-3 py-2 text-sm outline-none focus:border-foreground";
const btnClass = "label-micro border border-border px-3 py-2 hover:bg-accent disabled:opacity-40";

type SortKey = "title" | "author" | "key" | "most_used" | "recent";

export function SongLibrary({ canEdit, isAdmin }: { canEdit: boolean; isAdmin: boolean }) {
  const qc = useQueryClient();
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState<SortKey>("title");
  const [langFilter, setLangFilter] = useState<"" | SongLanguage>("");
  const [expanded, setExpanded] = useState<string | null>(null);

  const [title, setTitle] = useState("");
  const [author, setAuthor] = useState("");
  const [songKey, setSongKey] = useState("");
  const [newLang, setNewLang] = useState<SongLanguage>("indonesian");
  const [newLyrics, setNewLyrics] = useState("");
  const [error, setError] = useState<string | null>(null);

  const songs = useQuery({
    queryKey: ["songs"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("songs")
        .select("id,title,author,default_key")
        .order("title");
      if (error) throw error;
      return data as Song[];
    },
  });

  const lyrics = useQuery({
    queryKey: ["song_lyrics"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("song_lyrics")
        .select("id,song_id,language,lyrics");
      if (error) throw error;
      return data as LyricRow[];
    },
  });

  const usage = useQuery({
    queryKey: ["song_usage"],
    queryFn: async () => {
      const [items, schedules] = await Promise.all([
        supabase.from("liturgy_items").select("song_id,service_schedule_id"),
        supabase.from("service_schedules").select("id,service_date"),
      ]);
      if (items.error) throw items.error;
      if (schedules.error) throw schedules.error;
      const dateOf = new Map((schedules.data ?? []).map((s) => [s.id, s.service_date] as const));
      const stats = new Map<string, { count: number; last: string | null }>();
      for (const i of items.data ?? []) {
        if (!i.song_id) continue;
        const prev = stats.get(i.song_id) ?? { count: 0, last: null };
        const date = i.service_schedule_id ? (dateOf.get(i.service_schedule_id) ?? null) : null;
        stats.set(i.song_id, {
          count: prev.count + 1,
          last: !date ? prev.last : !prev.last || date > prev.last ? date : prev.last,
        });
      }
      return stats;
    },
  });

  const byLang = useMemo(() => {
    const map = new Map<string, Map<SongLanguage, LyricRow>>();
    for (const row of lyrics.data ?? []) {
      const lang = row.language as SongLanguage;
      if (!LANGUAGES.includes(lang)) continue;
      const inner = map.get(row.song_id) ?? new Map<SongLanguage, LyricRow>();
      inner.set(lang, row);
      map.set(row.song_id, inner);
    }
    return map;
  }, [lyrics.data]);

  const refresh = () => {
    void qc.invalidateQueries({ queryKey: ["songs"] });
    void qc.invalidateQueries({ queryKey: ["song_lyrics"] });
  };

  const addSong = useMutation({
    mutationFn: async () => {
      const { data, error } = await supabase
        .from("songs")
        .insert({ title: title.trim(), author: author.trim(), default_key: songKey.trim() })
        .select("id")
        .single();
      if (error) throw error;
      if (newLyrics.trim()) {
        const { error: lErr } = await supabase
          .from("song_lyrics")
          .insert({ song_id: data.id, language: newLang, lyrics: newLyrics });
        if (lErr) throw lErr;
      }
    },
    onSuccess: () => {
      setTitle("");
      setAuthor("");
      setSongKey("");
      setNewLyrics("");
      setError(null);
      refresh();
    },
    onError: (e) => setError(e instanceof Error ? e.message : "Could not add the song."),
  });

  const saveSong = useMutation({
    mutationFn: async ({ id, patch }: { id: string; patch: Partial<Song> }) => {
      const { error } = await supabase.from("songs").update(patch).eq("id", id);
      if (error) throw error;
    },
    onSuccess: refresh,
    onError: (e) => setError(e instanceof Error ? e.message : "Could not save the song."),
  });

  const saveLyrics = useMutation({
    mutationFn: async ({
      songId,
      language,
      text,
    }: {
      songId: string;
      language: SongLanguage;
      text: string;
    }) => {
      const { error } = await supabase
        .from("song_lyrics")
        .upsert(
          { song_id: songId, language, lyrics: text },
          { onConflict: "song_id,language" },
        );
      if (error) throw error;
    },
    onSuccess: refresh,
    onError: (e) => setError(e instanceof Error ? e.message : "Could not save the lyrics."),
  });

  const removeLyrics = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("song_lyrics").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: refresh,
  });

  const removeSong = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("songs").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: refresh,
    onError: (e) => setError(e instanceof Error ? e.message : "Could not delete the song."),
  });

  const q = search.trim().toLowerCase();
  const visible = useMemo(() => {
    const list = (songs.data ?? []).filter((s) => {
      if (q && !s.title.toLowerCase().includes(q) && !s.author.toLowerCase().includes(q))
        return false;
      if (langFilter && !byLang.get(s.id)?.has(langFilter)) return false;
      return true;
    });
    const stat = (id: string) => usage.data?.get(id) ?? { count: 0, last: null };
    return [...list].sort((a, b) => {
      switch (sort) {
        case "author":
          return a.author.localeCompare(b.author) || a.title.localeCompare(b.title);
        case "key":
          return a.default_key.localeCompare(b.default_key) || a.title.localeCompare(b.title);
        case "most_used":
          return stat(b.id).count - stat(a.id).count || a.title.localeCompare(b.title);
        case "recent":
          return (stat(b.id).last ?? "").localeCompare(stat(a.id).last ?? "") ||
            a.title.localeCompare(b.title);
        default:
          return a.title.localeCompare(b.title);
      }
    });
  }, [songs.data, q, langFilter, byLang, sort, usage.data]);

  return (
    <div className="space-y-10">
      {isAdmin && <SongCsvImport />}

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
            <label className="space-y-2 md:col-span-3">
              <span className="label-micro block">Lyrics language</span>
              <select
                className={inputClass}
                value={newLang}
                onChange={(e) => setNewLang(e.target.value as SongLanguage)}
              >
                {LANGUAGES.map((l) => (
                  <option key={l} value={l}>
                    {LANGUAGE_LABEL[l]}
                  </option>
                ))}
              </select>
            </label>
            <textarea
              className={`${inputClass} md:col-span-3`}
              rows={4}
              placeholder={`Lyrics (${LANGUAGE_LABEL[newLang]})`}
              value={newLyrics}
              onChange={(e) => setNewLyrics(e.target.value)}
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

      {error && (
        <p className="border border-border px-4 py-3 text-xs" role="alert">
          {error}
        </p>
      )}

      <section className="border border-border">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-6 py-4">
          <h2 className="label-micro">Songs ({visible.length})</h2>
          <div className="flex flex-wrap items-center gap-2">
            <input
              className="w-56 border border-input bg-background px-3 py-2 text-sm outline-none focus:border-foreground"
              placeholder="Search title or author"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <select
              className="border border-input bg-background px-3 py-2 text-sm outline-none focus:border-foreground"
              value={langFilter}
              onChange={(e) => setLangFilter(e.target.value as "" | SongLanguage)}
              aria-label="Filter by language"
            >
              <option value="">All languages</option>
              {LANGUAGES.map((l) => (
                <option key={l} value={l}>
                  {LANGUAGE_LABEL[l]}
                </option>
              ))}
            </select>
            <select
              className="border border-input bg-background px-3 py-2 text-sm outline-none focus:border-foreground"
              value={sort}
              onChange={(e) => setSort(e.target.value as SortKey)}
              aria-label="Sort songs"
            >
              <option value="title">Sort: Title</option>
              <option value="author">Sort: Author</option>
              <option value="key">Sort: Key</option>
              <option value="most_used">Sort: Most used</option>
              <option value="recent">Sort: Recently used</option>
            </select>
          </div>
        </div>
        {songs.isLoading && <p className="px-6 py-6 text-sm text-muted-foreground">Loading…</p>}
        {!songs.isLoading && visible.length === 0 && (
          <p className="px-6 py-6 text-sm text-muted-foreground">No songs match.</p>
        )}
        <ul>
          {visible.map((s) => {
            const langs = byLang.get(s.id);
            const stat = usage.data?.get(s.id);
            const open = expanded === s.id;
            return (
              <li key={s.id} className="border-b border-border last:border-b-0">
                <div className="flex flex-wrap items-center justify-between gap-4 px-6 py-4">
                  <button
                    className="flex-1 text-left"
                    onClick={() => setExpanded(open ? null : s.id)}
                    aria-expanded={open}
                  >
                    <span className="text-sm">{s.title}</span>
                    <span className="label-micro ml-3 text-muted-foreground">
                      {[s.author, s.default_key].filter(Boolean).join(" · ")}
                    </span>
                    <span className="ml-3 inline-flex gap-1">
                      {LANGUAGES.filter((l) => langs?.has(l)).map((l) => (
                        <span key={l} className="label-micro border border-border px-2 py-0.5">
                          {LANGUAGE_BADGE[l]}
                        </span>
                      ))}
                    </span>
                  </button>
                  <div className="flex items-center gap-4">
                    <span className="text-xs text-muted-foreground">
                      Used {stat?.count ?? 0}×
                      {stat?.last ? ` · last ${new Date(stat.last).toLocaleDateString()}` : ""}
                    </span>
                    <button
                      onClick={() => setExpanded(open ? null : s.id)}
                      className={btnClass}
                    >
                      {open ? "Close" : "Open"}
                    </button>
                    {canEdit && (
                      <button onClick={() => removeSong.mutate(s.id)} className={btnClass}>
                        Delete
                      </button>
                    )}
                  </div>
                </div>

                {open && (
                  <div className="space-y-5 border-t border-border bg-accent/40 px-6 py-5">
                    <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                      {(
                        [
                          ["title", "Title", s.title],
                          ["author", "Author", s.author],
                          ["default_key", "Key", s.default_key],
                        ] as const
                      ).map(([field, label, value]) => (
                        <label key={field} className="space-y-2">
                          <span className="label-micro block">{label}</span>
                          <input
                            className={inputClass}
                            defaultValue={value}
                            readOnly={!canEdit}
                            onBlur={(e) => {
                              if (!canEdit || e.target.value === value) return;
                              saveSong.mutate({ id: s.id, patch: { [field]: e.target.value } });
                            }}
                          />
                        </label>
                      ))}
                    </div>

                    <div className="space-y-4">
                      {LANGUAGES.filter((l) => langs?.has(l)).map((l) => {
                        const row = langs!.get(l)!;
                        return (
                          <div key={l} className="space-y-2">
                            <div className="flex items-center justify-between gap-3">
                              <span className="label-micro">{LANGUAGE_LABEL[l]} lyrics</span>
                              {canEdit && (
                                <button
                                  onClick={() => removeLyrics.mutate(row.id)}
                                  className={btnClass}
                                >
                                  Remove {LANGUAGE_BADGE[l]}
                                </button>
                              )}
                            </div>
                            <textarea
                              className={`${inputClass} font-normal`}
                              rows={8}
                              readOnly={!canEdit}
                              defaultValue={row.lyrics}
                              onBlur={(e) => {
                                if (!canEdit || e.target.value === row.lyrics) return;
                                saveLyrics.mutate({
                                  songId: s.id,
                                  language: l,
                                  text: e.target.value,
                                });
                              }}
                            />
                          </div>
                        );
                      })}
                      {!langs?.size && (
                        <p className="text-sm text-muted-foreground">No lyrics added yet.</p>
                      )}
                    </div>

                    {canEdit && (
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="label-micro text-muted-foreground">Add language</span>
                        {LANGUAGES.filter((l) => !langs?.has(l)).map((l) => (
                          <button
                            key={l}
                            className={btnClass}
                            onClick={() =>
                              saveLyrics.mutate({ songId: s.id, language: l, text: "" })
                            }
                          >
                            + {LANGUAGE_LABEL[l]}
                          </button>
                        ))}
                        {LANGUAGES.every((l) => langs?.has(l)) && (
                          <span className="text-xs text-muted-foreground">
                            All languages added.
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}
