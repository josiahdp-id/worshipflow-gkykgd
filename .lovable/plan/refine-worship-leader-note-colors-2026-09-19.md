# Refine Worship Leader note colors

## What will change

- Give every Worship Leader note a clear-blue visual treatment, including its label, border, and note content.
- Add a compact **WL note style** selector beside the existing note visibility control with two choices:
  - **Tinted background** — pale blue background, blue border, dark readable text.
  - **Text + border** — white background, blue note text, and blue left border.
- Use **Tinted background** as the default style.
- Save each reader’s chosen style with their existing liturgy reading preferences, so it persists on that browser.
- Apply the selected treatment consistently on screen and in print/PDF.
- Keep ordinary headings, songs, lyrics, and non-WL content unchanged.

## Technical details

- Add semantic WL-note color tokens for light and dark themes using the selected clear-blue palette.
- Extend the liturgy reading preferences with the two note-style modes and expose the selector in the reading controls.
- Apply the chosen mode only when a liturgy item has `is_wl_note`, preserving the existing note visibility and text-size behavior.
- Verify both modes on the current liturgy at mobile and desktop widths, including print styling.
