# Calendar dashboards + external calendar feeds

Replace the current dashboard content with a Google-Calendar-style view of service schedules, shared by every role, plus admin-managed read-only external calendar feeds.

## Calendar experience

One shared calendar component used on the member dashboard and the Committee workspace:

- **Month view** — grid of the month, each day listing its services (compact chips).
- **Week view** — 7 day columns, events placed by service time.
- **Schedule view** — a simple chronological list of upcoming services.
- **Navigation** — Prev / Next / Today buttons, current period title, and a view switcher, matching Google Calendar's layout in strict black-and-white.
- Clicking a service opens a detail panel: date/time, service model, sermon topic, bible verses, and the assigned people by role.
- Current view and focused date live in the URL search params, so a view can be shared or reloaded without losing place.

## Highlighting

- Services where the signed-in user has an assignment are visually emphasized (solid inverted black block with the user's role name); all other services are outlined only. This keeps the monochrome aesthetic while making "my services" obvious at a glance.
- A legend and a "Only my services" filter toggle sit above the calendar.

## External calendars (view only)

- Admins add named calendar feeds by pasting a public iCal/ICS link (Google, Outlook, Apple all publish these).
- Feeds are fetched and parsed server-side, then rendered on the same calendar as dashed-outline events, clearly separated from church services and never editable.
- All roles see the feeds; only admins can add, rename, enable/disable, or delete them.
- New "Calendars" tab in the Admin dashboard for this management UI.

## Where it appears

- `/dashboard` — the calendar becomes the dashboard body for every role; role and display name move to a compact header strip.
- `/committee` — the schedule picker list is replaced by the calendar; selecting a service opens the existing liturgy/song editing panel below it.
- Archived services stay hidden, matching current behaviour.

## Technical notes

- New table `external_calendars` (name, ics_url, is_active) with read access for all authenticated users and write access for admins only.
- ICS is fetched through a `createServerFn` (browser fetch would be blocked by CORS) with a small hand-written ICS parser covering VEVENT DTSTART/DTEND/SUMMARY, including all-day events; results cached by TanStack Query.
- Calendar grid built with `date-fns` (already installed) — no heavy calendar dependency, keeping full control of the monochrome styling.
- New files: `src/components/calendar/service-calendar.tsx` (grid + views), `src/components/calendar/event-detail.tsx`, `src/lib/calendar.ts` (date math + event shaping), `src/lib/external-calendars.functions.ts` (ICS fetch/parse), `src/components/admin/external-calendars-panel.tsx`.
- Assignment data comes from `schedule_assignments` joined with `service_roles`, fetched once per visible range.
