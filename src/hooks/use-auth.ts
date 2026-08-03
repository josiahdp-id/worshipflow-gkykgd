import { useEffect, useState } from "react";
import type { Session, User } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";

export type AppRole = "admin" | "committee" | "worship_leader" | "singer" | "musician";

export const ROLE_LABEL: Record<AppRole, string> = {
  admin: "Admin",
  committee: "Committee",
  worship_leader: "Worship Leader",
  singer: "Singer",
  musician: "Musician",
};

export const SELF_SERVE_ROLES: AppRole[] = ["worship_leader", "singer", "musician"];

export function primaryRole(roles: AppRole[]): AppRole | null {
  const order: AppRole[] = ["admin", "committee", "worship_leader", "singer", "musician"];
  return order.find((r) => roles.includes(r)) ?? null;
}

export function useAuth() {
  const [session, setSession] = useState<Session | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [roles, setRoles] = useState<AppRole[]>([]);
  const [displayName, setDisplayName] = useState<string>("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    async function loadProfile(uid: string, attempt = 0) {
      const [{ data: roleRows }, { data: profile }] = await Promise.all([
        supabase.from("user_roles").select("role").eq("user_id", uid),
        supabase.from("profiles").select("display_name").eq("id", uid).maybeSingle(),
      ]);
      if (!active) return;
      const found = ((roleRows ?? []) as { role: AppRole }[]).map((r) => r.role);
      // Right after signup the role row is created by a database trigger; retry briefly.
      if (found.length === 0 && attempt < 3) {
        setTimeout(() => void loadProfile(uid, attempt + 1), 700);
        return;
      }
      setRoles(found);
      setDisplayName(profile?.display_name ?? "");
      setLoading(false);
    }

    const { data: sub } = supabase.auth.onAuthStateChange((_event, s) => {
      setSession(s);
      setUser(s?.user ?? null);
      if (s?.user) {
        void loadProfile(s.user.id);
      } else {
        setRoles([]);
        setDisplayName("");
        setLoading(false);
      }
    });

    void supabase.auth.getSession().then(({ data }) => {
      if (!active) return;
      setSession(data.session);
      setUser(data.session?.user ?? null);
      if (data.session?.user) void loadProfile(data.session.user.id);
      else setLoading(false);
    });

    return () => {
      active = false;
      sub.subscription.unsubscribe();
    };
  }, []);

  return {
    session,
    user,
    roles,
    displayName,
    loading,
    isAdmin: roles.includes("admin"),
    isCommittee: roles.includes("committee"),
    role: primaryRole(roles),
  };
}
