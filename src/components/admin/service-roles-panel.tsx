import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";

type Role = { id: string; name: string; position: number };

const inputClass =
  "w-full border border-input bg-background px-3 py-2 text-sm outline-none focus:border-foreground";

export function ServiceRolesPanel() {
  const qc = useQueryClient();
  const [name, setName] = useState("");

  const roles = useQuery({
    queryKey: ["service_roles"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("service_roles")
        .select("id,name,position")
        .order("position");
      if (error) throw error;
      return data as Role[];
    },
  });

  const invalidate = () => void qc.invalidateQueries({ queryKey: ["service_roles"] });

  const addRole = useMutation({
    mutationFn: async () => {
      const position = (roles.data?.length ?? 0) + 1;
      const { error } = await supabase
        .from("service_roles")
        .insert({ name: name.trim(), position });
      if (error) throw error;
    },
    onSuccess: () => {
      setName("");
      invalidate();
    },
  });

  const renameRole = useMutation({
    mutationFn: async ({ id, value }: { id: string; value: string }) => {
      const { error } = await supabase.from("service_roles").update({ name: value }).eq("id", id);
      if (error) throw error;
    },
    onSuccess: invalidate,
  });

  const deleteRole = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("service_roles").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: invalidate,
  });

  return (
    <section className="max-w-2xl border border-border">
      <div className="border-b border-border px-6 py-4">
        <h2 className="label-micro">Service roles</h2>
      </div>
      {roles.isLoading && <p className="px-6 py-6 text-sm text-muted-foreground">Loading…</p>}
      <ul>
        {roles.data?.map((r) => (
          <li
            key={r.id}
            className="flex items-center gap-4 border-b border-border px-6 py-3"
          >
            <input
              className="flex-1 border-none bg-transparent text-sm outline-none"
              defaultValue={r.name}
              onBlur={(e) => {
                const value = e.target.value.trim();
                if (value && value !== r.name) renameRole.mutate({ id: r.id, value });
              }}
            />
            <button
              onClick={() => deleteRole.mutate(r.id)}
              className="label-micro border border-border px-3 py-2 hover:bg-accent"
            >
              Delete
            </button>
          </li>
        ))}
      </ul>
      <form
        className="flex flex-wrap items-end gap-3 px-6 py-5"
        onSubmit={(e) => {
          e.preventDefault();
          if (name.trim()) addRole.mutate();
        }}
      >
        <div className="min-w-[200px] flex-1 space-y-2">
          <span className="label-micro block">New role</span>
          <input
            className={inputClass}
            placeholder="Sound Engineer"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </div>
        <button
          type="submit"
          className="label-micro bg-foreground px-5 py-3 text-background hover:opacity-80"
        >
          Add
        </button>
        {addRole.error && (
          <p className="w-full text-xs" role="alert">
            {(addRole.error as Error).message}
          </p>
        )}
      </form>
    </section>
  );
}
