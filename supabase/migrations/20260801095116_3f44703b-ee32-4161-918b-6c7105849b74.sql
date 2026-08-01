CREATE TABLE public.service_roles (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  position int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.service_roles TO authenticated;
GRANT ALL ON public.service_roles TO service_role;
ALTER TABLE public.service_roles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "service_roles_read" ON public.service_roles FOR SELECT TO authenticated USING (true);
CREATE POLICY "service_roles_admin_write" ON public.service_roles FOR ALL TO authenticated USING (has_role(auth.uid(),'admin'::app_role)) WITH CHECK (has_role(auth.uid(),'admin'::app_role));

CREATE TABLE public.service_schedules (
  id uuid primary key default gen_random_uuid(),
  service_date date not null,
  service_time time not null,
  service_model_id uuid references public.service_models(id) on delete set null,
  sermon_topic text not null default '',
  bible_verses text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.service_schedules TO authenticated;
GRANT ALL ON public.service_schedules TO service_role;
ALTER TABLE public.service_schedules ENABLE ROW LEVEL SECURITY;
CREATE POLICY "service_schedules_read" ON public.service_schedules FOR SELECT TO authenticated USING (true);
CREATE POLICY "service_schedules_admin_write" ON public.service_schedules FOR ALL TO authenticated USING (has_role(auth.uid(),'admin'::app_role)) WITH CHECK (has_role(auth.uid(),'admin'::app_role));

CREATE TABLE public.schedule_assignments (
  id uuid primary key default gen_random_uuid(),
  schedule_id uuid not null references public.service_schedules(id) on delete cascade,
  service_role_id uuid not null references public.service_roles(id) on delete cascade,
  user_id uuid not null,
  notes text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (schedule_id, service_role_id, user_id)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.schedule_assignments TO authenticated;
GRANT ALL ON public.schedule_assignments TO service_role;
ALTER TABLE public.schedule_assignments ENABLE ROW LEVEL SECURITY;
CREATE POLICY "schedule_assignments_read" ON public.schedule_assignments FOR SELECT TO authenticated USING (true);
CREATE POLICY "schedule_assignments_admin_write" ON public.schedule_assignments FOR ALL TO authenticated USING (has_role(auth.uid(),'admin'::app_role)) WITH CHECK (has_role(auth.uid(),'admin'::app_role));

CREATE OR REPLACE FUNCTION public.set_updated_at() RETURNS TRIGGER LANGUAGE plpgsql SET search_path = public AS $$ BEGIN NEW.updated_at = now(); RETURN NEW; END; $$;
REVOKE EXECUTE ON FUNCTION public.set_updated_at() FROM public, anon, authenticated;
CREATE TRIGGER update_service_roles_updated_at BEFORE UPDATE ON public.service_roles FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER update_service_schedules_updated_at BEFORE UPDATE ON public.service_schedules FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER update_schedule_assignments_updated_at BEFORE UPDATE ON public.schedule_assignments FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

INSERT INTO public.service_roles (name, position) VALUES
  ('Worship Leader', 1), ('Singer', 2), ('Musician', 3), ('Pastor', 4), ('Minister', 5);