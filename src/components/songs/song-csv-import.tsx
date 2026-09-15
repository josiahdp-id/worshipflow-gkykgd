import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useRef, useState } from "react";
import Papa from "papaparse";
import { supabase } from "@/integrations/supabase/client";
import { LANGUAGES, LANGUAGE_LABEL, type SongLanguage } from "@/lib/song-lyrics";

type Row = Record<string, string>;

const TEMPLATE =
  "title,author,key,lyrics_indonesian,lyrics_mandarin,lyrics_english\n" +
  '"Great Is Thy Faithfulness","Thomas Chisholm","G","Besar setia-Mu...","","Great is thy faithfulness..."\n';

const COLUMN: Record<SongLanguage, string> = {
  indonesian: "lyrics_indonesian",
  mandarin: "lyrics_mandarin",
  english: "lyrics_english",
};

function pick(row: Row, key: string) {
  const found = Object.keys(row).find((k) => k.trim().toLowerCase() === key);
  return found ? (row[found] ?? "") : "";
}

export function SongCsvImport() {
  const qc = useQueryClient();
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [errors, setErrors] = useState<string[]>([]);

  const runImport = useMutation({
    mutationFn: async (rows: Row[]) => {
      const { data: existing, error: exErr } = await supabase.from("songs").select("id,title");
      if (exErr) throw exErr;
      const byTitle = new Map(
        (existing ?? []).map((s) => [s.title.trim().toLowerCase(), s.id] as const),
      );

      const rowErrors: string[] = [];
      let added = 0;
      let updated = 0;

      for (let n = 0; n < rows.length; n++) {
        const row = rows[n]!;
        const title = pick(row, "title").trim();
        if (!title) continue;
        const record = {
          title,
          author: pick(row, "author").trim(),
          default_key: pick(row, "key").trim(),
        };
        try {
          let id = byTitle.get(title.toLowerCase());
          if (id) {
            const { error } = await supabase.from("songs").update(record).eq("id", id);
            if (error) throw error;
            updated += 1;
          } else {
            const { data, error } = await supabase
              .from("songs")
              .insert(record)
              .select("id")
              .single();
            if (error) throw error;
            id = data.id;
            byTitle.set(title.toLowerCase(), id);
            added += 1;
          }

          for (const lang of LANGUAGES) {
            const lyrics = pick(row, COLUMN[lang]);
            if (!lyrics.trim()) continue;
            const { error } = await supabase
              .from("song_lyrics")
              .upsert({ song_id: id, language: lang, lyrics }, { onConflict: "song_id,language" });
            if (error) throw error;
          }
        } catch (e) {
          rowErrors.push(`Row ${n + 2}: ${e instanceof Error ? e.message : "failed"}`);
        }
      }

      return { added, updated, rowErrors };
    },
    onSuccess: (res) => {
      setErrors(res.rowErrors);
      setMsg(`Added ${res.added}, updated ${res.updated}.`);
      void qc.invalidateQueries({ queryKey: ["songs"] });
      void qc.invalidateQueries({ queryKey: ["song_lyrics"] });
      if (fileRef.current) fileRef.current.value = "";
    },
    onError: (e) => setErrors([e instanceof Error ? e.message : "Import failed."]),
  });

  const onFile = (file: File) => {
    setMsg(null);
    setErrors([]);
    Papa.parse<Row>(file, {
      header: true,
      skipEmptyLines: true,
      complete: (result) => runImport.mutate(result.data),
      error: (e) => setErrors([e.message]),
    });
  };

  const downloadTemplate = () => {
    const url = URL.createObjectURL(new Blob([TEMPLATE], { type: "text/csv" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = "song-library-template.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <section className="border border-border">
      <div className="border-b border-border px-6 py-4">
        <h2 className="label-micro">Bulk import songs</h2>
      </div>
      <div className="space-y-4 px-6 py-5">
        <p className="text-sm text-muted-foreground">
          Upload a CSV with the columns <code>title, author, key</code> and one lyrics column per
          language: {LANGUAGES.map((l) => COLUMN[l]).join(", ")}. Rows are matched on title, so
          re-importing updates existing songs. Blank lyrics columns are left untouched.
        </p>
        <div className="flex flex-wrap items-center gap-4">
          <button
            onClick={downloadTemplate}
            className="label-micro border border-border px-4 py-3 hover:bg-accent"
          >
            Download CSV template
          </button>
          <input
            ref={fileRef}
            type="file"
            accept=".csv,text/csv"
            className="text-sm"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) onFile(f);
            }}
          />
          {runImport.isPending && (
            <span className="text-xs text-muted-foreground">Importing…</span>
          )}
          {msg && <span className="text-xs text-muted-foreground">{msg}</span>}
        </div>
        <p className="text-xs text-muted-foreground">
          Languages supported: {LANGUAGES.map((l) => LANGUAGE_LABEL[l]).join(" · ")}
        </p>
        {errors.length > 0 && (
          <ul className="space-y-1 border border-border px-4 py-3 text-xs" role="alert">
            {errors.map((e, i) => (
              <li key={i}>{e}</li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
