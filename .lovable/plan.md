# Members, Simplified Login, Archives & Song Library

## 1. Member eligibility tags

Each member gets two sets of tags:
- **Service Roles** they can be assigned to (Worship Leader, Singer, Musician, Pastor…)
- **Service Models** they can serve in (Sunday Service, Wednesday Prayer…)

Everywhere an admin picks a person (Schedule Builder assignments, Bulk assign), the dropdown shows eligible members first under an "Eligible" group, with all other members under "Others" so an admin can still override.

## 2. Two sign-in paths

The `/auth` page starts with a single choice:

```text
   Who are you?
   [ Team member ]        [ Admin / Committee ]
```

**Team member** (WL, Singer, Musician — no email needed)
- Pick your name from a searchable dropdown of active members created by the admin.
- First time: set your own password (confirm twice), then you're in.
- After that: name + password.
- If the selected name has Admin or Committee access, the page switches to the email sign-in form and tells them to use their email.

**Admin / Committee** — email + password, exactly as today.

Behind the scenes each name-only member still gets an internal login identity so the security rules keep working; they never see or type an email. Password reset for these members is done by the admin (reset makes the member set a new password at next sign-in).

## 3. Member management (Admin → Members)

- Add member: name, role, eligible service roles, eligible service models, optional email (required only for Admin/Committee).
- Edit member: rename, change role, change tags.
- Deactivate / reactivate: deactivated members disappear from the sign-in dropdown and from assignment dropdowns; their history stays intact.
- Reset password for a name-only member.
- **CSV bulk upload** with a downloadable template:
  `display_name, role, email, service_roles, service_models`
  where the tag columns are semicolon-separated names (e.g. `Singer;Musician`). Unknown role/model names are reported per-row instead of failing the whole file.

## 4. Bulk assign via CSV (Admin → Schedules)

Keeps the existing click-based bulk assign and adds an upload tab:
- Template columns: `service_date, service_time, service_role, member_name`
- Rows are matched to existing schedules by date + time; unmatched rows, unknown roles and unknown members are listed as errors and skipped.
- An empty `member_name` clears that role for that schedule.
- Preview of what will change, then Apply.

## 5. Archives

- A service is **archived automatically the day after** its date (computed, no manual step needed) and disappears from the active Schedules list, Committee workspace and assignment pickers.
- New **Archive** tab in Admin: lists past services with date, time, model, sermon topic.
- Admin can tick multiple archived services and **bulk delete** them (deletes their liturgy items and assignments too), with a confirmation step.
- Admin can also un-archive a service if it was archived early.

## 6. Song Library as its own section

- Moves out of the Committee workspace into a top-level **Songs** page (visible to Admin, Committee, WL, Musician; read-only for the rest).
- Add / edit / delete songs, search by title or author.
- Committee still assigns songs to liturgy items from the schedule view — it just picks from the shared library.

### Google Sheet as song source
- Admin connects a Google Sheet and points at a tab + column mapping (Title, Author, Key, Lyrics).
- **Read-only import**: an "Import from Sheet" button pulls rows in and updates the app's song list (matching on title so re-imports update rather than duplicate). Songs edited in the app are never written back to the sheet.
- Shows last import time and a per-row error report.

## Technical notes

- Migration adds: `member_service_roles` and `member_service_models` join tables, `profiles.is_active`, `profiles.must_set_password`, `profiles.login_name` (unique, normalized); `service_schedules.archived_at`; a `song_source_config` table for the Sheet link. All with GRANTs + RLS (read for authenticated, writes admin-only via `private.has_role`).
- Name-only members are created through an admin-only server function using a deterministic internal email derived from the login name; auto-confirm stays enabled so those accounts work without mail delivery. First-password flow uses `must_set_password`.
- Server functions (`createServerFn`, admin-verified) handle: member create/deactivate/reset, member CSV import, assignment CSV import, archive bulk delete.
- Google Sheets access goes through the Lovable Google Sheets connector from a server function; the sheet ID and range are stored in `song_source_config`.
- Archive is derived from `service_date < today` OR an explicit `archived_at`, so nothing needs a scheduled job.
- CSV parsing reuses the already-installed `papaparse`.
