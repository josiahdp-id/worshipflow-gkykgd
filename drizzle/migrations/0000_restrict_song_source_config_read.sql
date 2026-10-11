DROP POLICY song_source_config_read ON public.song_source_config;
CREATE POLICY song_source_config_read ON public.song_source_config
  FOR SELECT TO authenticated
  USING (private.has_role(auth.uid(), 'admin'::app_role));