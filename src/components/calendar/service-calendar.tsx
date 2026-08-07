import { useEffect, useMemo, useRef, useState } from "react";
import { format, isSameMonth, isToday, parseISO } from "date-fns";
import {
  isoDate,
  monthGridDays,
  periodTitle,
  prettyDate,
  shiftCursor,
  useExternalEvents,
  useServiceEvents,
  weekDays,
  type CalendarView,
  type ExternalEvent,
  type ServiceEvent,
} from "@/lib/calendar";
import { EventDetail } from "@/components/calendar/event-detail";

const VIEWS: { id: CalendarView; label: string }[] = [
  { id: "month", label: "Month" },
  { id: "week", label: "Week" },
  { id: "schedule", label: "Schedule" },
];

function ServiceChip({
  service,
  active,
  onClick,
  compact = true,
}: {
  service: ServiceEvent;
  active: boolean;
  onClick: () => void;
  compact?: boolean;
}) {
  const base = service.mine
    ? "bg-assigned-service text-foreground"
    : "border border-border bg-background hover:bg-accent";
  return (
    <button
      onClick={onClick}
      className={`block w-full truncate px-2 py-1 text-left text-[11px] leading-tight ${base} ${
        active ? "ring-1 ring-foreground ring-offset-1 ring-offset-background" : ""
      }`}
      title={`${service.time} ${service.modelName || "Service"}`}
    >
      <span className="font-medium">{service.time}</span>{" "}
      <span className={service.mine ? "" : "text-muted-foreground"}>
        {service.modelName || "Service"}
      </span>
      {!compact && service.mine && service.myRoles.length > 0 && (
        <span className="ml-1 opacity-80">· {service.myRoles.join(", ")}</span>
      )}
    </button>
  );
}

function ExternalChip({ event }: { event: ExternalEvent }) {
  return (
    <div
      className="truncate border border-dashed border-border px-2 py-1 text-[11px] leading-tight text-muted-foreground"
      title={`${event.calendarName}: ${event.title}`}
    >
      {!event.allDay && event.time ? `${event.time} ` : ""}
      {event.title}
    </div>
  );
}

