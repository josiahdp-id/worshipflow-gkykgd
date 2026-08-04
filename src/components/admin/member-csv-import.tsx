import { useMutation } from "@tanstack/react-query";
import { useState } from "react";
import Papa from "papaparse";
import { importMembers } from "@/lib/members.functions";
import type { AppRole } from "@/hooks/use-auth";

type Option = { id: string; name: string };

const TEMPLATE =
  "display_name,role,email,password,service_roles,service_models\n" +
  "Maria Santos,singer,,,Singer;Worship Leader,Sunday Service\n" +
  "Budi Hartono,musician,,,Musician,Sunday Service;Wednesday Prayer\n";

const ROLE_VALUES: AppRole[] = ["admin", "committee", "worship_leader", "singer", "musician"];

function normalizeRole(raw: string): AppRole | null {
  const v = raw.trim().toLowerCase().replace(/[\s-]+/g, "_");
  const alias: Record<string, AppRole> = {
    wl: "worship_leader",
    leader: "worship_leader",
  };
  if (alias[v]) return alias[v];
  return (ROLE_VALUES as string[]).includes(v) ? (v as AppRole) : null;
}

export function MemberCsvImport({
  serviceRoles,
  models,
  onDone,
}: {
  serviceRoles: Option[];
  models: Option[];
  onDone: () => void;
}) {
  const [errors, setErrors] = useState<string[]>([]);
  const [result, setResult] = useState<string | null>(null);

  const run = useMutation({
    mutationFn: async (file: File) => {
      const text = await file.text();
      const parsed = Papa.parse<Record<string, string>>(text, {
        header: true,
        skipEmptyLines: true,
      });
      const rowErrors: string[] = [];
      const rows: {
        displayName: string;
        loginName: string;
        role: AppRole;
        email: string;
        password: string;
        serviceRoleIds: string[];
        serviceModelIds: string[];
      }[] = [];

      const byName = (opts: Option[], raw: string) =>
        opts.find((o) => o.name.trim().toLowerCase() === raw.trim().toLowerCase());

      parsed.data.forEach((row, i) => {
        const line = i + 2;
        const displayName = (row["display_name"] ?? "").trim();
        if (!displayName) {
          rowErrors.push(`Line ${line}: missing display_name.`);
          return;
        }
        const role = normalizeRole(row["role"] ?? "singer");
        if (!role) {
          rowErrors.push(`Line ${line}: unknown role "${row["role"]}".`);
          return;
        }
        const roleIds: string[] = [];
        for (const tag of (row["service_roles"] ?? "").split(";").filter((s) => s.trim())) {
          const found = byName(serviceRoles, tag);
          if (found) roleIds.push(found.id);
          else rowErrors.push(`Line ${line}: unknown service role "${tag.trim()}".`);
        }
        const modelIds: string[] = [];
        for (const tag of (row["service_models"] ?? "").split(";").filter((s) => s.trim())) {
          const found = byName(models, tag);
          if (found) modelIds.push(found.id);
          else rowErrors.push(`Line ${line}: unknown service model "${tag.trim()}".`);
        }
        rows.push({
          displayName,
          loginName: displayName,
          role,
          email: (row["email"] ?? "").trim(),
          password: (row["password"] ?? "").trim(),
          serviceRoleIds: roleIds,
          serviceModelIds: modelIds,
        });
      });

      const res = await importMembers({ data: { rows } });
      return { ...res, rowErrors };
    },
    onSuccess: (res) => {
      setErrors([...res.rowErrors, ...res.errors]);
      setResult(`Created ${res.created} member(s).`);
      onDone();
    },
    onError: (e) => setErrors([e instanceof Error ? e.message : "Import failed."]),
  });

  function downloadTemplate() {
    const url = URL.createObjectURL(new Blob([TEMPLATE], { type: "text/csv" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = "members-template.csv";
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <section className="border border-border">
      <div className="border-b border-border px-6 py-4">
        <h2 className="label-micro">Bulk import members</h2>
      </div>
      <div className="space-y-4 px-6 py-5">
        <p className="text-sm text-muted-foreground">
          Columns: display_name, role, email, password, service_roles, service_models. Separate
          multiple tags with a semicolon. Email and password are only needed for admin or committee
          members.
        </p>
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={downloadTemplate}
            className="label-micro border border-border px-4 py-3 hover:bg-accent"
          >
            Download CSV template
          </button>
          <label className="label-micro cursor-pointer border border-border px-4 py-3 hover:bg-accent">
            {run.isPending ? "Importing…" : "Upload CSV"}
            <input
              type="file"
              accept=".csv,text/csv"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                e.target.value = "";
                if (!file) return;
                setErrors([]);
                setResult(null);
                run.mutate(file);
              }}
            />
          </label>
          {result && <span className="text-xs text-muted-foreground">{result}</span>}
        </div>
        {errors.length > 0 && (
          <ul className="border border-border px-4 py-3 text-xs" role="alert">
            {errors.map((err, i) => (
              <li key={i}>{err}</li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
