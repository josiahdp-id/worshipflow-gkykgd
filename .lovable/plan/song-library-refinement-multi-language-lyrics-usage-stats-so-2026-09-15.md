# Song Library Refinement: Multi-Language Lyrics, Usage Stats, Sorting

## 1. Multi-language lyrics (Indonesian, Mandarin, English)

**Storage** — new `song_lyrics` table: one row per song per language (song, language, lyrics text). A song can have 1–3 language variants. Existing song lyrics are migrated into it automatically as **Indonesian** (the church's primary language), so nothing is lost.

**Song Library UI** (inline expand, as chosen):
- Clicking a song expands it in place: shows author, key, and a tab/section per language that has lyrics.
- Editors (Admin, Committee, WL) see one lyrics editor per language, plus "Add Indonesian / Mandarin / English" buttons for missing languages and a remove-language option.
- The add-song form gains a language picker for the initial lyrics.
- Language badges (ID / ZH / EN) appear on each song row in the list.

**Bulk CSV import** replaces the Google Sheet import and matches the new structure: `title, author, key, lyrics_indonesian, lyrics_mandarin, lyrics_english`. A downloadable template is provided, rows are matched on title so re-imports update rather than duplicate, blank language columns are left untouched, and a per-row error report is shown after the upload.

## 2. Liturgy page: language toggle + ordering per song

- Each song item in the liturgy gets a language picker: checkboxes for the languages that song actually has (up to 3), plus up/down ordering of the selected languages.
- Available to Admin, Committee, and Worship Leader (same permissions as other liturgy edits).
- The rendered lyrics show one block per selected language, in the chosen order, each with a small language label (e.g. "Indonesian"). Singers/Musicians see the result read-only.
- Stored as an ordered language list on the liturgy item, so two services can use the same song in different languages.
- Print/PDF output matches exactly what is on screen.

## 3. Usage stats in the library

Each song row (expanded view) shows:
- Times used (count of liturgy items linked to the song)
- Last used date (from the linked service schedule's date)

A "Sort by: Title / Author / Most used / Recently used" control is added to the list header.

## 4. Sorting & filtering

- Sort options: Title (A–Z), Author, Key, Most used, Recently used.
- Filter: by language (has Indonesian / Mandarin / English lyrics), plus the existing title/author search kept.

## Technical notes

- **Migration**: `CREATE TABLE public.song_lyrics (id, song_id → songs.id, language text CHECK in ('indonesian','mandarin','english'), lyrics text, UNIQUE(song_id, language), timestamps)` with GRANTs, RLS mirroring `songs` (read: authenticated; write: admin/committee/worship_leader), `updated_at` trigger. Backfill `INSERT ... SELECT id, 'indonesian', lyrics FROM songs WHERE lyrics <> ''`. Add `song_languages text[]` column to `liturgy_items` (nullable; null = legacy single-lyrics behaviour).
- Drop the legacy `songs.lyrics` column after the backfill (destructive step, needs confirmation); Sheet import writes to `song_lyrics` for Indonesian.
- `src/lib/liturgy.ts` fetches `song_lyrics` for linked songs and exposes per-song available languages.
- `song-library.tsx`: expanded row renders language sections; mutations insert/update/delete `song_lyrics` rows; usage stats computed from `liturgy_items` + `service_schedules` (count + max service_date), one aggregate query.
- `liturgy-view.tsx`: song item edit bar gains language checkboxes + reorder arrows; render maps over the ordered languages.
- Types regenerated after migration before code changes.