export function ServiceCalendar({
  userId,
  onSelectService,
  detailFooter,
  scrollTargetRef,
}: {
  userId: string | null;
  onSelectService?: (id: string | null) => void;
  detailFooter?: (service: ServiceEvent) => React.ReactNode;
  /** Section to scroll to when a service is picked; defaults to the detail panel. */
  scrollTargetRef?: React.RefObject<HTMLElement | null>;
}) {
  const [view, setView] = useState<CalendarView>("month");
  const [cursor, setCursor] = useState<Date>(new Date());
  const [onlyMine, setOnlyMine] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [showExternal, setShowExternal] = useState(true);

  const services = useServiceEvents(userId);
  const external = useExternalEvents();

  const visibleServices = useMemo(
    () => (services.data ?? []).filter((s) => !onlyMine || s.mine),
    [services.data, onlyMine],
  );

  const servicesByDay = useMemo(() => {
    const map = new Map<string, ServiceEvent[]>();
    for (const s of visibleServices) {
      const list = map.get(s.date) ?? [];
      list.push(s);
      map.set(s.date, list);
    }
    for (const list of map.values()) list.sort((a, b) => a.time.localeCompare(b.time));
    return map;
  }, [visibleServices]);

  const externalByDay = useMemo(() => {
    const map = new Map<string, ExternalEvent[]>();
    if (!showExternal || onlyMine) return map;
    for (const e of external.data?.events ?? []) {
      const list = map.get(e.date) ?? [];
      list.push(e);
      map.set(e.date, list);
    }
    for (const list of map.values()) list.sort((a, b) => a.time.localeCompare(b.time));
    return map;
  }, [external.data, showExternal, onlyMine]);

  const selected = visibleServices.find((s) => s.id === selectedId) ?? null;
  const detailRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!selectedId) return;
    const target = scrollTargetRef?.current ?? detailRef.current;
    if (!target) return;
    const id = window.setTimeout(
      () => target.scrollIntoView({ behavior: "smooth", block: "start" }),
      60,
    );
    return () => window.clearTimeout(id);
  }, [selectedId, scrollTargetRef]);

  function select(id: string | null) {
    setSelectedId(id);
    onSelectService?.(id);
  }

  const gridDays = view === "month" ? monthGridDays(cursor) : weekDays(cursor);

  const upcoming = useMemo(() => {
    const from = isoDate(cursor);
    return visibleServices.filter((s) => s.date >= from).slice(0, 60);
  }, [visibleServices, cursor]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          <button
            onClick={() => setCursor(new Date())}
            className="label-micro border border-border px-4 py-2 hover:bg-accent"
          >
            Today
          </button>
          <button
            aria-label="Previous"
            onClick={() => setCursor((c) => shiftCursor(view, c, -1))}
            className="label-micro border border-border px-3 py-2 hover:bg-accent"
          >
            ‹
          </button>
          <button
            aria-label="Next"
            onClick={() => setCursor((c) => shiftCursor(view, c, 1))}
            className="label-micro border border-border px-3 py-2 hover:bg-accent"
          >
            ›
          </button>
          <h2 className="ml-2 text-xl font-medium tracking-tight">{periodTitle(view, cursor)}</h2>
        </div>

        <div className="inline-flex border border-border">
          {VIEWS.map((v, i) => (
            <button
              key={v.id}
              onClick={() => setView(v.id)}
              className={`label-micro px-4 py-2 ${i < VIEWS.length - 1 ? "border-r border-border" : ""} ${
                view === v.id ? "bg-foreground text-background" : "hover:bg-accent"
              }`}
            >
              {v.label}
            </button>
          ))}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-4">
        <label className="label-micro flex items-center gap-2">
          <input
            type="checkbox"
            checked={onlyMine}
            onChange={(e) => setOnlyMine(e.target.checked)}
          />
          Only my services
        </label>
        <label className="label-micro flex items-center gap-2">
          <input
            type="checkbox"
            checked={showExternal}
            onChange={(e) => setShowExternal(e.target.checked)}
          />
          External calendars
        </label>
        <span className="label-micro flex items-center gap-2 text-muted-foreground">
          <span className="inline-block h-3 w-6 bg-assigned-service" /> assigned to you
        </span>
        <span className="label-micro flex items-center gap-2 text-muted-foreground">
          <span className="inline-block h-3 w-6 border border-border" /> other services
        </span>
        <span className="label-micro flex items-center gap-2 text-muted-foreground">
          <span className="inline-block h-3 w-6 border border-dashed border-border" /> external
        </span>
      </div>

      {services.isLoading && <p className="text-sm text-muted-foreground">Loading calendar…</p>}
      {external.data?.errors.length ? (
        <p className="text-xs text-muted-foreground" role="alert">
          {external.data.errors.join(" · ")}
        </p>
      ) : null}

      {view !== "schedule" && (
        <div className="border border-border">
          <div className="grid grid-cols-7 border-b border-border">
            {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => (
              <div key={d} className="label-micro border-r border-border px-2 py-2 last:border-r-0">
                {d}
              </div>
            ))}
          </div>
          <div className="grid grid-cols-7">
            {gridDays.map((day) => {
              const key = isoDate(day);
              const dim = view === "month" && !isSameMonth(day, cursor);
              return (
                <div
                  key={key}
                  className={`min-h-28 space-y-1 border-b border-r border-border p-2 last:border-r-0 ${
                    dim ? "opacity-40" : ""
                  } ${view === "week" ? "min-h-64" : ""}`}
                >
                  <div className="flex items-center justify-between">
                    <span
                      className={`label-micro ${
                        isToday(day) ? "bg-foreground px-1.5 py-0.5 text-background" : ""
                      }`}
                    >
                      {format(day, view === "week" ? "d MMM" : "d")}
                    </span>
                  </div>
                  {(servicesByDay.get(key) ?? []).map((s) => (
                    <ServiceChip
                      key={s.id}
                      service={s}
                      active={s.id === selectedId}
                      compact={view === "month"}
                      onClick={() => select(s.id === selectedId ? null : s.id)}
                    />
                  ))}
                  {(externalByDay.get(key) ?? []).map((e) => (
                    <ExternalChip key={e.id} event={e} />
                  ))}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {view === "schedule" && (
        <div className="border border-border">
          {upcoming.length === 0 && (
            <p className="px-6 py-6 text-sm text-muted-foreground">No upcoming services.</p>
          )}
          <ul>
            {upcoming.map((s) => (
              <li key={s.id} className="border-b border-border last:border-b-0">
                <button
                  onClick={() => select(s.id === selectedId ? null : s.id)}
                  className={`grid w-full grid-cols-1 gap-1 px-6 py-4 text-left md:grid-cols-[220px_1fr] ${
                    s.mine ? "bg-assigned-service text-foreground" : "hover:bg-accent"
                  }`}
                >
                  <span className="label-micro">
                    {prettyDate(s.date)} · {s.time}
                  </span>
                  <span className="text-sm">
                    {s.modelName || "Service"}
                    {s.mine && s.myRoles.length > 0 ? ` · you: ${s.myRoles.join(", ")}` : ""}
                  </span>
                </button>
              </li>
            ))}
            {showExternal &&
              !onlyMine &&
              (external.data?.events ?? [])
                .filter((e) => e.date >= isoDate(cursor))
                .sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time))
                .slice(0, 40)
                .map((e) => (
                  <li
                    key={e.id}
                    className="grid grid-cols-1 gap-1 border-b border-dashed border-border px-6 py-3 text-muted-foreground last:border-b-0 md:grid-cols-[220px_1fr]"
                  >
                    <span className="label-micro">
                      {format(parseISO(e.date), "EEE d MMM yyyy")}
                      {e.allDay ? " · all day" : ` · ${e.time}`}
                    </span>
                    <span className="text-sm">
                      {e.title} · {e.calendarName}
                    </span>
                  </li>
                ))}
          </ul>
        </div>
      )}

      {selected && (
        <div ref={detailRef} className="scroll-mt-6">
          <EventDetail
            service={selected}
            onClose={() => select(null)}
            footer={detailFooter?.(selected)}
          />
        </div>
      )}
    </div>
  );
}
