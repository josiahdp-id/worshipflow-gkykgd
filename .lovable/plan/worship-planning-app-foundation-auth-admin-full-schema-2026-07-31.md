# Worship Planning App — Foundation (Auth + Admin + Full Schema)

A minimalist black-and-white worship planning tool. This first build delivers login, role routing, the Admin dashboard for Service Models, and the complete database for every later feature.

## Design

Strict monochrome: white background, black text, thin 1px borders, no gradients, no accent colors. Generous whitespace, a clean grotesk typeface, uppercase micro-labels, and simple bordered tables/cards. Dark mode inverts to black/white only.

## Roles

- **Admin** — first account to sign up becomes Admin automatically. Manages Service Models and grants the Committee role.
- **Committee** — granted only by an Admin.
- **Worship Leader / Singer / Musician** — chosen by the user at signup (self-service).

After login, each user lands on their own home: Admin → admin dashboard; others → a role placeholder page that later becomes their liturgy view.

## What gets built now

1. **Auth**: email + password signup/login at `/auth`, instant confirmation so testing is immediate. Signup asks for a display name and a role (WL / Singer / Musician).
2. **Role routing**: protected area; users are sent to the right home page by role, and pages they lack access to are blocked.
3. **Admin dashboard**:
   - Create / rename / delete Service Models (e.g. Sunday Service, Wednesday Prayer).
   - For each model, define an ordered list of default Liturgy Components (name, type such as song / reading / prayer / note, order, reorder and delete).
   - Members list: view all users, grant or revoke the Committee role.
4. **Database**: full schema created now, including tables that later screens will use.

## Database

- `profiles` — id (links to the account), display name, created date.
- `user_roles` — separate role table (admin / committee / worship_leader / singer / musician), one row per role per user. Roles are never stored on the profile.
- `service_models` — name, description, active flag.
- `service_model_components` — default components per model: label, kind, position.
- `events` — a specific service date and time linked to a service model (e.g. three Sunday services on one date).
- `songs` — title, author, default key, lyrics.
- `liturgy_items` — items belonging to an event: position, kind, label, optional song link, rich-text content, formatting settings (size / style / alignment), and a flag for Worship Leader notes.
- `musician_notes` — per musician per song (and optionally per event): key, style, tempo, tone, personal notes.

Access rules: everyone signed in can read service models, events, songs, and liturgy items. Only Admins write service models and components. Committee and Worship Leaders write liturgy items. Musicians read and write only their own musician notes. Only Admins manage roles.

## Later phases (not in this build)

Committee song assignment plus 1-click sync across same-date services, Worship Leader rich text editing, Singer note toggle and text sizing, Musician songs-only view, and PDF export.

## Technical notes

- Lovable Cloud backend; roles checked through a security-definer `has_role` function to avoid recursive policies. The "first user becomes Admin" rule is enforced in a database trigger, not client code.
- Protected routes live under an authenticated layout; role-specific gates are added per section.
- Rich text editing (TipTap) and PDF export (html2pdf.js) are deferred to their phases, but the schema already stores formatting so nothing needs migrating later.
