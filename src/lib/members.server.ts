import { syntheticEmail } from "@/lib/member-login";
import type { SupabaseClient } from "@supabase/supabase-js";

export type MemberRole = "admin" | "committee" | "worship_leader" | "singer" | "musician";

export type MemberInput = {
  displayName: string;
  loginName: string;
  role: MemberRole;
  email?: string;
  password?: string;
  serviceRoleIds?: string[];
  serviceModelIds?: string[];
};

export async function assertAdmin(supabase: SupabaseClient, userId: string) {
  const { data } = await supabase
    .from("user_roles")
    .select("role")
    .eq("user_id", userId)
    .eq("role", "admin")
    .maybeSingle();
  if (!data) throw new Error("Forbidden: admins only.");
}

async function admin() {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  return supabaseAdmin;
}

export async function syncTags(
  userId: string,
  serviceRoleIds: string[] | undefined,
  serviceModelIds: string[] | undefined,
) {
  const db = await admin();
  if (serviceRoleIds) {
    await db.from("member_service_roles").delete().eq("user_id", userId);
    if (serviceRoleIds.length)
      await db
        .from("member_service_roles")
        .insert(serviceRoleIds.map((id) => ({ user_id: userId, service_role_id: id })));
  }
  if (serviceModelIds) {
    await db.from("member_service_models").delete().eq("user_id", userId);
    if (serviceModelIds.length)
      await db
        .from("member_service_models")
        .insert(serviceModelIds.map((id) => ({ user_id: userId, service_model_id: id })));
  }
}

export async function createMemberRecord(input: MemberInput) {
  const db = await admin();
  const displayName = input.displayName.trim();
  const loginName = (input.loginName || displayName).trim();
  if (!displayName) throw new Error("Name is required.");

  const { data: clash } = await db
    .from("profiles")
    .select("id")
    .ilike("login_name", loginName)
    .maybeSingle();
  if (clash) throw new Error(`A member named "${loginName}" already exists.`);

  const needsEmail = input.role === "admin" || input.role === "committee";
  const email = needsEmail ? (input.email ?? "").trim() : syntheticEmail(loginName);
  if (needsEmail && !email) throw new Error("Admin and committee members need an email address.");
  if (needsEmail && !input.password)
    throw new Error("Set an initial password for admin/committee members.");

  const password = input.password || crypto.randomUUID();
  const seedRole = needsEmail ? "singer" : input.role;

  const { data: created, error } = await db.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { display_name: displayName, role: seedRole },
  });
  if (error || !created.user) throw new Error(error?.message ?? "Could not create the member.");

  const userId = created.user.id;

  await db
    .from("profiles")
    .update({
      display_name: displayName,
      login_name: loginName,
      is_active: true,
      must_set_password: !needsEmail,
    })
    .eq("id", userId);

  if (needsEmail) {
    await db.from("user_roles").delete().eq("user_id", userId);
    await db.from("user_roles").insert({ user_id: userId, role: input.role });
  }

  await syncTags(userId, input.serviceRoleIds ?? [], input.serviceModelIds ?? []);
  return { id: userId };
}

export async function updateMemberRecord(input: {
  userId: string;
  displayName?: string;
  loginName?: string;
  role?: MemberRole;
  serviceRoleIds?: string[];
  serviceModelIds?: string[];
}) {
  const db = await admin();
  const patch: { display_name?: string; login_name?: string } = {};
  if (input.displayName !== undefined) patch.display_name = input.displayName.trim();
  if (input.loginName !== undefined) patch.login_name = input.loginName.trim();
  if (Object.keys(patch).length) await db.from("profiles").update(patch).eq("id", input.userId);

  if (input.role) {
    await db.from("user_roles").delete().eq("user_id", input.userId);
    await db.from("user_roles").insert({ user_id: input.userId, role: input.role });
  }
  await syncTags(input.userId, input.serviceRoleIds, input.serviceModelIds);
  return { ok: true };
}

export async function setMemberActiveRecord(userId: string, active: boolean) {
  const db = await admin();
  const { error } = await db.from("profiles").update({ is_active: active }).eq("id", userId);
  if (error) throw new Error(error.message);
  return { ok: true };
}

export async function resetMemberPasswordRecord(userId: string) {
  const db = await admin();
  const { error } = await db.auth.admin.updateUserById(userId, { password: crypto.randomUUID() });
  if (error) throw new Error(error.message);
  await db
    .from("profiles")
    .update({ must_set_password: true, password_reset_pending: true })
    .eq("id", userId);
  return { ok: true };
}
