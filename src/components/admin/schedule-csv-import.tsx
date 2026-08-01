import { useRef, useState } from "react";
import Papa from "papaparse";
import { supabase } from "@/integrations/supabase/client";

type Model = { id: string; name: string };

type Row = {
  date?: string;
  time?: string;
  service_model?: string;
  sermon_topic?: string;
  bible_verses?: string;
};

const TEMPLATE =
  "date,time,service_model,sermon_topic,bible_verses\n" +
  "2026-08-09,09:00,Sunday Service,The Good Shepherd,John 10:1-18\n" +
  "2026-08-09,11:00,Sunday Service,The Good Shepherd,John 10:1-18\n";

export function ScheduleCsvImport({ models, onDone }: { models: Model[]; onDone: () => void }) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [status, setStatus] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  function downloadTemplate() {
    const url = URL.createObjectURL(new Blob([TEMPLATE], { type: "text/csv" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = "service-schedules-template.csv";
    a.click();
    URL.revokeObjectURL(url);
  }

  function handleFile(file: File) {
    setBusy(true);
    setStatus("Parsing…");
    Papa.parse<Row>(file, {
      header: true,
      skipEmptyLines: true,
      transformHeader: (h) => h.trim().toLowerCase().replace(/\s+/g, "_"),
      complete: async (result) => {
        const errors: string[] = [];
        const rows = result.data
          .map((r, i) => {
            const date = (r.date ?? "").trim();
            const time = (r.time ?? "").trim();
            if (!date || !time) {
              errors.push(`Row ${i + 2}: date and time are required.`);
              return null;
            }
            const modelName = (r.service_model ?? "").trim().toLowerCase();
            const model = models.find((m) => m.name.trim().toLowerCase() === modelName);
            if (modelName && !model) errors.push(`Row ${i + 2}: unknown service model "${r.service_model}".`);
            return {
              service_date: date,
              service_time: time.length === 5 ? `${time}:00` : time,
              service_model_id: model?.id ?? null,
              sermon_topic: (r.sermon_topic ?? "").trim(),
              bible_verses: (r.bible_verses ?? "").trim(),
            };
          })
          .filter(Boolean) as Array<Record<string, unknown>>;

        if (rows.length === 0) {
          setStatus(errors[0] ?? "No valid rows found.");
          setBusy(false);
          return;
        }

        const { error } = await supabase.from("service_schedules").insert(rows as never);
        setBusy(false);
        if (error) {
          setStatus(error.message);
          return;
        }
        setStatus(
          `Imported ${rows.length} schedule${rows.length === 1 ? "" : "s"}.` +
            (errors.length ? ` ${errors.length} row issue(s): ${errors[0]}` : ""),
        );
        if (fileRef.current) fileRef.current.value = "";
        onDone();
      },
      error: (err) => {
        setBusy(false);
        setStatus(err.message);
      },
    });
  }

  return (
    <section className="border border-border">
      <div className="border-b border-border px-6 py-4">
        <h2 className="label-micro">Bulk import</h2>
      </div>
      <div className="space-y-4 px-6 py-5">
        <p className="text-sm text-muted-foreground">
          Upload a CSV with the columns date, time, service_model, sermon_topic, bible_verses.
        </p>
        <div className="flex flex-wrap items-center gap-3">
          <button
            onClick={downloadTemplate}
            className="label-micro border border-border px-4 py-3 hover:bg-accent"
          >
            Download CSV template
          </button>
          <button
            disabled={busy}
            onClick={() => fileRef.current?.click()}
            className="label-micro bg-foreground px-5 py-3 text-background hover:opacity-80 disabled:opacity-40"
          >
            {busy ? "Importing…" : "Upload CSV"}
          </button>
          <input
            ref={fileRef}
            type="file"
            accept=".csv,text/csv"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) handleFile(f);
            }}
          />
        </div>
        {status && (
          <p className="text-xs" role="status">
            {status}
          </p>
        )}
      </div>
    </section>
  );
}
