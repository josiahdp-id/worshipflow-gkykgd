import { useEffect, useMemo, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { format, parseISO } from "date-fns";
import { supabase } from "@/integrations/supabase/client";
import { useLiturgy, type LiturgyItem } from "@/lib/liturgy";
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
};

const STORAGE_KEY = "liturgy-reading-prefs";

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
      <label className="label-micro flex items-center gap-2 text-muted-foreground">
        <input
          type="checkbox"
          checked={item.is_wl_note}
          onChange={(e) => onPatch({ is_wl_note: e.target.checked })}
        />
        WL note
      </label>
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
  const [noteText, setNoteText] = useState("");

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

  const addNote = useMutation({
    mutationFn: async (position: number) => {
      const { error } = await supabase.from("liturgy_items").insert({
        service_schedule_id: scheduleId,
        label: "Worship Leader note",
        kind: "note",
        content: noteText,
        is_wl_note: true,
        position,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      setNoteText("");
      refresh();
    },
  });

  const removeItem = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("liturgy_items").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: refresh,
  });

  const items = useMemo(
    () => (query.data?.items ?? []).filter((i) => prefs.showNotes || !i.is_wl_note),
    [query.data, prefs.showNotes],
  );

  const pageCss = `@page { size: ${prefs.pageSize} ${prefs.orientation}; margin: ${MARGIN[prefs.margin]}; }`;

  if (query.isLoading) return <p className="text-sm text-muted-foreground">Loading liturgy…</p>;
  if (query.error)
    return (
      <p className="text-sm" role="alert">
        {(query.error as Error).message}
      </p>
    );

  const service = query.data!.service;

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

      <article
        style={{ fontSize: `${prefs.baseSize}px`, lineHeight: SPACING[prefs.spacing] }}
        className="mx-auto max-w-[900px]"
      >
        <header className="border-b border-border pb-6">
          <p className="label-micro text-muted-foreground">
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
                  <span className="label-micro">{a.roleName}</span> {a.memberName}
                </li>
              ))}
            </ul>
          )}
        </header>

        {items.length === 0 && (
          <p className="py-8 text-muted-foreground">No liturgy items for this service yet.</p>
        )}

        <ol>
          {items.map((i) => (
            <li
              key={i.id}
              className={`break-inside-avoid border-b border-border py-6 ${
                i.is_wl_note ? "border-l-2 border-l-foreground pl-4" : ""
              }`}
              style={{
                fontSize: `${i.font_size}px`,
                fontWeight: i.font_style === "bold" ? 600 : 400,
                fontStyle: i.font_style === "italic" ? "italic" : "normal",
                textAlign: i.text_align as "left" | "center" | "right",
              }}
            >
              <p className="label-micro text-muted-foreground">
                {i.position}. {i.is_wl_note ? "WL note" : i.kind}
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
              {i.songLyrics && <p className="mt-2 whitespace-pre-wrap">{i.songLyrics}</p>}
              {i.content && <p className="mt-2 whitespace-pre-wrap">{i.content}</p>}

              {canEdit && editing && (
                <>
                  <ItemControls
                    item={i}
                    onPatch={(patch) => patchItem.mutate({ id: i.id, patch })}
                  />
                  {i.is_wl_note && (
                    <button
                      onClick={() => removeItem.mutate(i.id)}
                      className="label-micro mt-2 border border-border px-3 py-1 hover:bg-accent print:hidden"
                    >
                      Delete note
                    </button>
                  )}
                </>
              )}
            </li>
          ))}
        </ol>

        {canEdit && editing && (
          <form
            className="mt-8 space-y-3 print:hidden"
            onSubmit={(e) => {
              e.preventDefault();
              if (noteText.trim())
                addNote.mutate((query.data?.items.at(-1)?.position ?? 0) + 1);
            }}
          >
            <span className="label-micro text-muted-foreground">Add a Worship Leader note</span>
            <textarea
              rows={3}
              value={noteText}
              onChange={(e) => setNoteText(e.target.value)}
              className="w-full border border-input bg-background px-3 py-2 text-sm outline-none focus:border-foreground"
              placeholder="Note text"
            />
            <button
              type="submit"
              disabled={addNote.isPending}
              className="label-micro border border-border px-4 py-2 hover:bg-accent disabled:opacity-40"
            >
              Add note
            </button>
          </form>
        )}
      </article>
    </div>
  );
}
