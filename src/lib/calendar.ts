import { useQuery } from "@tanstack/react-query";
import {
  addDays,
  addMonths,
  addWeeks,
  endOfMonth,
  endOfWeek,
  format,
  parseISO,
  startOfMonth,
  startOfWeek,
} from "date-fns";
import { supabase } from "@/integrations/supabase/client";
import { getExternalCalendarEvents } from "@/lib/external-calendars.functions";
import { isActiveSchedule } from "@/lib/archive";

export type CalendarView = "month" | "week" | "schedule";

export type ServiceAssignment = { roleName: string; memberName: string; userId: string };

export type ServiceEvent = {
  id: string;
  date: string;
  time: string;
  modelName: string;
  sermonTopic: string;
  bibleVerses: string;
  assignments: ServiceAssignment[];
  mine: boolean;
  myRoles: string[];
};

export type ExternalEvent = {
  id: string;
  calendarName: string;
  title: string;
  date: string;
  time: string;
  allDay: boolean;
  location: string;
};

export function isoDate(d: Date) {
  return format(d, "yyyy-MM-dd");
}

export function periodTitle(view: CalendarView, cursor: Date) {
  if (view === "month") return format(cursor, "MMMM yyyy");
  if (view === "week") {
    const s = startOfWeek(cursor, { weekStartsOn: 0 });
    const e = endOfWeek(cursor, { weekStartsOn: 0 });
    const sameMonth = s.getMonth() === e.getMonth();
    return sameMonth
      ? `${format(s, "MMM d")} – ${format(e, "d, yyyy")}`
      : `${format(s, "MMM d")} – ${format(e, "MMM d, yyyy")}`;
  }
  return "Upcoming";
}

export function shiftCursor(view: CalendarView, cursor: Date, dir: -1 | 1) {
  if (view === "month") return addMonths(cursor, dir);
  if (view === "week") return addWeeks(cursor, dir);
  return addDays(cursor, dir * 30);
}

/** Every day rendered in the month grid, including leading/trailing days. */
export function monthGridDays(cursor: Date) {
  const start = startOfWeek(startOfMonth(cursor), { weekStartsOn: 0 });
  const end = endOfWeek(endOfMonth(cursor), { weekStartsOn: 0 });
  const days: Date[] = [];
  for (let d = start; d <= end; d = addDays(d, 1)) days.push(d);
  return days;
}

export function weekDays(cursor: Date) {
  const start = startOfWeek(cursor, { weekStartsOn: 0 });
  return Array.from({ length: 7 }, (_, i) => addDays(start, i));
}

export function prettyDate(date: string) {
  return format(parseISO(date), "EEE d MMM yyyy");
}

type Row = {
  id: string;
  service_date: string;
  service_time: string;
  service_model_id: string | null;
  sermon_topic: string;
  bible_verses: string;
  archived_at: string | null;
};

export function useServiceEvents(userId: string | null) {
  return useQuery({
    queryKey: ["calendar_services", userId],
    queryFn: async (): Promise<ServiceEvent[]> => {
      const [schedules, assignments, roles, models, profiles] = await Promise.all([
        supabase
          .from("service_schedules")
          .select(
            "id,service_date,service_time,service_model_id,sermon_topic,bible_verses,archived_at",
          )
          .order("service_date")
          .order("service_time"),
        supabase.from("schedule_assignments").select("schedule_id,service_role_id,user_id"),
        supabase.from("service_roles").select("id,name").order("position"),
        supabase.from("service_models").select("id,name"),
        supabase.from("profiles").select("id,display_name"),
      ]);
      if (schedules.error) throw schedules.error;
      if (assignments.error) throw assignments.error;
      if (roles.error) throw roles.error;
      if (models.error) throw models.error;
      if (profiles.error) throw profiles.error;

      const roleName = new Map((roles.data ?? []).map((r) => [r.id, r.name] as const));
      const modelName = new Map((models.data ?? []).map((m) => [m.id, m.name] as const));
      const memberName = new Map((profiles.data ?? []).map((p) => [p.id, p.display_name] as const));

      return (schedules.data as Row[])
        .filter(isActiveSchedule)
        .map((s) => {
          const rows = (assignments.data ?? []).filter((a) => a.schedule_id === s.id);
          const mapped: ServiceAssignment[] = rows.map((a) => ({
            roleName: roleName.get(a.service_role_id) ?? "Role",
            memberName: memberName.get(a.user_id) ?? "Member",
            userId: a.user_id,
          }));
          const myRoles = userId
            ? mapped.filter((a) => a.userId === userId).map((a) => a.roleName)
            : [];
          return {
            id: s.id,
            date: s.service_date,
            time: s.service_time.slice(0, 5),
            modelName: s.service_model_id ? (modelName.get(s.service_model_id) ?? "") : "",
            sermonTopic: s.sermon_topic,
            bibleVerses: s.bible_verses,
            assignments: mapped,
            mine: myRoles.length > 0,
            myRoles,
          };
        });
    },
  });
}

export function useExternalEvents() {
  return useQuery({
    queryKey: ["calendar_external"],
    staleTime: 5 * 60_000,
    queryFn: async () => {
      try {
        const res = await getExternalCalendarEvents();
        return res as { events: ExternalEvent[]; errors: string[] };
      } catch (err) {
        return { events: [] as ExternalEvent[], errors: [(err as Error).message] };
      }
    },
  });
}
