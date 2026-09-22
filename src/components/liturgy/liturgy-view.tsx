import { useEffect, useMemo, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { format, parseISO } from "date-fns";
import { supabase } from "@/integrations/supabase/client";
import { useLiturgy, type LiturgyItem } from "@/lib/liturgy";
import { LANGUAGE_BADGE, LANGUAGE_LABEL, type SongLanguage } from "@/lib/song-lyrics";
import {
  DEFAULT_PREFS,
  MARGIN,
  ReadingControls,
  SPACING,
  type Prefs,
} from "@/components/liturgy/reading-controls";

type ItemPatch = {
  font_size?: number;
  font_style?: string;
  text_align?: string;
  is_wl_note?: boolean;
  label?: string;
  content?: string;
  song_id?: string | null;
  song_languages?: string[] | null;
  position?: number;
};

const STORAGE_KEY = "liturgy-reading-prefs";

const fieldClass =
  "w-full border border-input bg-background px-2 py-1 text-sm outline-none focus:border-foreground";

/** WL notes are plain text items only — never songs or headings. */
const TEXT_KINDS = ["note", "text", "other"];
function isTextItem(item: LiturgyItem) {
  return !item.song_id && TEXT_KINDS.includes(item.kind);
}

/** Chooses which lyric languages show for a song, and in what order. */
function LanguagePicker({
  item,
  onPatch,
}: {
  item: LiturgyItem;
  onPatch: (patch: ItemPatch) => void;
}) {
  const chosen = item.chosenLanguages;

  if (item.availableLanguages.length === 0)
    return (
      <p className="label-micro text-muted-foreground">
        This song has no lyrics yet — add them in the song library.
      </p>
    );

  const toggle = (lang: SongLanguage) => {
    const next = chosen.includes(lang) ? chosen.filter((l) => l !== lang) : [...chosen, lang];
    onPatch({ song_languages: next });
  };

  const move = (lang: SongLanguage, dir: -1 | 1) => {
    const next = [...chosen];
    const from = next.indexOf(lang);
    const to = from + dir;
    if (from < 0 || to < 0 || to >= next.length) return;
    [next[from], next[to]] = [next[to]!, next[from]!];
    onPatch({ song_languages: next });
  };

  return (
    <div className="space-y-2">
      <p className="label-micro text-muted-foreground">Lyric languages</p>
      <div className="flex flex-wrap items-center gap-3">
        {item.availableLanguages.map((lang) => (
          <label key={lang} className="label-micro flex items-center gap-2">
            <input
              type="checkbox"
              checked={chosen.includes(lang)}
              onChange={() => toggle(lang)}
            />
            {LANGUAGE_LABEL[lang]}
          </label>
        ))}
      </div>
      {chosen.length > 1 && (
        <div className="flex flex-wrap items-center gap-2">
          {chosen.map((lang, idx) => (
            <span key={lang} className="flex items-center gap-1 border border-border px-2 py-1">
              <span className="label-micro">
                {idx + 1}. {LANGUAGE_BADGE[lang]}
              </span>
              <button
                type="button"
                aria-label={`Move ${LANGUAGE_LABEL[lang]} up`}
                onClick={() => move(lang, -1)}
                className="label-micro px-1 hover:bg-accent"
              >
                ↑
              </button>
              <button
                type="button"
                aria-label={`Move ${LANGUAGE_LABEL[lang]} down`}
                onClick={() => move(lang, 1)}
                className="label-micro px-1 hover:bg-accent"
              >
                ↓
              </button>
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

function ItemControls({
  item,
  onPatch,
}: {
  item: LiturgyItem;
  onPatch: (patch: ItemPatch) => void;
}) {
  return (
    <div className="mt-3 flex flex-wrap items-center gap-2 print:hidden">
      <label className="label-micro flex items-center gap-2 text-muted-foreground">
        Size
        <input
          type="number"
          min={10}
          max={72}
          value={item.font_size}
          onChange={(e) => onPatch({ font_size: Number(e.target.value) })}
          className="w-16 border border-input bg-background px-2 py-1 text-xs"
        />
      </label>
      <select
        className="label-micro border border-input bg-background px-2 py-1"
        value={item.font_style}
        onChange={(e) => onPatch({ font_style: e.target.value })}
      >
        <option value="normal">Normal</option>
        <option value="bold">Bold</option>
        <option value="italic">Italic</option>
      </select>
      <select
        className="label-micro border border-input bg-background px-2 py-1"
        value={item.text_align}
        onChange={(e) => onPatch({ text_align: e.target.value })}
      >
        <option value="left">Left</option>
        <option value="center">Center</option>
        <option value="right">Right</option>
      </select>
      {isTextItem(item) && (
        <label className="label-micro flex items-center gap-2 text-muted-foreground">
          <input
            type="checkbox"
            checked={item.is_wl_note}
            onChange={(e) => onPatch({ is_wl_note: e.target.checked })}
          />
          WL note
        </label>
      )}
    </div>
  );
}

/** Inline text field that keeps local state while typing and saves on blur. */
function InlineField({
  value,
  onSave,
  placeholder,
  multiline,
  label,
}: {
  value: string;
  onSave: (next: string) => void;
  placeholder?: string;
  multiline?: boolean;
  label: string;
}) {
  const [draft, setDraft] = useState(value);
  useEffect(() => setDraft(value), [value]);

  const commit = () => {
    if (draft !== value) onSave(draft);
  };

  return (
    <label className="mt-2 block print:hidden">
      <span className="label-micro block text-muted-foreground">{label}</span>
      {multiline ? (
        <textarea
          rows={3}
          className={`${fieldClass} mt-1`}
          value={draft}
          placeholder={placeholder}
          onChange={(e) => setDraft(e.target.value)}
          onBlur={commit}
        />
      ) : (
        <input
          className={`${fieldClass} mt-1`}
          value={draft}
          placeholder={placeholder}
          onChange={(e) => setDraft(e.target.value)}
          onBlur={commit}
        />
      )}
    </label>
  );
}

function NoteInserter({
  onAdd,
  pending,
}: {
  onAdd: (text: string) => void;
  pending: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");

  if (!open)
    return (
      <div className="flex justify-center py-2 print:hidden">
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="label-micro border border-dashed border-border px-3 py-1 text-muted-foreground hover:bg-accent"
        >
          + Add note here
        </button>
      </div>
    );

  return (
    <div className="space-y-2 border border-dashed border-border p-3 print:hidden">
      <textarea
        rows={3}
        autoFocus
        className={fieldClass}
        placeholder="Worship Leader note"
        value={text}
        onChange={(e) => setText(e.target.value)}
      />
      <div className="flex gap-2">
        <button
          type="button"
          disabled={pending || !text.trim()}
          onClick={() => {
            onAdd(text.trim());
            setText("");
            setOpen(false);
          }}
          className="label-micro border border-border px-3 py-1 hover:bg-accent disabled:opacity-40"
        >
          Add note
        </button>
        <button
          type="button"
          onClick={() => {
            setText("");
            setOpen(false);
          }}
          className="label-micro px-3 py-1 text-muted-foreground hover:bg-accent"
        >
          Cancel
        </button>
      </div>
    </div>
  );
}

export function LiturgyView({
  scheduleId,
  canEdit,
  defaultShowNotes,
}: {
  scheduleId: string;
  canEdit: boolean;
  defaultShowNotes: boolean;
}) {
  const qc = useQueryClient();
  const query = useLiturgy(scheduleId);
  const [prefs, setPrefs] = useState<Prefs>({
    ...DEFAULT_PREFS,
    showNotes: defaultShowNotes,
  });
  const [editing, setEditing] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) setPrefs((p) => ({ ...p, ...(JSON.parse(raw) as Partial<Prefs>) }));
    } catch {
      /* ignore unreadable prefs */
    }
  }, []);

  function updatePrefs(next: Prefs) {
    setPrefs(next);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      /* ignore storage failures */
    }
  }

  const refresh = () => void qc.invalidateQueries({ queryKey: ["liturgy_page", scheduleId] });

  const patchItem = useMutation({
    mutationFn: async ({ id, patch }: { id: string; patch: ItemPatch }) => {
      const { error } = await supabase.from("liturgy_items").update(patch).eq("id", id);
      if (error) throw error;
    },
    onSuccess: refresh,
  });

  /** Writes sequential positions (1..n) for the given ordered ids. */
  const resequence = useMutation({
    mutationFn: async (ids: string[]) => {
      for (let idx = 0; idx < ids.length; idx++) {
        const { error } = await supabase
          .from("liturgy_items")
          .update({ position: idx + 1 })
          .eq("id", ids[idx]!);
        if (error) throw error;
      }
    },
    onSuccess: refresh,
  });

  const addNoteAt = useMutation({
    mutationFn: async ({ index, text }: { index: number; text: string }) => {
      const all = query.data?.items ?? [];
      const { data, error } = await supabase
        .from("liturgy_items")
        .insert({
          service_schedule_id: scheduleId,
          label: "Worship Leader note",
          kind: "note",
          content: text,
          is_wl_note: true,
          position: index + 1,
        })
        .select("id")
        .single();
      if (error) throw error;

      const ids = all.map((i) => i.id);
      ids.splice(index, 0, data.id);
      for (let idx = 0; idx < ids.length; idx++) {
        const { error: upErr } = await supabase
          .from("liturgy_items")
          .update({ position: idx + 1 })
          .eq("id", ids[idx]!);
        if (upErr) throw upErr;
      }
    },
    onSuccess: refresh,
  });

  const removeItem = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("liturgy_items").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: refresh,
  });

  const saveSong = useMutation({
    mutationFn: async ({
      id,
      patch,
    }: {
      id: string;
      patch: { title?: string; author?: string; default_key?: string };
    }) => {
      const { error } = await supabase.from("songs").update(patch).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      refresh();
      void qc.invalidateQueries({ queryKey: ["songs"] });
    },
  });

  const allItems = query.data?.items ?? [];
  const items = useMemo(
    () => allItems.filter((i) => prefs.showNotes || !(i.is_wl_note && isTextItem(i))),
    [allItems, prefs.showNotes],
  );

  const mutationError =
    (patchItem.error ?? resequence.error ?? addNoteAt.error ?? removeItem.error ?? saveSong.error) as
      | Error
      | null;

  const pageCss = `@page { size: ${prefs.pageSize} ${prefs.orientation}; margin: ${MARGIN[prefs.margin]}; }`;

  if (query.isLoading) return <p className="text-sm text-muted-foreground">Loading liturgy…</p>;
  if (query.error)
    return (
      <p className="text-sm" role="alert">
        {(query.error as Error).message}
      </p>
    );

  const service = query.data!.service;
  const songList = query.data!.songList;
  const showEditor = canEdit && editing;

  function move(id: string, dir: -1 | 1) {
    const ids = allItems.map((i) => i.id);
    const from = ids.indexOf(id);
    const to = from + dir;
    if (from < 0 || to < 0 || to >= ids.length) return;
    [ids[from], ids[to]] = [ids[to]!, ids[from]!];
    resequence.mutate(ids);
  }

  return (
    <div>
      <style>{pageCss}</style>
      <ReadingControls
        prefs={prefs}
        onChange={updatePrefs}
        onPrint={() => window.print()}
        canEdit={canEdit}
        editing={editing}
        onToggleEdit={() => setEditing((v) => !v)}
      />

      {showEditor && mutationError && (
        <p className="mb-4 border border-border px-4 py-2 text-xs print:hidden" role="alert">
          {mutationError.message}
        </p>
      )}

      {showEditor && !prefs.showNotes && (
        <p className="mb-4 text-xs text-muted-foreground print:hidden">
          Worship Leader notes are hidden — turn them on above to edit or reorder them.
        </p>
      )}

      <article
        style={{ fontSize: `${prefs.baseSize}px`, lineHeight: SPACING[prefs.spacing] }}
        className="mx-auto max-w-[900px]"
      >
        <header className="border-b border-border pb-6">
          <p className="label-micro-rel text-muted-foreground">
            {service.modelName || "Service"}
          </p>
          <h1 className="mt-2 text-[1.75em] font-medium tracking-tight">
            {format(parseISO(service.date), "EEEE d MMMM yyyy")} · {service.time}
          </h1>
          {service.sermonTopic && <p className="mt-2">{service.sermonTopic}</p>}
          {service.bibleVerses && (
            <p className="text-muted-foreground">{service.bibleVerses}</p>
          )}
          {service.assignments.length > 0 && (
            <ul className="mt-4 flex flex-wrap gap-x-6 gap-y-1 text-[0.8em] text-muted-foreground">
              {service.assignments.map((a, idx) => (
                <li key={`${a.roleName}-${a.memberName}-${idx}`}>
                  <span className="label-micro-rel">{a.roleName}</span> {a.memberName}
                </li>
              ))}
            </ul>
          )}
        </header>

        {items.length === 0 && (
          <p className="py-8 text-muted-foreground">No liturgy items for this service yet.</p>
        )}

        {showEditor && (
          <NoteInserter
            pending={addNoteAt.isPending}
            onAdd={(text) => addNoteAt.mutate({ index: 0, text })}
          />
        )}

        <ol>
          {items.map((i, visibleIdx) => {
            const isNote = i.is_wl_note && isTextItem(i);
            return (
            <li key={i.id}>
              <div
                className={`break-inside-avoid border-b border-border py-6 ${
                  isNote
                    ? prefs.noteStyle === "tinted"
                      ? "wl-note border-l-2 border-l-wl-note-accent bg-wl-note-surface px-4 text-wl-note-foreground"
                      : "wl-note border-l-2 border-l-wl-note-accent pl-4 text-wl-note-accent"
                    : ""
                }`}
                style={{
                  fontSize: `${(i.font_size || DEFAULT_PREFS.baseSize) / DEFAULT_PREFS.baseSize}em`,
                  fontWeight: i.font_style === "bold" ? 600 : 400,
                  fontStyle: i.font_style === "italic" ? "italic" : "normal",
                  textAlign: i.text_align as "left" | "center" | "right",
                }}
              >
                <p
                  className={`label-micro-rel ${
                    isNote ? "text-wl-note-accent" : "text-muted-foreground"
                  }`}
                >
                  {visibleIdx + 1}. {isNote ? "WL note" : i.kind}
                </p>
                {i.label && <p className="mt-1 font-medium">{i.label}</p>}
                {i.songTitle && (
                  <p className="mt-1">
                    {i.songTitle}
                    {[i.songAuthor, i.songKey].filter(Boolean).length > 0 && (
                      <span className="text-muted-foreground">
                        {" "}
                        · {[i.songAuthor, i.songKey].filter(Boolean).join(" · ")}
                      </span>
                    )}
                  </p>
                )}
                {i.chosenLanguages.map((lang) => (
                  <div key={lang} className="mt-3">
                    {i.chosenLanguages.length > 1 && (
                      <p className="label-micro-rel text-muted-foreground">{LANGUAGE_LABEL[lang]}</p>
                    )}
                    <p className="mt-1 whitespace-pre-wrap">{i.lyricsByLanguage[lang]}</p>
                  </div>
                ))}
                {i.content && <p className="mt-2 whitespace-pre-wrap">{i.content}</p>}

                {showEditor && (
                  <div className="mt-4 border-t border-dashed border-border pt-4 text-left print:hidden">
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => move(i.id, -1)}
                        disabled={resequence.isPending}
                        className="label-micro border border-border px-2 py-1 hover:bg-accent disabled:opacity-40"
                        aria-label="Move up"
                      >
                        ↑
                      </button>
                      <button
                        type="button"
                        onClick={() => move(i.id, 1)}
                        disabled={resequence.isPending}
                        className="label-micro border border-border px-2 py-1 hover:bg-accent disabled:opacity-40"
                        aria-label="Move down"
                      >
                        ↓
                      </button>
                      <button
                        type="button"
                        onClick={() => removeItem.mutate(i.id)}
                        className="label-micro border border-border px-3 py-1 hover:bg-accent"
                      >
                        Delete item
                      </button>
                    </div>

                    <InlineField
                      label="Heading"
                      value={i.label}
                      placeholder="Item heading"
                      onSave={(label) => patchItem.mutate({ id: i.id, patch: { label } })}
                    />
                    <InlineField
                      label="Text"
                      multiline
                      value={i.content}
                      placeholder="Item text or note"
                      onSave={(content) => patchItem.mutate({ id: i.id, patch: { content } })}
                    />

                    <label className="mt-3 block">
                      <span className="label-micro block text-muted-foreground">Song</span>
                      <select
                        className={`${fieldClass} mt-1`}
                        value={i.song_id ?? ""}
                        onChange={(e) =>
                          patchItem.mutate({
                            id: i.id,
                            patch: { song_id: e.target.value || null },
                          })
                        }
                      >
                        <option value="">No song</option>
                        {songList.map((s) => (
                          <option key={s.id} value={s.id}>
                            {s.title}
                            {s.default_key ? ` (${s.default_key})` : ""}
                          </option>
                        ))}
                      </select>
                    </label>

                    {i.song_id && (
                      <div className="mt-3 border border-border p-3">
                        <LanguagePicker
                          item={i}
                          onPatch={(patch) => patchItem.mutate({ id: i.id, patch })}
                        />
                        <p className="label-micro mt-3 text-muted-foreground">
                          Song details — changes apply to this song everywhere in the library
                        </p>
                        <div className="grid gap-3 md:grid-cols-3">
                          <InlineField
                            label="Title"
                            value={i.songTitle}
                            onSave={(title) =>
                              saveSong.mutate({ id: i.song_id!, patch: { title } })
                            }
                          />
                          <InlineField
                            label="Author"
                            value={i.songAuthor}
                            onSave={(author) =>
                              saveSong.mutate({ id: i.song_id!, patch: { author } })
                            }
                          />
                          <InlineField
                            label="Key"
                            value={i.songKey}
                            onSave={(default_key) =>
                              saveSong.mutate({ id: i.song_id!, patch: { default_key } })
                            }
                          />
                        </div>
                      </div>
                    )}

                    <ItemControls
                      item={i}
                      onPatch={(patch) => patchItem.mutate({ id: i.id, patch })}
                    />
                  </div>
                )}
              </div>

              {showEditor && (
                <NoteInserter
                  pending={addNoteAt.isPending}
                  onAdd={(text) =>
                    addNoteAt.mutate({
                      index: allItems.findIndex((x) => x.id === i.id) + 1,
                      text,
                    })
                  }
                />
              )}
            </li>
            );
          })}
        </ol>
      </article>
    </div>
  );
}
