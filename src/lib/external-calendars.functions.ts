import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

export const getExternalCalendarEvents = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { fetchIcs } = await import("@/lib/ics.server");

    const { data: feeds, error } = await context.supabase
      .from("external_calendars")
      .select("id,name,ics_url,is_active")
      .eq("is_active", true);
    if (error) throw error;

    const events: {
      id: string;
      calendarId: string;
      calendarName: string;
      title: string;
      date: string;
      time: string;
      allDay: boolean;
      location: string;
    }[] = [];
    const errors: string[] = [];

    for (const feed of feeds ?? []) {
      try {
        const parsed = await fetchIcs(feed.ics_url);
        for (const e of parsed) {
          events.push({
            id: `${feed.id}:${e.uid}:${e.date}`,
            calendarId: feed.id,
            calendarName: feed.name,
            title: e.title,
            date: e.date,
            time: e.time,
            allDay: e.allDay,
            location: e.location,
          });
        }
      } catch (err) {
        errors.push(`${feed.name}: ${(err as Error).message}`);
      }
    }

    return { events, errors };
  });
