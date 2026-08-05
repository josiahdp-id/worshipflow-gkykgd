import { useRef, useState } from "react";
import Papa from "papaparse";
import { useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

type Role = { id: string; name: string };
type Member = { id: string; display_name: string };
type Schedule = { id: string; service_date: string; service_time: string };
type Assignment = { id: string; schedule_id: string; service_role_id: string; user_id: string };

type Row = {
  service_date?: string;
  service_time?: string;
  service_role?: string;
  member_name?: string;
};

type Change = {
  scheduleId: string;
  roleId: string;
  userId: string | null;
  existingId?: string;
  describe: string;
};

const TEMPLATE =
  "service_date,service_time,service_role,member_name\n" +
  "2026-08-09,09:00,Worship Leader,Jane Doe\n" +
  "2026-08-09,09:00,Singer,\n";

const norm = (s: string) => s.trim().toLowerCase();
const hhmmss = (t: string) => (t.trim().length === 5 ? `${t.trim()}:00` : t.trim());

export function AssignmentCsvImport({
  roles,
  members,
  schedules,
  assignments,
}: {
  roles: Role[];
  members: Member[];
  schedules: Schedule[];
  assignments: Assignment[];
}) {
  const qc = useQueryClient();
  const fileRef = useRef<HTMLInputElement>(null);
  const [changes, setChanges] = useState<Change[]>([]);
  const [errors, setErrors] = useState<string[]>([]);
  const [status, setStatus] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  function downloadTemplate() {
    const url = URL.createObjectURL(new Blob([TEMPLATE], { type: "text/csv" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = "schedule-assignments-template.csv";
    a.click();
    URL.revokeObjectURL(url);
  }

  function handleFile(file: File) {
    setChanges([]);
    setErrors([]);
    setStatus("Parsing…");
    Papa.parse<Row>(file, {
      header: true,
      skipEmptyLines: true,
      transformHeader: (h) => h.trim().toLowerCase().replace(/\s+/g, "_"),
      complete: (result) => {
        const nextErrors: string[] = [];
        const next: Change[] = [];

        result.data.forEach((r, i) => {
          const line = i + 2;
          const date = (r.service_date ?? "").trim();
          const time = (r.service_time ?? "").trim();
          const roleName = (r.service_role ?? "").trim();
          const memberName = (r.member_name ?? "").trim();

          if (!date || !time || !roleName) {
            nextErrors.push(`Row ${line}: service_date, service_time and service_role are required.`);
            return;
          }
          const schedule = schedules.find(
            (s) => s.service_date === date && hhmmss(s.service_time) === hhmmss(time),
          );
          if (!schedule) {
            nextErrors.push(`Row ${line}: no schedule found for ${date} ${time}.`);
            return;
          }
          const role = roles.find((x) => norm(x.name) === norm(roleName));
          if (!role) {
            nextErrors.push(`Row ${line}: unknown service role "${roleName}".`);
            return;
          }
          let userId: string | null = null;
          if (memberName) {
            const member = members.find((m) => norm(m.display_name) === norm(memberName));
            if (!member) {
              nextErrors.push(`Row ${line}: unknown member "${memberName}".`);
              return;
            }
            userId = member.id;
          }
          const existing = assignments.find(
            (a) => a.schedule_id === schedule.id && a.service_role_id === role.id,
          );
          next.push({
            scheduleId: schedule.id,
            roleId: role.id,
            userId,
            ...(existing ? { existingId: existing.id } : {}),
            describe: `${date} ${time.slice(0, 5)} · ${role.name} → ${memberName || "cleared"}`,
          });
        });

        setChanges(next);
        setErrors(nextErrors);
        setStatus(
          next.length === 0
            ? "No applicable rows found."
            : `${next.length} change(s) ready, ${nextErrors.length} row issue(s).`,
        );
        if (fileRef.current) fileRef.current.value = "";
      },
      error: (err) => setStatus(err.message),
    });
  }

  async function apply() {
    setBusy(true);
    try {
      for (const c of changes) {
        if (!c.userId) {
          if (c.existingId) {
            const { error } = await supabase
              .from("schedule_assignments")
              .delete()
              .eq("id", c.existingId);
            if (error) throw error;
          }
        } else if (c.existingId) {
          const { error } = await supabase
            .from("schedule_assignments")
            .update({ user_id: c.userId })
            .eq("id", c.existingId);
          if (error) throw error;
        } else {
          const { error } = await supabase
            .from("schedule_assignments")
            .insert({ schedule_id: c.scheduleId, service_role_id: c.roleId, user_id: c.userId });
          if (error) throw error;
        }
      }
      setStatus(`Applied ${changes.length} change(s).`);
      setChanges([]);
      void qc.invalidateQueries({ queryKey: ["schedule_assignments"] });
    } catch (err) {
      setStatus(err instanceof Error ? err.message : "Failed to apply changes.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="border border-border">
      <div className="border-b border-border px-6 py-4">
        <h2 className="label-micro">Bulk assign via CSV</h2>
      </div>
      <div className="space-y-4 px-6 py-5">
        <p className="text-sm text-muted-foreground">
          Columns: service_date, service_time, service_role, member_name. Leave member_name empty to
          clear that role. Rows are matched to existing schedules by date and time.
        </p>
        <div className="flex flex-wrap items-center gap-3">
          <button
            onClick={downloadTemplate}
            className="label-micro border border-border px-4 py-3 hover:bg-accent"
          >
            Download CSV template
          </button>
          <button
            onClick={() => fileRef.current?.click()}
            className="label-micro border border-border px-4 py-3 hover:bg-accent"
          >
            Upload CSV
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
          {changes.length > 0 && (
            <button
              onClick={() => void apply()}
              disabled={busy}
              className="label-micro bg-foreground px-5 py-3 text-background hover:opacity-80 disabled:opacity-40"
            >
              {busy ? "Applying…" : `Apply ${changes.length} change(s)`}
            </button>
          )}
        </div>

        {status && (
          <p className="text-xs" role="status">
            {status}
          </p>
        )}

        {changes.length > 0 && (
          <ul className="max-h-56 overflow-auto border border-border text-xs">
            {changes.map((c, i) => (
              <li key={i} className="border-b border-border px-4 py-2 last:border-b-0">
                {c.describe}
              </li>
            ))}
          </ul>
        )}

        {errors.length > 0 && (
          <ul className="max-h-40 overflow-auto border border-border px-4 py-3 text-xs" role="alert">
            {errors.map((e, i) => (
              <li key={i}>{e}</li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
