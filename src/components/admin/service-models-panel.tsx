import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";

type Model = {
  id: string;
  name: string;
  description: string;
  is_active: boolean;
};

type Component = {
  id: string;
  service_model_id: string;
  label: string;
  kind: string;
  position: number;
};

const KINDS = ["song", "reading", "prayer", "sermon", "note", "other"];

const inputClass =
  "w-full border border-input bg-background px-3 py-2 text-sm outline-none focus:border-foreground";

export function ServiceModelsPanel() {
  const qc = useQueryClient();
  const [selected, setSelected] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [compLabel, setCompLabel] = useState("");
  const [compKind, setCompKind] = useState("other");

  const models = useQuery({
    queryKey: ["service_models"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("service_models")
        .select("id,name,description,is_active")
        .order("created_at");
      if (error) throw error;
      return data as Model[];
    },
  });

  const activeId = selected ?? models.data?.[0]?.id ?? null;

  const components = useQuery({
    queryKey: ["components", activeId],
    enabled: !!activeId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("service_model_components")
        .select("id,service_model_id,label,kind,position")
        .eq("service_model_id", activeId!)
        .order("position");
      if (error) throw error;
      return data as Component[];
    },
  });

  const createModel = useMutation({
    mutationFn: async () => {
      const { error } = await supabase
        .from("service_models")
        .insert({ name: name.trim(), description: description.trim() });
      if (error) throw error;
    },
    onSuccess: () => {
      setName("");
      setDescription("");
      void qc.invalidateQueries({ queryKey: ["service_models"] });
    },
  });

  const deleteModel = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("service_models").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      setSelected(null);
      void qc.invalidateQueries({ queryKey: ["service_models"] });
    },
  });

  const renameModel = useMutation({
    mutationFn: async ({ id, value }: { id: string; value: string }) => {
      const { error } = await supabase.from("service_models").update({ name: value }).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => void qc.invalidateQueries({ queryKey: ["service_models"] }),
  });

  const copyModel = useMutation({
    mutationFn: async (source: Model) => {
      const { data: created, error } = await supabase
        .from("service_models")
        .insert({ name: `${source.name} (copy)`, description: source.description })
        .select("id")
        .single();
      if (error) throw error;

      const { data: comps, error: cErr } = await supabase
        .from("service_model_components")
        .select("label,kind,position")
        .eq("service_model_id", source.id)
        .order("position");
      if (cErr) throw cErr;

      if (comps && comps.length > 0) {
        const { error: iErr } = await supabase.from("service_model_components").insert(
          comps.map((c) => ({
            service_model_id: created.id,
            label: c.label,
            kind: c.kind,
            position: c.position,
          })),
        );
        if (iErr) throw iErr;
      }
      return created.id as string;
    },
    onSuccess: (id) => {
      setSelected(id);
      void qc.invalidateQueries({ queryKey: ["service_models"] });
    },
  });


  const addComponent = useMutation({
    mutationFn: async () => {
      const position = (components.data?.length ?? 0) + 1;
      const { error } = await supabase.from("service_model_components").insert({
        service_model_id: activeId!,
        label: compLabel.trim(),
        kind: compKind,
        position,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      setCompLabel("");
      void qc.invalidateQueries({ queryKey: ["components", activeId] });
    },
  });

  const deleteComponent = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("service_model_components").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => void qc.invalidateQueries({ queryKey: ["components", activeId] }),
  });

  const moveComponent = useMutation({
    mutationFn: async ({ index, dir }: { index: number; dir: -1 | 1 }) => {
      const list = components.data ?? [];
      const a = list[index];
      const b = list[index + dir];
      if (!a || !b) return;
      const { error: e1 } = await supabase
        .from("service_model_components")
        .update({ position: b.position })
        .eq("id", a.id);
      if (e1) throw e1;
      const { error: e2 } = await supabase
        .from("service_model_components")
        .update({ position: a.position })
        .eq("id", b.id);
      if (e2) throw e2;
    },
    onSuccess: () => void qc.invalidateQueries({ queryKey: ["components", activeId] }),
  });

  const activeModel = models.data?.find((m) => m.id === activeId) ?? null;

  return (
    <div className="grid grid-cols-1 gap-10 lg:grid-cols-[320px_1fr]">
      <section className="border border-border">
        <div className="border-b border-border px-5 py-4">
          <h2 className="label-micro">Service models</h2>
        </div>

        <ul>
          {models.isLoading && <li className="px-5 py-4 text-sm text-muted-foreground">Loading…</li>}
          {models.data?.length === 0 && (
            <li className="px-5 py-4 text-sm text-muted-foreground">No models yet.</li>
          )}
          {models.data?.map((m) => (
            <li key={m.id} className="border-b border-border">
              <button
                onClick={() => setSelected(m.id)}
                className={`w-full px-5 py-4 text-left text-sm hover:bg-accent ${
                  m.id === activeId ? "bg-accent" : ""
                }`}
              >
                <span className="block font-medium">{m.name}</span>
                {m.description && (
                  <span className="mt-1 block text-xs text-muted-foreground">{m.description}</span>
                )}
              </button>
            </li>
          ))}
        </ul>

        <form
          className="space-y-3 px-5 py-5"
          onSubmit={(e) => {
            e.preventDefault();
            if (name.trim()) createModel.mutate();
          }}
        >
          <span className="label-micro block">New model</span>
          <input
            className={inputClass}
            placeholder="Sunday Service"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
          <input
            className={inputClass}
            placeholder="Description (optional)"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
          <button
            type="submit"
            disabled={createModel.isPending}
            className="label-micro w-full bg-foreground px-4 py-3 text-background hover:opacity-80 disabled:opacity-40"
          >
            Add model
          </button>
          {createModel.error && (
            <p className="text-xs" role="alert">
              {(createModel.error as Error).message}
            </p>
          )}
        </form>
      </section>

      <section className="border border-border">
        {!activeModel ? (
          <p className="px-6 py-10 text-sm text-muted-foreground">
            Create a service model to define its default liturgy components.
          </p>
        ) : (
          <>
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border px-6 py-4">
              <div>
                <span className="label-micro text-muted-foreground">Default liturgy</span>
                <input
                  className="mt-1 block w-full border-none bg-transparent text-2xl font-medium tracking-tight outline-none"
                  value={activeModel.name}
                  onChange={(e) =>
                    qc.setQueryData<Model[]>(["service_models"], (old) =>
                      (old ?? []).map((m) =>
                        m.id === activeModel.id ? { ...m, name: e.target.value } : m,
                      ),
                    )
                  }
                  onBlur={(e) =>
                    renameModel.mutate({ id: activeModel.id, value: e.target.value.trim() })
                  }
                />
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => copyModel.mutate(activeModel)}
                  disabled={copyModel.isPending}
                  className="label-micro border border-border px-3 py-2 hover:bg-accent disabled:opacity-40"
                >
                  {copyModel.isPending ? "Copying…" : "Copy model"}
                </button>
                <button
                  onClick={() => deleteModel.mutate(activeModel.id)}
                  className="label-micro border border-border px-3 py-2 hover:bg-accent"
                >
                  Delete model
                </button>
              </div>

            </div>

            <ol>
              {components.data?.length === 0 && (
                <li className="px-6 py-6 text-sm text-muted-foreground">No components yet.</li>
              )}
              {components.data?.map((c, i) => (
                <li
                  key={c.id}
                  className="flex items-center justify-between gap-4 border-b border-border px-6 py-4"
                >
                  <div className="flex items-baseline gap-4">
                    <span className="label-micro text-muted-foreground">
                      {String(i + 1).padStart(2, "0")}
                    </span>
                    <div>
                      <span className="text-sm">{c.label}</span>
                      <span className="label-micro ml-3 text-muted-foreground">{c.kind}</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      aria-label="Move up"
                      disabled={i === 0}
                      onClick={() => moveComponent.mutate({ index: i, dir: -1 })}
                      className="label-micro border border-border px-2 py-1 hover:bg-accent disabled:opacity-30"
                    >
                      ↑
                    </button>
                    <button
                      aria-label="Move down"
                      disabled={i === (components.data?.length ?? 0) - 1}
                      onClick={() => moveComponent.mutate({ index: i, dir: 1 })}
                      className="label-micro border border-border px-2 py-1 hover:bg-accent disabled:opacity-30"
                    >
                      ↓
                    </button>
                    <button
                      onClick={() => deleteComponent.mutate(c.id)}
                      className="label-micro border border-border px-2 py-1 hover:bg-accent"
                    >
                      Remove
                    </button>
                  </div>
                </li>
              ))}
            </ol>

            <form
              className="flex flex-wrap items-end gap-3 px-6 py-5"
              onSubmit={(e) => {
                e.preventDefault();
                if (compLabel.trim()) addComponent.mutate();
              }}
            >
              <div className="min-w-[200px] flex-1 space-y-2">
                <span className="label-micro block">Component</span>
                <input
                  className={inputClass}
                  placeholder="Opening Song"
                  value={compLabel}
                  onChange={(e) => setCompLabel(e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <span className="label-micro block">Type</span>
                <select
                  className={inputClass}
                  value={compKind}
                  onChange={(e) => setCompKind(e.target.value)}
                >
                  {KINDS.map((k) => (
                    <option key={k} value={k}>
                      {k}
                    </option>
                  ))}
                </select>
              </div>
              <button
                type="submit"
                className="label-micro bg-foreground px-5 py-3 text-background hover:opacity-80"
              >
                Add
              </button>
            </form>
          </>
        )}
      </section>
    </div>
  );
}
