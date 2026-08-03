
CREATE SCHEMA IF NOT EXISTS private;
REVOKE ALL ON SCHEMA private FROM public, anon, authenticated;
GRANT USAGE ON SCHEMA private TO service_role;

CREATE OR REPLACE FUNCTION private.has_role(_user_id uuid, _role public.app_role)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role)
$$;

REVOKE ALL ON FUNCTION private.has_role(uuid, public.app_role) FROM public, anon;
GRANT EXECUTE ON FUNCTION private.has_role(uuid, public.app_role) TO authenticated, service_role;

DROP POLICY IF EXISTS events_write ON public.events;
CREATE POLICY events_write ON public.events FOR ALL TO authenticated
USING (private.has_role(auth.uid(),'admin') OR private.has_role(auth.uid(),'committee') OR private.has_role(auth.uid(),'worship_leader'))
WITH CHECK (private.has_role(auth.uid(),'admin') OR private.has_role(auth.uid(),'committee') OR private.has_role(auth.uid(),'worship_leader'));

DROP POLICY IF EXISTS liturgy_write ON public.liturgy_items;
CREATE POLICY liturgy_write ON public.liturgy_items FOR ALL TO authenticated
USING (private.has_role(auth.uid(),'admin') OR private.has_role(auth.uid(),'committee') OR private.has_role(auth.uid(),'worship_leader'))
WITH CHECK (private.has_role(auth.uid(),'admin') OR private.has_role(auth.uid(),'committee') OR private.has_role(auth.uid(),'worship_leader'));

DROP POLICY IF EXISTS songs_write ON public.songs;
CREATE POLICY songs_write ON public.songs FOR ALL TO authenticated
USING (private.has_role(auth.uid(),'admin') OR private.has_role(auth.uid(),'committee') OR private.has_role(auth.uid(),'worship_leader'))
WITH CHECK (private.has_role(auth.uid(),'admin') OR private.has_role(auth.uid(),'committee') OR private.has_role(auth.uid(),'worship_leader'));

DROP POLICY IF EXISTS schedule_assignments_admin_write ON public.schedule_assignments;
CREATE POLICY schedule_assignments_admin_write ON public.schedule_assignments FOR ALL TO authenticated
USING (private.has_role(auth.uid(),'admin')) WITH CHECK (private.has_role(auth.uid(),'admin'));

DROP POLICY IF EXISTS components_admin_write ON public.service_model_components;
CREATE POLICY components_admin_write ON public.service_model_components FOR ALL TO authenticated
USING (private.has_role(auth.uid(),'admin')) WITH CHECK (private.has_role(auth.uid(),'admin'));

DROP POLICY IF EXISTS models_admin_write ON public.service_models;
CREATE POLICY models_admin_write ON public.service_models FOR ALL TO authenticated
USING (private.has_role(auth.uid(),'admin')) WITH CHECK (private.has_role(auth.uid(),'admin'));

DROP POLICY IF EXISTS service_roles_admin_write ON public.service_roles;
CREATE POLICY service_roles_admin_write ON public.service_roles FOR ALL TO authenticated
USING (private.has_role(auth.uid(),'admin')) WITH CHECK (private.has_role(auth.uid(),'admin'));

DROP POLICY IF EXISTS service_schedules_admin_write ON public.service_schedules;
CREATE POLICY service_schedules_admin_write ON public.service_schedules FOR ALL TO authenticated
USING (private.has_role(auth.uid(),'admin')) WITH CHECK (private.has_role(auth.uid(),'admin'));

DROP POLICY IF EXISTS roles_admin_manage ON public.user_roles;
CREATE POLICY roles_admin_manage ON public.user_roles FOR ALL TO authenticated
USING (private.has_role(auth.uid(),'admin')) WITH CHECK (private.has_role(auth.uid(),'admin'));

DROP FUNCTION IF EXISTS public.has_role(uuid, public.app_role);
