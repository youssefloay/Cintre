BEGIN;
ALTER TABLE public.shops ADD COLUMN IF NOT EXISTS delivery_enabled INTEGER NOT NULL DEFAULT 0;
ALTER TABLE public.reservations ADD COLUMN IF NOT EXISTS fulfillment TEXT NOT NULL DEFAULT 'pickup';
ALTER TABLE public.reservations ADD COLUMN IF NOT EXISTS delivery_fee INTEGER NOT NULL DEFAULT 0;
ALTER TABLE public.reservations ADD COLUMN IF NOT EXISTS delivery_details TEXT NOT NULL DEFAULT '';
ALTER TABLE public.reservations ADD COLUMN IF NOT EXISTS delivery_group TEXT NOT NULL DEFAULT '';
ALTER TABLE public.reservations ADD COLUMN IF NOT EXISTS delivery_status TEXT NOT NULL DEFAULT '';
CREATE INDEX IF NOT EXISTS reservation_delivery_group ON public.reservations(delivery_group) WHERE delivery_group<>'';
COMMIT;
