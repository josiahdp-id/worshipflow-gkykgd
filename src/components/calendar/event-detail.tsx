import { Link } from "@tanstack/react-router";
import type { ServiceEvent } from "@/lib/calendar";
import { prettyDate } from "@/lib/calendar";

export function EventDetail({
  service,
  onClose,
  footer,
}: {
  service: ServiceEvent;
  onClose: () => void;
  footer?: React.ReactNode;
}) {
  const byRole = service.assignments.reduce<Record<string, string[]>>((acc, a) => {
    (acc[a.roleName] ??= []).push(a.memberName);
    return acc;
  }, {});

  return (
    <section className="border border-border">
      <div className="flex items-start justify-between gap-4 border-b border-border px-6 py-4">
        <div>
          <span className="label-micro text-muted-foreground">Service</span>
          <p className="mt-1 text-lg">
            {prettyDate(service.date)} · {service.time}
          </p>
          {service.modelName && (
            <p className="label-micro mt-1 text-muted-foreground">{service.modelName}</p>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link
            to="/liturgy/$scheduleId"
            params={{ scheduleId: service.id }}
            className="label-micro bg-foreground px-4 py-2 text-background hover:opacity-80"
          >
            Open liturgy
          </Link>
          <button onClick={onClose} className="label-micro border border-border px-3 py-2 hover:bg-accent">
            Close
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 px-6 py-5 md:grid-cols-2">
        <div className="space-y-4">
          <div>
            <span className="label-micro text-muted-foreground">Sermon topic</span>
            <p className="mt-1 text-sm">{service.sermonTopic || "—"}</p>
          </div>
          <div>
            <span className="label-micro text-muted-foreground">Bible verses</span>
            <p className="mt-1 text-sm">{service.bibleVerses || "—"}</p>
          </div>
          {service.mine && (
            <div>
              <span className="label-micro text-muted-foreground">You are serving as</span>
              <p className="mt-1 text-sm">{service.myRoles.join(", ")}</p>
            </div>
          )}
        </div>

        <div>
          <span className="label-micro text-muted-foreground">Assignments</span>
          {Object.keys(byRole).length === 0 ? (
            <p className="mt-1 text-sm text-muted-foreground">Nobody assigned yet.</p>
          ) : (
            <ul className="mt-2 border-t border-border">
              {Object.entries(byRole).map(([role, names]) => (
                <li key={role} className="border-b border-border py-2">
                  <span className="label-micro text-muted-foreground">{role}</span>
                  <p className="text-sm">{names.join(", ")}</p>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {footer && <div className="border-t border-border px-6 py-4">{footer}</div>}
    </section>
  );
}
