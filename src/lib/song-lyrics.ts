export const LANGUAGES = ["indonesian", "mandarin", "english"] as const;

export type SongLanguage = (typeof LANGUAGES)[number];

export const LANGUAGE_LABEL: Record<SongLanguage, string> = {
  indonesian: "Indonesian",
  mandarin: "Mandarin",
  english: "English",
};

export const LANGUAGE_BADGE: Record<SongLanguage, string> = {
  indonesian: "ID",
  mandarin: "ZH",
  english: "EN",
};

export function isSongLanguage(value: string): value is SongLanguage {
  return (LANGUAGES as readonly string[]).includes(value);
}

/** Keeps only valid languages, in canonical order, without duplicates. */
export function normalizeLanguages(values: readonly string[] | null | undefined): SongLanguage[] {
  if (!values) return [];
  const seen = new Set<SongLanguage>();
  for (const v of values) if (isSongLanguage(v)) seen.add(v);
  return [...seen];
}
