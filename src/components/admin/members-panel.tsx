import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { ROLE_LABEL, type AppRole } from "@/hooks/use-auth";
import {
  createMember,
  resetMemberPassword,
  setMemberActive,
  updateMember,
} from "@/lib/members.functions";
import { MemberCsvImport } from "./member-csv-import";

type Member = {
  id: string;
  display_name: string;
  
  is_active: boolean;
  must_set_password: boolean;
  roles: AppRole[];
  roleIds: string[];
  modelIds: string[];
};

const inputClass =
  "w-full border border-input bg-background px-3 py-2 text-sm outline-none focus:border-foreground";

const ALL_ROLES: AppRole[] = ["admin", "committee", "worship_leader", "singer", "musician"];

export function MembersPanel() {
  const qc = useQueryClient();
  const [editing, setEditing] = useState<string | null>(null);
  const [showInactive, setShowInactive] = useState(true);
  const [confirmResetId, setConfirmResetId] = useState<string | null>(null);
  const [resetDoneId, setResetDoneId] = useState<string | null>(null);

  const [name, setName] = useState("");
  const [role, setRole] = useState<AppRole>("singer");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [newRoleIds, setNewRoleIds] = useState<string[]>([]);
  const [newModelIds, setNewModelIds] = useState<string[]>([]);
  const [formError, setFormError] = useState<string | null>(null);

  const serviceRoles = useQuery({
    queryKey: ["service_roles"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("service_roles")
        .select("id,name,position")
        .order("position");
      if (error) throw error;
      return data;
    },
  });

  const models = useQuery({
    queryKey: ["service_models"],
    queryFn: async () => {
      const { data, error } = await supabase.from("service_models").select("id,name").order("name");
      if (error) throw error;
      return data;
    },
  });

  const members = useQuery({
    queryKey: ["members"],
    queryFn: async (): Promise<Member[]> => {
      const [profiles, roles, mRoles, mModels] = await Promise.all([
        supabase
          .from("profiles")
          .select("id,display_name,is_active,must_set_password")
          .order("display_name"),
        supabase.from("user_roles").select("user_id,role"),
        supabase.from("member_service_roles").select("user_id,service_role_id"),
        supabase.from("member_service_models").select("user_id,service_model_id"),
      ]);
      if (profiles.error) throw profiles.error;
      return (profiles.data ?? []).map((p) => ({
        id: p.id,
        display_name: p.display_name,

        is_active: p.is_active,
        must_set_password: p.must_set_password,
        roles: (roles.data ?? []).filter((r) => r.user_id === p.id).map((r) => r.role as AppRole),
        roleIds: (mRoles.data ?? [])
          .filter((r) => r.user_id === p.id)
          .map((r) => r.service_role_id),
        modelIds: (mModels.data ?? [])
          .filter((r) => r.user_id === p.id)
          .map((r) => r.service_model_id),
      }));
    },
  });

  const refresh = () => {
    void qc.invalidateQueries({ queryKey: ["members"] });
    void qc.invalidateQueries({ queryKey: ["members_simple"] });
  };

  const addMember = useMutation({
    mutationFn: async () =>
      createMember({
        data: {
          displayName: name.trim(),
          loginName: name.trim(),
          role,
          email: email.trim(),
          password,
          serviceRoleIds: newRoleIds,
          serviceModelIds: newModelIds,
        },
      }),
    onSuccess: () => {
      setName("");
      setEmail("");
      setPassword("");
      setNewRoleIds([]);
      setNewModelIds([]);
      setFormError(null);
      refresh();
    },
    onError: (e) => setFormError(e instanceof Error ? e.message : "Could not add the member."),
  });

  const saveMember = useMutation({
    mutationFn: async (vars: {
      userId: string;
      displayName: string;
      role: AppRole;
      serviceRoleIds: string[];
      serviceModelIds: string[];
    }) => updateMember({ data: { ...vars, loginName: vars.displayName } }),
    onSuccess: () => {
      setEditing(null);
      refresh();
    },
  });

  const toggleActive = useMutation({
    mutationFn: async (vars: { userId: string; active: boolean }) =>
      setMemberActive({ data: vars }),
    onSuccess: refresh,
  });

  const resetPassword = useMutation({
    mutationFn: async (userId: string) => resetMemberPassword({ data: { userId } }),
    onSuccess: (_data, userId) => {
      setConfirmResetId(null);
      setResetDoneId(userId);
      refresh();
    },
  });

  const visible = (members.data ?? []).filter((m) => showInactive || m.is_active);

  return (
    <div className="space-y-10">
      <section className="border border-border">
        <div className="border-b border-border px-6 py-4">
          <h2 className="label-micro">Add member</h2>
        </div>
        <form
          className="space-y-4 px-6 py-5"
          onSubmit={(e) => {
            e.preventDefault();
            if (name.trim()) addMember.mutate();
          }}
        >
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            <label className="space-y-2">
              <span className="label-micro block">Full name</span>
              <input
                className={inputClass}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Maria Santos"
              />
            </label>
            <label className="space-y-2">
              <span className="label-micro block">Role</span>
              <select
                className={inputClass}
                value={role}
                onChange={(e) => setRole(e.target.value as AppRole)}
              >
                {ALL_ROLES.map((r) => (
                  <option key={r} value={r}>
                    {ROLE_LABEL[r]}
                  </option>
                ))}
              </select>
            </label>
          </div>

          {(role === "admin" || role === "committee") && (
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              <label className="space-y-2">
                <span className="label-micro block">Email</span>
                <input
                  type="email"
                  className={inputClass}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </label>
              <label className="space-y-2">
                <span className="label-micro block">Initial password</span>
                <input
                  type="password"
                  className={inputClass}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </label>
            </div>
          )}

          <TagPicker
            label="Eligible service roles"
            options={(serviceRoles.data ?? []).map((r) => ({ id: r.id, name: r.name }))}
            selected={newRoleIds}
            onChange={setNewRoleIds}
          />
          <TagPicker
            label="Eligible service models"
            options={(models.data ?? []).map((m) => ({ id: m.id, name: m.name }))}
            selected={newModelIds}
            onChange={setNewModelIds}
          />

          {formError && (
            <p className="border border-foreground px-3 py-2 text-xs" role="alert">
              {formError}
            </p>
          )}
          <button
            type="submit"
            disabled={addMember.isPending}
            className="label-micro bg-foreground px-5 py-3 text-background hover:opacity-80 disabled:opacity-40"
          >
            {addMember.isPending ? "Adding…" : "Add member"}
          </button>
          {role !== "admin" && role !== "committee" && (
            <p className="text-xs text-muted-foreground">
              No email needed — this member signs in by picking their name and setting a password
              the first time.
            </p>
          )}
        </form>
      </section>

      <MemberCsvImport
        serviceRoles={(serviceRoles.data ?? []).map((r) => ({ id: r.id, name: r.name }))}
        models={(models.data ?? []).map((m) => ({ id: m.id, name: m.name }))}
        onDone={refresh}
      />

      <section className="border border-border">
        <div className="flex items-center justify-between border-b border-border px-6 py-4">
          <h2 className="label-micro">Members</h2>
          <label className="label-micro flex items-center gap-2">
            <input
              type="checkbox"
              className="h-4 w-4 accent-foreground"
              checked={showInactive}
              onChange={(e) => setShowInactive(e.target.checked)}
            />
            Show inactive
          </label>
        </div>
        {members.isLoading && <p className="px-6 py-6 text-sm text-muted-foreground">Loading…</p>}
        <ul>
          {visible.map((m) => {
            const open = editing === m.id;
            return (
              <li key={m.id} className="border-b border-border last:border-b-0">
                <div className="flex flex-wrap items-center justify-between gap-4 px-6 py-4">
                  <div>
                    <span className={`text-sm ${m.is_active ? "" : "line-through opacity-50"}`}>
                      {m.display_name || "Unnamed member"}
                    </span>
                    <span className="label-micro ml-3 text-muted-foreground">
                      {m.roles.map((r) => ROLE_LABEL[r]).join(" · ") || "No role"}
                      {m.must_set_password ? " · password not set" : ""}
                    </span>
                    <p className="label-micro mt-1 text-muted-foreground">
                      {m.roleIds.length} role tag(s) · {m.modelIds.length} model tag(s)
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      onClick={() => setEditing(open ? null : m.id)}
                      className="label-micro border border-border px-3 py-2 hover:bg-accent"
                    >
                      {open ? "Close" : "Edit"}
                    </button>
                    {confirmResetId === m.id ? (
                      <>
                        <button
                          onClick={() => resetPassword.mutate(m.id)}
                          disabled={resetPassword.isPending}
                          className="label-micro bg-foreground px-3 py-2 text-background hover:opacity-80 disabled:opacity-40"
                        >
                          {resetPassword.isPending ? "Resetting…" : "Yes, reset"}
                        </button>
                        <button
                          onClick={() => setConfirmResetId(null)}
                          className="label-micro border border-border px-3 py-2 hover:bg-accent"
                        >
                          Cancel
                        </button>
                      </>
                    ) : (
                      <button
                        onClick={() => {
                          setConfirmResetId(m.id);
                          setResetDoneId(null);
                        }}
                        className="label-micro border border-border px-3 py-2 hover:bg-accent"
                      >
                        Reset password
                      </button>
                    )}
                    <button
                      onClick={() => toggleActive.mutate({ userId: m.id, active: !m.is_active })}
                      className="label-micro border border-border px-3 py-2 hover:bg-accent"
                    >
                      {m.is_active ? "Deactivate" : "Reactivate"}
                    </button>
                  </div>
                </div>
                {resetDoneId === m.id && (
                  <p className="border-t border-border px-6 py-3 text-xs text-muted-foreground">
                    Password reset — {m.display_name || "this member"} will choose a new password
                    the next time they sign in.
                  </p>
                )}
                {open && (
                  <MemberEditor
                    member={m}
                    serviceRoles={(serviceRoles.data ?? []).map((r) => ({ id: r.id, name: r.name }))}
                    models={(models.data ?? []).map((x) => ({ id: x.id, name: x.name }))}
                    onSave={(vars) => saveMember.mutate({ userId: m.id, ...vars })}
                    pending={saveMember.isPending}
                  />
                )}
              </li>
            );
          })}
        </ul>
        {members.error && (
          <p className="px-6 py-4 text-xs" role="alert">
            {(members.error as Error).message}
          </p>
        )}
      </section>
    </div>
  );
}

