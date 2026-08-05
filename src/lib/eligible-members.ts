import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export type EligibleMember = {
  id: string;
  display_name: string;
  is_active: boolean;
  roleIds: string[];
  modelIds: string[];
};

/** Active members with their eligible service-role and service-model tags. */
export function useEligibleMembers() {
  return useQuery({
    queryKey: ["members_eligible"],
    queryFn: async (): Promise<EligibleMember[]> => {
      const [profiles, roles, models] = await Promise.all([
        supabase.from("profiles").select("id,display_name,is_active").order("display_name"),
        supabase.from("member_service_roles").select("user_id,service_role_id"),
        supabase.from("member_service_models").select("user_id,service_model_id"),
      ]);
      if (profiles.error) throw profiles.error;
      if (roles.error) throw roles.error;
      if (models.error) throw models.error;

      return (profiles.data ?? [])
        .filter((p) => p.is_active)
        .map((p) => ({
          id: p.id,
          display_name: p.display_name,
          is_active: p.is_active,
          roleIds: (roles.data ?? [])
            .filter((r) => r.user_id === p.id)
            .map((r) => r.service_role_id),
          modelIds: (models.data ?? [])
            .filter((m) => m.user_id === p.id)
            .map((m) => m.service_model_id),
        }));
    },
  });
}

/** Split members into those tagged for this role/model and everyone else. */
export function splitByEligibility(
  members: EligibleMember[],
  roleId: string | null,
  modelId: string | null,
) {
  const fits = (m: EligibleMember) => {
    const roleOk = !roleId || m.roleIds.length === 0 || m.roleIds.includes(roleId);
    const modelOk = !modelId || m.modelIds.length === 0 || m.modelIds.includes(modelId);
    const tagged =
      (!!roleId && m.roleIds.includes(roleId)) || (!!modelId && m.modelIds.includes(modelId));
    return tagged && roleOk && modelOk;
  };
  const eligible = members.filter(fits);
  const others = members.filter((m) => !eligible.includes(m));
  return { eligible, others };
}
