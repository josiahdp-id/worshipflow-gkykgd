export type Prefs = {
  baseSize: number;
  spacing: "compact" | "normal" | "relaxed";
  showNotes: boolean;
  noteStyle: "tinted" | "text-border";
  pageSize: "A4" | "Letter";
  orientation: "portrait" | "landscape";
  margin: "narrow" | "normal" | "wide";
};

export const DEFAULT_PREFS: Prefs = {
  baseSize: 16,
  spacing: "normal",
  showNotes: true,
  noteStyle: "tinted",
  pageSize: "A4",
  orientation: "portrait",
  margin: "normal",
};

export const SPACING: Record<Prefs["spacing"], number> = {
  compact: 1.25,
  normal: 1.55,
  relaxed: 1.9,
};

export const MARGIN: Record<Prefs["margin"], string> = {
  narrow: "10mm",
  normal: "18mm",
  wide: "28mm",
};

const btn = "label-micro border border-border px-3 py-2 hover:bg-accent";
const active = "label-micro border border-border bg-foreground px-3 py-2 text-background";

export function ReadingControls({
  prefs,
  onChange,
  onPrint,
  canEdit,
  editing,
  onToggleEdit,
}: {
  prefs: Prefs;
  onChange: (p: Prefs) => void;
  onPrint: () => void;
  canEdit: boolean;
  editing: boolean;
  onToggleEdit: () => void;
}) {
  const set = <K extends keyof Prefs>(k: K, v: Prefs[K]) => onChange({ ...prefs, [k]: v });

  return (
    <div className="sticky top-0 z-20 -mx-6 mb-8 border-b border-border bg-background/95 px-6 py-4 backdrop-blur print:hidden">
      <div className="flex flex-wrap items-center gap-4">
        <label className="flex items-center gap-2">
          <span className="label-micro text-muted-foreground">Text size</span>
          <input
            type="range"
            min={12}
            max={40}
            step={1}
            value={prefs.baseSize}
            onChange={(e) => set("baseSize", Number(e.target.value))}
          />
          <span className="label-micro w-10">{prefs.baseSize}px</span>
        </label>

        <div className="inline-flex border border-border">
          {(["compact", "normal", "relaxed"] as const).map((s, i) => (
            <button
              key={s}
              onClick={() => set("spacing", s)}
              className={`label-micro px-3 py-2 ${i < 2 ? "border-r border-border" : ""} ${
                prefs.spacing === s ? "bg-foreground text-background" : "hover:bg-accent"
              }`}
            >
              {s}
            </button>
          ))}
        </div>

        <label className="label-micro flex items-center gap-2">
          <input
            type="checkbox"
            checked={prefs.showNotes}
            onChange={(e) => set("showNotes", e.target.checked)}
          />
          Worship Leader notes
        </label>

        <label className="flex items-center gap-2">
          <span className="label-micro text-muted-foreground">WL note style</span>
          <select
            className="label-micro border border-border bg-background px-3 py-2"
            value={prefs.noteStyle}
            onChange={(e) => set("noteStyle", e.target.value as Prefs["noteStyle"])}
          >
            <option value="tinted">Tinted background</option>
            <option value="text-border">Text + border</option>
          </select>
        </label>

        <select
          className="label-micro border border-border bg-background px-3 py-2"
          value={prefs.pageSize}
          onChange={(e) => set("pageSize", e.target.value as Prefs["pageSize"])}
        >
          <option value="A4">A4</option>
          <option value="Letter">Letter</option>
        </select>

        <select
          className="label-micro border border-border bg-background px-3 py-2"
          value={prefs.orientation}
          onChange={(e) => set("orientation", e.target.value as Prefs["orientation"])}
        >
          <option value="portrait">Portrait</option>
          <option value="landscape">Landscape</option>
        </select>

        <select
          className="label-micro border border-border bg-background px-3 py-2"
          value={prefs.margin}
          onChange={(e) => set("margin", e.target.value as Prefs["margin"])}
        >
          <option value="narrow">Narrow margins</option>
          <option value="normal">Normal margins</option>
          <option value="wide">Wide margins</option>
        </select>

        {canEdit && (
          <button onClick={onToggleEdit} className={editing ? active : btn}>
            {editing ? "Done editing" : "Edit formatting"}
          </button>
        )}

        <button
          onClick={onPrint}
          className="label-micro ml-auto bg-foreground px-5 py-2 text-background hover:opacity-80"
        >
          Print / Save as PDF
        </button>
      </div>
    </div>
  );
}
