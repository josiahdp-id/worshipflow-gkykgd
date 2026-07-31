-- ROLES ENUM
CREATE TYPE public.app_role AS ENUM ('admin','committee','worship_leader','singer','musician');

-- PROFILES
CREATE TABLE public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  display_name text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.profiles TO authenticated;
GRANT ALL ON public.profiles TO service_role;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "profiles_select_all" ON public.profiles FOR SELECT TO authenticated USING (true);
CREATE POLICY "profiles_update_own" ON public.profiles FOR UPDATE TO authenticated USING (auth.uid() = id) WITH CHECK (auth.uid() = id);
CREATE POLICY "profiles_insert_own" ON public.profiles FOR INSERT TO authenticated WITH CHECK (auth.uid() = id);

-- USER ROLES
CREATE TABLE public.user_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role public.app_role NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, role)
);
GRANT SELECT ON public.user_roles TO authenticated;
GRANT ALL ON public.user_roles TO service_role;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role public.app_role)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role)
$$;

CREATE POLICY "roles_select_all" ON public.user_roles FOR SELECT TO authenticated USING (true);
CREATE POLICY "roles_admin_manage" ON public.user_roles FOR ALL TO authenticated
  USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));

-- SIGNUP TRIGGER: profile + role (first user = admin)
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  requested text;
  chosen public.app_role;
  is_first boolean;
BEGIN
  INSERT INTO public.profiles (id, display_name)
  VALUES (NEW.id, COALESCE(NEW.raw_user_meta_data->>'display_name', split_part(NEW.email,'@',1)));

  SELECT NOT EXISTS (SELECT 1 FROM public.user_roles WHERE role = 'admin') INTO is_first;

  IF is_first THEN
    chosen := 'admin';
  ELSE
    requested := COALESCE(NEW.raw_user_meta_data->>'role','singer');
    IF requested NOT IN ('worship_leader','singer','musician') THEN
      requested := 'singer';
    END IF;
    chosen := requested::public.app_role;
  END IF;

  INSERT INTO public.user_roles (user_id, role) VALUES (NEW.id, chosen)
  ON CONFLICT DO NOTHING;
  RETURN NEW;
END;
$$;

CREATE TRIGGER on_auth_user_created
AFTER INSERT ON auth.users
FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- updated_at helper
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END; $$;

-- SERVICE MODELS
CREATE TABLE public.service_models (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  description text NOT NULL DEFAULT '',
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.service_models TO authenticated;
GRANT ALL ON public.service_models TO service_role;
ALTER TABLE public.service_models ENABLE ROW LEVEL SECURITY;
CREATE POLICY "models_read" ON public.service_models FOR SELECT TO authenticated USING (true);
CREATE POLICY "models_admin_write" ON public.service_models FOR ALL TO authenticated
  USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));
CREATE TRIGGER service_models_updated BEFORE UPDATE ON public.service_models FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- SERVICE MODEL COMPONENTS
CREATE TABLE public.service_model_components (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  service_model_id uuid NOT NULL REFERENCES public.service_models(id) ON DELETE CASCADE,
  label text NOT NULL,
  kind text NOT NULL DEFAULT 'other',
  position integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX ON public.service_model_components (service_model_id, position);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.service_model_components TO authenticated;
GRANT ALL ON public.service_model_components TO service_role;
ALTER TABLE public.service_model_components ENABLE ROW LEVEL SECURITY;
CREATE POLICY "components_read" ON public.service_model_components FOR SELECT TO authenticated USING (true);
CREATE POLICY "components_admin_write" ON public.service_model_components FOR ALL TO authenticated
  USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));

-- EVENTS
CREATE TABLE public.events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  service_model_id uuid NOT NULL REFERENCES public.service_models(id) ON DELETE CASCADE,
  title text NOT NULL DEFAULT '',
  service_date date NOT NULL,
  service_time time NOT NULL DEFAULT '09:00',
  created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX ON public.events (service_date);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.events TO authenticated;
