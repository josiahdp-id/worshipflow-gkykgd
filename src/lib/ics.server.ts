export type IcsEvent = {
  uid: string;
  title: string;
  /** YYYY-MM-DD in local time */
  date: string;
  /** HH:MM, empty for all-day events */
  time: string;
  allDay: boolean;
  location: string;
};

function pad(n: number) {
  return `${n}`.padStart(2, "0");
}

function localParts(d: Date) {
  return {
    date: `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`,
    time: `${pad(d.getHours())}:${pad(d.getMinutes())}`,
  };
}

/** Unfold RFC5545 folded lines (continuations start with a space or tab). */
function unfold(raw: string): string[] {
  const lines = raw.replace(/\r\n/g, "\n").replace(/\r/g, "\n").split("\n");
  const out: string[] = [];
  for (const line of lines) {
    if ((line.startsWith(" ") || line.startsWith("\t")) && out.length > 0) {
      out[out.length - 1] += line.slice(1);
    } else {
      out.push(line);
    }
  }
  return out;
}

function unescapeText(v: string) {
  return v
    .replace(/\\n/gi, " ")
    .replace(/\\,/g, ",")
    .replace(/\\;/g, ";")
    .replace(/\\\\/g, "\\")
    .trim();
}

function parseDate(value: string, params: string): { date: string; time: string; allDay: boolean } | null {
  const isDateOnly = /VALUE=DATE(?!-TIME)/i.test(params) || /^\d{8}$/.test(value);
  if (isDateOnly) {
    const m = /^(\d{4})(\d{2})(\d{2})$/.exec(value);
    if (!m) return null;
    return { date: `${m[1]}-${m[2]}-${m[3]}`, time: "", allDay: true };
  }
  const m = /^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})(Z)?$/.exec(value);
  if (!m) return null;
  const [, y, mo, d, h, mi, s, z] = m;
  if (z) {
    const dt = new Date(
      Date.UTC(Number(y), Number(mo) - 1, Number(d), Number(h), Number(mi), Number(s)),
    );
    const p = localParts(dt);
    return { date: p.date, time: p.time, allDay: false };
  }
  return { date: `${y}-${mo}-${d}`, time: `${h}:${mi}`, allDay: false };
}

/** Minimal VEVENT parser: DTSTART, SUMMARY, LOCATION, UID. Recurrence is ignored. */
export function parseIcs(raw: string): IcsEvent[] {
  const events: IcsEvent[] = [];
  let current: Partial<IcsEvent> | null = null;

  for (const line of unfold(raw)) {
    const trimmed = line.trim();
    if (trimmed === "BEGIN:VEVENT") {
      current = {};
      continue;
    }
    if (trimmed === "END:VEVENT") {
      if (current?.date) {
        events.push({
          uid: current.uid ?? `${current.date}-${current.title ?? ""}`,
          title: current.title || "(untitled)",
          date: current.date,
          time: current.time ?? "",
          allDay: current.allDay ?? false,
          location: current.location ?? "",
        });
      }
      current = null;
      continue;
    }
    if (!current) continue;

    const colon = trimmed.indexOf(":");
    if (colon < 0) continue;
    const left = trimmed.slice(0, colon);
    const value = trimmed.slice(colon + 1);
    const semi = left.indexOf(";");
    const name = (semi < 0 ? left : left.slice(0, semi)).toUpperCase();
    const params = semi < 0 ? "" : left.slice(semi + 1);

    if (name === "UID") current.uid = value.trim();
    else if (name === "SUMMARY") current.title = unescapeText(value);
    else if (name === "LOCATION") current.location = unescapeText(value);
    else if (name === "DTSTART") {
      const parsed = parseDate(value.trim(), params);
      if (parsed) {
        current.date = parsed.date;
        current.time = parsed.time;
        current.allDay = parsed.allDay;
      }
    }
  }

  return events;
}

export async function fetchIcs(url: string): Promise<IcsEvent[]> {
  const normalized = url.trim().replace(/^webcal:\/\//i, "https://");
  const res = await fetch(normalized, { headers: { Accept: "text/calendar, text/plain, */*" } });
  if (!res.ok) {
    const body = await res.text();
    console.error(`ICS fetch failed [${res.status}]: ${body.slice(0, 200)}`);
    throw new Error(`Calendar feed request failed [${res.status}]`);
  }
  return parseIcs(await res.text());
}
