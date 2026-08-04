
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS is_active boolean NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS must_set_password boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS login_name text;

CREATE UNIQUE INDEX IF NOT EXISTS profiles_login_name_key
  ON public.profiles (lower(login_name)) WHERE login_name IS NOT NULL;

ALTER TABLE public.service_schedules
  ADD COLUMN IF NOT EXISTS archived_at timestamptz;

CREATE TABLE IF NOT EXISTS public.member_service_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  service_role_id uuid NOT NULL REFERENCES public.service_roles(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, service_role_id)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.member_service_roles TO authenticated;
GRANT ALL ON public.member_service_roles TO service_role;
ALTER TABLE public.member_service_roles ENABLE ROW LEVEL SECURITY;
CREATE POLICY member_service_roles_read ON public.member_service_roles
  FOR SELECT TO authenticated USING (true);
CREATE POLICY member_service_roles_admin_write ON public.member_service_roles
  FOR ALL TO authenticated
  USING (private.has_role(auth.uid(), 'admin'::app_role))
  WITH CHECK (private.has_role(auth.uid(), 'admin'::app_role));

CREATE TABLE IF NOT EXISTS public.member_service_models (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  service_model_id uuid NOT NULL REFERENCES public.service_models(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, service_model_id)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.member_service_models TO authenticated;
GRANT ALL ON public.member_service_models TO service_role;
ALTER TABLE public.member_service_models ENABLE ROW LEVEL SECURITY;
CREATE POLICY member_service_models_read ON public.member_service_models
  FOR SELECT TO authenticated USING (true);
CREATE POLICY member_service_models_admin_write ON public.member_service_models
  FOR ALL TO authenticated
  USING (private.has_role(auth.uid(), 'admin'::app_role))
  WITH CHECK (private.has_role(auth.uid(), 'admin'::app_role));

CREATE TABLE IF NOT EXISTS public.song_source_config (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  spreadsheet_id text NOT NULL DEFAULT '',
  sheet_range text NOT NULL DEFAULT 'Sheet1!A1:D1000',
  col_title text NOT NULL DEFAULT 'Title',
  col_author text NOT NULL DEFAULT 'Author',
  col_key text NOT NULL DEFAULT 'Key',
  col_lyrics text NOT NULL DEFAULT 'Lyrics',
  last_import_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.song_source_config TO authenticated;
GRANT ALL ON public.song_source_config TO service_role;
ALTER TABLE public.song_source_config ENABLE ROW LEVEL SECURITY;
CREATE POLICY song_source_config_read ON public.song_source_config
  FOR SELECT TO authenticated USING (true);
CREATE POLICY song_source_config_admin_write ON public.song_source_config
  FOR ALL TO authenticated
  USING (private.has_role(auth.uid(), 'admin'::app_role))
  WITH CHECK (private.has_role(auth.uid(), 'admin'::app_role));
CREATE TRIGGER song_source_config_updated BEFORE UPDATE ON public.song_source_config
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
