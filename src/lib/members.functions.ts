import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import type { MemberInput, MemberRole } from "@/lib/members.server";

export const createMember = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: MemberInput) => input)
  .handler(async ({ data, context }) => {
    const m = await import("@/lib/members.server");
    await m.assertAdmin(context.supabase, context.userId);
    return m.createMemberRecord(data);
  });

export const updateMember = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(
    (input: {
      userId: string;
      displayName?: string;
      loginName?: string;
      role?: MemberRole;
      serviceRoleIds?: string[];
      serviceModelIds?: string[];
    }) => input,
  )
  .handler(async ({ data, context }) => {
    const m = await import("@/lib/members.server");
    await m.assertAdmin(context.supabase, context.userId);
    return m.updateMemberRecord(data);
  });

export const setMemberActive = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { userId: string; active: boolean }) => input)
  .handler(async ({ data, context }) => {
    const m = await import("@/lib/members.server");
    await m.assertAdmin(context.supabase, context.userId);
    return m.setMemberActiveRecord(data.userId, data.active);
  });

export const resetMemberPassword = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { userId: string }) => input)
  .handler(async ({ data, context }) => {
    const m = await import("@/lib/members.server");
    await m.assertAdmin(context.supabase, context.userId);
    return m.resetMemberPasswordRecord(data.userId);
  });

export const importMembers = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { rows: MemberInput[] }) => input)
  .handler(async ({ data, context }) => {
    const m = await import("@/lib/members.server");
    await m.assertAdmin(context.supabase, context.userId);
    const errors: string[] = [];
    let created = 0;
    for (const row of data.rows) {
      try {
        await m.createMemberRecord(row);
        created += 1;
      } catch (err) {
        errors.push(`${row.displayName}: ${err instanceof Error ? err.message : "failed"}`);
      }
    }
    return { created, errors };
  });

export const deleteArchivedSchedules = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { ids: string[] }) => input)
  .handler(async ({ data, context }) => {
    const m = await import("@/lib/members.server");
    await m.assertAdmin(context.supabase, context.userId);
    if (data.ids.length === 0) return { deleted: 0 };
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    await supabaseAdmin.from("liturgy_items").delete().in("service_schedule_id", data.ids);
    await supabaseAdmin.from("schedule_assignments").delete().in("schedule_id", data.ids);
    const { error } = await supabaseAdmin.from("service_schedules").delete().in("id", data.ids);
    if (error) throw new Error(error.message);
    return { deleted: data.ids.length };
  });
