CREATE TABLE public.external_calendars (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  ics_url text NOT NULL,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.external_calendars TO authenticated;
GRANT ALL ON public.external_calendars TO service_role;

ALTER TABLE public.external_calendars ENABLE ROW LEVEL SECURITY;

CREATE POLICY external_calendars_read ON public.external_calendars
  FOR SELECT TO authenticated USING (true);

CREATE POLICY external_calendars_admin_write ON public.external_calendars
  FOR ALL TO authenticated
  USING (private.has_role(auth.uid(), 'admin'::app_role))
  WITH CHECK (private.has_role(auth.uid(), 'admin'::app_role));

CREATE TRIGGER external_calendars_updated
  BEFORE UPDATE ON public.external_calendars
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();