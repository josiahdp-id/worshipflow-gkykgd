# Fix the Text size slider on the liturgy page

## What's wrong

Each liturgy item renders with its own fixed pixel size (the per-item "Size" set in edit mode). A fixed size ignores the slider, so dragging it only changes the service info at the top — headings, texts and song lyrics stay the same.

## The fix

Make every item's size relative to the slider instead of fixed:

- Item size becomes a multiplier of the slider value (an item set to 16 reads as 1x, 24 as 1.5x, and so on). So the slider scales headings, item text, song titles and lyrics together, while a Worship Leader's per-item emphasis is preserved as a proportion.
- The small grey labels (item number, "WL note", language names) also scale with the slider instead of staying a fixed tiny size.
- Print output follows the same sizes, so what is on screen is what comes out on paper/PDF.
- No change to the slider's range (12–40px), the spacing buttons, the notes toggle, or how sizes are stored.

## Technical notes

- `src/components/liturgy/liturgy-view.tsx`: replace the item wrapper's `fontSize: ${i.font_size}px` with an `em`-based value (`i.font_size / DEFAULT_PREFS.baseSize`) so it inherits from the `article`'s `fontSize: ${prefs.baseSize}px`.
- Swap the fixed-size `label-micro` uses inside the printed article body for a relative-size class/inline `em` size, keeping the uppercase/tracking look; controls outside the article keep `label-micro`.
- Verify in a browser at `/liturgy/<scheduleId>`: drag slider to 12 and 40, confirm headings, texts, songs and lyrics all change.