GRANT ALL ON public.events TO service_role;
ALTER TABLE public.events ENABLE ROW LEVEL SECURITY;
CREATE POLICY "events_read" ON public.events FOR SELECT TO authenticated USING (true);
CREATE POLICY "events_write" ON public.events FOR ALL TO authenticated
  USING (public.has_role(auth.uid(),'admin') OR public.has_role(auth.uid(),'committee') OR public.has_role(auth.uid(),'worship_leader'))
  WITH CHECK (public.has_role(auth.uid(),'admin') OR public.has_role(auth.uid(),'committee') OR public.has_role(auth.uid(),'worship_leader'));
CREATE TRIGGER events_updated BEFORE UPDATE ON public.events FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- SONGS
CREATE TABLE public.songs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  author text NOT NULL DEFAULT '',
  default_key text NOT NULL DEFAULT '',
  lyrics text NOT NULL DEFAULT '',
  created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.songs TO authenticated;
GRANT ALL ON public.songs TO service_role;
ALTER TABLE public.songs ENABLE ROW LEVEL SECURITY;
CREATE POLICY "songs_read" ON public.songs FOR SELECT TO authenticated USING (true);
CREATE POLICY "songs_write" ON public.songs FOR ALL TO authenticated
  USING (public.has_role(auth.uid(),'admin') OR public.has_role(auth.uid(),'committee') OR public.has_role(auth.uid(),'worship_leader'))
  WITH CHECK (public.has_role(auth.uid(),'admin') OR public.has_role(auth.uid(),'committee') OR public.has_role(auth.uid(),'worship_leader'));
CREATE TRIGGER songs_updated BEFORE UPDATE ON public.songs FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- LITURGY ITEMS
CREATE TABLE public.liturgy_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id uuid NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
  position integer NOT NULL DEFAULT 0,
  kind text NOT NULL DEFAULT 'other',
  label text NOT NULL DEFAULT '',
  song_id uuid REFERENCES public.songs(id) ON DELETE SET NULL,
  content text NOT NULL DEFAULT '',
  is_wl_note boolean NOT NULL DEFAULT false,
  font_size integer NOT NULL DEFAULT 16,
  font_style text NOT NULL DEFAULT 'normal',
  text_align text NOT NULL DEFAULT 'left',
  created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX ON public.liturgy_items (event_id, position);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.liturgy_items TO authenticated;
GRANT ALL ON public.liturgy_items TO service_role;
ALTER TABLE public.liturgy_items ENABLE ROW LEVEL SECURITY;
CREATE POLICY "liturgy_read" ON public.liturgy_items FOR SELECT TO authenticated USING (true);
CREATE POLICY "liturgy_write" ON public.liturgy_items FOR ALL TO authenticated
  USING (public.has_role(auth.uid(),'admin') OR public.has_role(auth.uid(),'committee') OR public.has_role(auth.uid(),'worship_leader'))
  WITH CHECK (public.has_role(auth.uid(),'admin') OR public.has_role(auth.uid(),'committee') OR public.has_role(auth.uid(),'worship_leader'));
CREATE TRIGGER liturgy_items_updated BEFORE UPDATE ON public.liturgy_items FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- MUSICIAN NOTES
CREATE TABLE public.musician_notes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  song_id uuid NOT NULL REFERENCES public.songs(id) ON DELETE CASCADE,
  event_id uuid REFERENCES public.events(id) ON DELETE CASCADE,
  song_key text NOT NULL DEFAULT '',
  style text NOT NULL DEFAULT '',
  tempo text NOT NULL DEFAULT '',
  tone text NOT NULL DEFAULT '',
  notes text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, song_id, event_id)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.musician_notes TO authenticated;
GRANT ALL ON public.musician_notes TO service_role;
ALTER TABLE public.musician_notes ENABLE ROW LEVEL SECURITY;
CREATE POLICY "musician_notes_own" ON public.musician_notes FOR ALL TO authenticated
  USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE TRIGGER musician_notes_updated BEFORE UPDATE ON public.musician_notes FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();