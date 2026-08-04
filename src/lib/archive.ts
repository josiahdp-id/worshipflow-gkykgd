export function todayISO() {
  const d = new Date();
  const m = `${d.getMonth() + 1}`.padStart(2, "0");
  const day = `${d.getDate()}`.padStart(2, "0");
  return `${d.getFullYear()}-${m}-${day}`;
}

/** A service is archived once its date has passed, or when explicitly archived. */
export function isArchived(s: { service_date: string; archived_at?: string | null }) {
  return !!s.archived_at || s.service_date < todayISO();
}

export function isActiveSchedule(s: { service_date: string; archived_at?: string | null }) {
  return !isArchived(s);
}
