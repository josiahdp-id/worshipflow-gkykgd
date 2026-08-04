import { createServerFn } from "@tanstack/react-start";

export const LOGIN_EMAIL_DOMAIN = "members.worshipflow.app";

export function loginSlug(name: string) {
  return name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ".")
    .replace(/^\.+|\.+$/g, "");
}

export function syntheticEmail(loginName: string) {
  return `${loginSlug(loginName)}@${LOGIN_EMAIL_DOMAIN}`;
}

export type LoginMember = {
  id: string;
  display_name: string;
  login_name: string;
  needs_email_login: boolean;
  must_set_password: boolean;
};

/** Public: powers the "pick your name" sign-in dropdown. Only exposes names. */
export const listLoginMembers = createServerFn({ method: "GET" }).handler(
  async (): Promise<LoginMember[]> => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const [{ data: profiles }, { data: roles }] = await Promise.all([
      supabaseAdmin
        .from("profiles")
        .select("id,display_name,login_name,must_set_password,is_active")
        .eq("is_active", true)
        .order("display_name"),
      supabaseAdmin.from("user_roles").select("user_id,role"),
    ]);
    const privileged = new Set(
      (roles ?? [])
        .filter((r) => r.role === "admin" || r.role === "committee")
        .map((r) => r.user_id),
    );
    return (profiles ?? [])
      .filter((p) => !!p.login_name)
      .map((p) => ({
        id: p.id,
        display_name: p.display_name,
        login_name: p.login_name as string,
        needs_email_login: privileged.has(p.id),
        must_set_password: p.must_set_password,
      }));
  },
);

/** Public: first-time password setup for a name-only member. */
export const setInitialPassword = createServerFn({ method: "POST" })
  .inputValidator((input: { loginName: string; password: string }) => {
    if (!input.loginName?.trim()) throw new Error("Pick your name first.");
    if (!input.password || input.password.length < 6)
      throw new Error("Password must be at least 6 characters.");
    return input;
  })
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: profile } = await supabaseAdmin
      .from("profiles")
      .select("id,must_set_password,is_active")
      .ilike("login_name", data.loginName.trim())
      .maybeSingle();

    if (!profile || !profile.is_active) throw new Error("That member was not found.");
    if (!profile.must_set_password)
      throw new Error("A password is already set. Sign in with your password.");

    const { error } = await supabaseAdmin.auth.admin.updateUserById(profile.id, {
      password: data.password,
    });
    if (error) throw new Error(error.message);

    await supabaseAdmin.from("profiles").update({ must_set_password: false }).eq("id", profile.id);
    return { email: syntheticEmail(data.loginName) };
  });
