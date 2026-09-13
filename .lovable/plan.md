# Worship Leader liturgy editing — iteration

Upgrades the editing experience on the liturgy page (`/liturgy/<service>`) for **Worship Leader, Committee, and Admin**. Singers and Musicians keep the read-only view with their reading controls. No database changes needed — all required columns (`position`, `content`, `song_id`, formatting fields) already exist.

## 1. Reorder items and insert notes anywhere

- Each liturgy item gets up/down move buttons (visible only in edit mode). Moving swaps `position` with the neighbour and saves.
- An "Add note here" affordance appears **between every pair of items** (and before the first item), not just at the bottom of the page. Clicking it opens a small inline composer at that spot; the new note is inserted at that position and everything below shifts down.
- Reordering/insertion rewrites positions sequentially (1, 2, 3, …) so the order stays clean.

## 2. Edit note and item text inline

- In edit mode, every item's **label** and **content** become editable in place (click the text, type, it saves on blur or via Save) — no more delete-and-recreate for notes.
- WL note items get the same inline editing plus the existing delete button.
- Saved values are reflected immediately for everyone viewing the same service.

## 3. Edit song details in place

- Song items show the linked song's **title, author, and key** as editable fields in edit mode, updating the song in the shared song library (with a small note that the change applies to the library song everywhere).
- A dropdown on song items lets editors **swap which song is linked** to that liturgy slot, or clear it.
- Per-item display formatting (size, style, alignment — the existing controls) stays unchanged.

## Behaviour details

- All editing controls stay hidden behind the existing "Edit" toggle and are hidden when printing.
- Every change saves immediately and refreshes the liturgy for all viewers (same data the print/PDF output uses).
- Errors (e.g. permission denied) surface as a small inline message instead of failing silently.

## Technical notes

- All work is in `src/components/liturgy/liturgy-view.tsx` (reorder buttons, insert-note composers, inline edit fields, song swap/key editing) with small supporting types in `src/lib/liturgy.ts`.
- Reorder implemented as a single mutation that updates affected rows' `position`; insert-note computes the new position then bumps later items.
- Song edits write to the existing `songs` table (permitted for admin/committee/worship_leader by current policies); linking swaps `liturgy_items.song_id`.
- Existing RLS policies already gate writes to admin/committee/worship_leader — no migration required.
