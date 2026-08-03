ALTER TABLE public.liturgy_items
  ADD COLUMN IF NOT EXISTS service_schedule_id uuid REFERENCES public.service_schedules(id) ON DELETE CASCADE;

ALTER TABLE public.liturgy_items ALTER COLUMN event_id DROP NOT NULL;

ALTER TABLE public.liturgy_items
  DROP CONSTRAINT IF EXISTS liturgy_items_parent_check;
ALTER TABLE public.liturgy_items
  ADD CONSTRAINT liturgy_items_parent_check
  CHECK (event_id IS NOT NULL OR service_schedule_id IS NOT NULL);

CREATE INDEX IF NOT EXISTS liturgy_items_schedule_idx
  ON public.liturgy_items (service_schedule_id, position);