function MemberEditor({
  member,
  serviceRoles,
  models,
  onSave,
  pending,
}: {
  member: Member;
  serviceRoles: { id: string; name: string }[];
  models: { id: string; name: string }[];
  onSave: (vars: {
    displayName: string;
    role: AppRole;
    serviceRoleIds: string[];
    serviceModelIds: string[];
  }) => void;
  pending: boolean;
}) {
  const [displayName, setDisplayName] = useState(member.display_name);
  const [role, setRole] = useState<AppRole>(member.roles[0] ?? "singer");
  const [roleIds, setRoleIds] = useState<string[]>(member.roleIds);
  const [modelIds, setModelIds] = useState<string[]>(member.modelIds);

  return (
    <div className="space-y-4 border-t border-border bg-accent/40 px-6 py-5">
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        <label className="space-y-2">
          <span className="label-micro block">Name</span>
          <input
            className={inputClass}
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
          />
        </label>
        <label className="space-y-2">
          <span className="label-micro block">Role</span>
          <select
            className={inputClass}
            value={role}
            onChange={(e) => setRole(e.target.value as AppRole)}
          >
            {ALL_ROLES.map((r) => (
              <option key={r} value={r}>
                {ROLE_LABEL[r]}
              </option>
            ))}
          </select>
        </label>
      </div>
      <TagPicker
        label="Eligible service roles"
        options={serviceRoles}
        selected={roleIds}
        onChange={setRoleIds}
      />
      <TagPicker
        label="Eligible service models"
        options={models}
        selected={modelIds}
        onChange={setModelIds}
      />
      <button
        onClick={() =>
          onSave({ displayName, role, serviceRoleIds: roleIds, serviceModelIds: modelIds })
        }
        disabled={pending}
        className="label-micro bg-foreground px-5 py-3 text-background hover:opacity-80 disabled:opacity-40"
      >
        {pending ? "Saving…" : "Save changes"}
      </button>
    </div>
  );
}

function TagPicker({
  label,
  options,
  selected,
  onChange,
}: {
  label: string;
  options: { id: string; name: string }[];
  selected: string[];
  onChange: (next: string[]) => void;
}) {
  return (
    <div className="space-y-2">
      <span className="label-micro block">{label}</span>
      <div className="flex flex-wrap gap-2">
        {options.length === 0 && (
          <span className="text-xs text-muted-foreground">Nothing to choose yet.</span>
        )}
        {options.map((o) => {
          const on = selected.includes(o.id);
          return (
            <button
              key={o.id}
              type="button"
              onClick={() =>
                onChange(on ? selected.filter((x) => x !== o.id) : [...selected, o.id])
              }
              className={`label-micro border border-border px-3 py-2 ${
                on ? "bg-foreground text-background" : "hover:bg-accent"
              }`}
            >
              {o.name}
            </button>
          );
        })}
      </div>
    </div>
  );
}
