# Redefine WL notes: Text items only

## What to build

1. **WL notes = Text items only.** The WL-note checkbox and the WL-note style (tinted background / text + border) apply only to Text items. Headings and Songs can never be WL notes.

2. **Remove the checkbox from other item types.** In Edit mode, the "WL note" checkbox disappears from Heading and Song items; it stays on Text items so a leader can still promote a plain text block to a note or demote a note back to plain text.

3. **"Add note here" stays automatic.** Notes inserted between items already arrive as Text items marked WL note; that matches your definition and stays as-is.

4. **Cleanup of existing data.** Any Heading or Song items previously ticked as WL notes stop showing the note style and stop being hidden by the notes toggle (a small database cleanup resets their flag).

## Technical details

- `src/components/liturgy/liturgy-view.tsx`:
  - `ItemControls`: render the WL-note checkbox only when `item.kind` is the text/note kind.
  - Item wrapper: apply `wl-note` classes and the accent label only when the item is a Text item AND `is_wl_note` is set.
  - Visibility filter (`showNotes`) and print unchanged in behavior for Text items; non-text items always show.
- Migration: `UPDATE liturgy_items SET is_wl_note = false WHERE kind <> 'note' AND is_wl_note = true;` (kind value confirmed against the actual column values before running).
- Verify on a liturgy page with a known WL note (`/liturgy/9d8c1bfc-...`): textbox shows blue tint, headings/songs never do, notes toggle only hides text notes.
