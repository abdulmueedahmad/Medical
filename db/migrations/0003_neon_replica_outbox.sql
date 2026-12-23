-- Run on Neon with schema-owner permissions, not on D1.
BEGIN;
CREATE TABLE IF NOT EXISTS public.clinic_d1_outbox (
 kind text NOT NULL CHECK (kind IN ('patients','records')),
 id text NOT NULL,
 revision bigint NOT NULL DEFAULT 1,
 attempts integer NOT NULL DEFAULT 0,
 next_attempt_at timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY(kind,id)
);
CREATE OR REPLACE FUNCTION public.clinic_enqueue_d1_replica() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 IF NEW.kind IN ('patients','records') THEN
 INSERT INTO public.clinic_d1_outbox(kind,id) VALUES(NEW.kind,NEW.id)
 ON CONFLICT(kind,id) DO UPDATE SET revision=clinic_d1_outbox.revision+1,attempts=0,next_attempt_at=now();
 END IF;
 RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS clinic_d1_enqueue ON public.clinic_items;
CREATE TRIGGER clinic_d1_enqueue AFTER INSERT OR UPDATE ON public.clinic_items
 FOR EACH ROW EXECUTE FUNCTION public.clinic_enqueue_d1_replica();
INSERT INTO public.clinic_d1_outbox(kind,id)
 SELECT kind,id FROM public.clinic_items WHERE kind IN ('patients','records')
 ON CONFLICT(kind,id) DO NOTHING;
COMMIT;
