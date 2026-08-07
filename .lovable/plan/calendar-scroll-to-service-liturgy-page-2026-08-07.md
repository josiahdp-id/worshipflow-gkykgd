# Calendar scroll-to-service + Liturgy page

## 1. Calendar: scroll and open

- Clicking or tapping a service in month, week, or schedule view scrolls the page smoothly to the service detail section below the calendar, so the detail is never off-screen on phones or laptops.
- The detail panel gets an **Open liturgy** button that takes the user to the liturgy page for that service.
- On the Committee workspace the same click still opens the existing liturgy/song editing panel; the scroll targets that section there.

## 2. Liturgy page (`/liturgy/<service>`)

A single readable page showing the full order of service for one date/time: service model, sermon topic, bible verses, assigned people, then each liturgy item in order with its label, text, and song lyrics.

**Reading controls** (sticky toolbar, hidden when printing):

- Global text size slider (small to very large) applied to the whole page.
- Line spacing: compact / normal / relaxed.
- Show or hide Worship Leader notes (items flagged as notes) — on by default for Worship Leaders, off by default for Singers.
- Page size for output: A4 or Letter, portrait or landscape, plus margin narrow/normal/wide.
- Preferences persist per user in the browser so each person keeps their own readability settings.

**Per-item formatting** (Worship Leader, Committee, Admin only):

- Each item can be set to its own text size, style (normal / bold / italic), and alignment (left / center / right). These are saved to the service so everyone sees the same formatting.
- Worship Leaders can add custom note blocks between items and reorder or delete their own notes.
- Everyone else sees the formatting read-only.

**Download / print:**

- **Print / Save as PDF** button opens the browser print dialog with a print stylesheet that reproduces exactly what's on screen at the chosen page size, minus the toolbar and app chrome. Sensible page breaks so a song's lyrics don't split awkwardly.
- The chosen "show WL notes" state is respected in the output, so a singer can export with or without notes.

**Access:** any signed-in member can open the liturgy for a non-archived service; only WL/Committee/Admin see editing controls.

## Technical notes

- New route `src/routes/_authenticated/liturgy.$scheduleId.tsx` with `createFileRoute("/_authenticated/liturgy/$scheduleId")` and its own `head()` metadata.
- New components: `src/components/liturgy/liturgy-view.tsx` (render + per-item formatting), `src/components/liturgy/reading-controls.tsx` (toolbar), `src/lib/liturgy.ts` (query hooks for schedule + `liturgy_items` + assignments).
- Reuses existing `liturgy_items` columns `font_size`, `font_style`, `text_align`, `is_wl_note` — no migration needed.
- Scroll uses a `ref` on the detail section in `service-calendar.tsx` plus `scrollIntoView({ behavior: "smooth", block: "start" })` in a `useEffect` on selection change; `ServiceCalendar` gains an optional `detailRef`/scroll behaviour so the Committee workspace can point it at its own editing panel.
- Print via `@page { size: <A4|Letter> <orientation>; margin: … }` injected from state plus a `print:` Tailwind variant class set — no PDF library, which keeps output identical to the on-screen layout.
- Reading preferences stored in `localStorage`, read in `useEffect` to avoid hydration mismatch.
