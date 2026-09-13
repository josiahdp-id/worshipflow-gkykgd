import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export type LiturgyItem = {
  id: string;
  position: number;
  kind: string;
  label: string;
  content: string;
  song_id: string | null;
  is_wl_note: boolean;
  font_size: number;
  font_style: string;
  text_align: string;
  songTitle: string;
  songAuthor: string;
  songKey: string;
  songLyrics: string;
};

export type LiturgyService = {
  id: string;
  date: string;
  time: string;
  modelName: string;
  sermonTopic: string;
  bibleVerses: string;
  assignments: { roleName: string; memberName: string }[];
};

export function useLiturgy(scheduleId: string) {
  return useQuery({
    queryKey: ["liturgy_page", scheduleId],
    queryFn: async () => {
      const [schedule, items, songs, assignments, roles, profiles, models] = await Promise.all([
        supabase
          .from("service_schedules")
          .select("id,service_date,service_time,service_model_id,sermon_topic,bible_verses")
          .eq("id", scheduleId)
          .maybeSingle(),
        supabase
          .from("liturgy_items")
          .select(
            "id,position,kind,label,content,song_id,is_wl_note,font_size,font_style,text_align",
          )
          .eq("service_schedule_id", scheduleId)
          .order("position"),
        supabase.from("songs").select("id,title,author,default_key,lyrics"),
        supabase.from("schedule_assignments").select("service_role_id,user_id").eq("schedule_id", scheduleId),
        supabase.from("service_roles").select("id,name").order("position"),
        supabase.from("profiles").select("id,display_name"),
        supabase.from("service_models").select("id,name"),
      ]);
      if (schedule.error) throw schedule.error;
      if (items.error) throw items.error;
      if (!schedule.data) throw new Error("Service not found.");

      const songMap = new Map((songs.data ?? []).map((s) => [s.id, s] as const));
      const roleName = new Map((roles.data ?? []).map((r) => [r.id, r.name] as const));
      const memberName = new Map((profiles.data ?? []).map((p) => [p.id, p.display_name] as const));
      const modelName = new Map((models.data ?? []).map((m) => [m.id, m.name] as const));

      const service: LiturgyService = {
        id: schedule.data.id,
        date: schedule.data.service_date,
        time: String(schedule.data.service_time).slice(0, 5),
        modelName: schedule.data.service_model_id
          ? (modelName.get(schedule.data.service_model_id) ?? "")
          : "",
        sermonTopic: schedule.data.sermon_topic,
        bibleVerses: schedule.data.bible_verses,
        assignments: (assignments.data ?? []).map((a) => ({
          roleName: roleName.get(a.service_role_id) ?? "Role",
          memberName: memberName.get(a.user_id) ?? "Member",
        })),
      };

      const list: LiturgyItem[] = (items.data ?? []).map((i) => {
        const song = i.song_id ? songMap.get(i.song_id) : undefined;
        return {
          ...i,
          songTitle: song?.title ?? "",
          songAuthor: song?.author ?? "",
          songKey: song?.default_key ?? "",
          songLyrics: song?.lyrics ?? "",
        };
      });

      const songList = (songs.data ?? [])
        .map((s) => ({ id: s.id, title: s.title, author: s.author, default_key: s.default_key }))
        .sort((a, b) => a.title.localeCompare(b.title));

      return { service, items: list, songList };
    },
  });
}
