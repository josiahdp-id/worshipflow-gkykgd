CREATE TABLE public.song_lyrics (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  song_id uuid NOT NULL REFERENCES public.songs(id) ON DELETE CASCADE,
  language text NOT NULL CHECK (language IN ('indonesian','mandarin','english')),
  lyrics text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (song_id, language)
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.song_lyrics TO authenticated;
GRANT ALL ON public.song_lyrics TO service_role;

ALTER TABLE public.song_lyrics ENABLE ROW LEVEL SECURITY;

CREATE POLICY song_lyrics_read ON public.song_lyrics
  FOR SELECT TO authenticated USING (true);

CREATE POLICY song_lyrics_write ON public.song_lyrics
  FOR ALL TO authenticated
  USING (
    private.has_role(auth.uid(), 'admin'::app_role)
    OR private.has_role(auth.uid(), 'committee'::app_role)
    OR private.has_role(auth.uid(), 'worship_leader'::app_role)
  )
  WITH CHECK (
    private.has_role(auth.uid(), 'admin'::app_role)
    OR private.has_role(auth.uid(), 'committee'::app_role)
    OR private.has_role(auth.uid(), 'worship_leader'::app_role)
  );

CREATE TRIGGER song_lyrics_updated BEFORE UPDATE ON public.song_lyrics
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE INDEX song_lyrics_song_id_idx ON public.song_lyrics(song_id);

INSERT INTO public.song_lyrics (song_id, language, lyrics)
SELECT id, 'indonesian', lyrics FROM public.songs WHERE COALESCE(lyrics, '') <> ''
ON CONFLICT (song_id, language) DO NOTHING;

ALTER TABLE public.songs DROP COLUMN lyrics;

ALTER TABLE public.liturgy_items ADD COLUMN song_languages text[];