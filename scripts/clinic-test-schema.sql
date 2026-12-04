-- Baseline for a NEW isolated test database. Do not use against a live clinic.
BEGIN;
CREATE TABLE public.clinic_items(kind text NOT NULL CHECK(kind IN ('appointments','reviews','patients','records','audit','sessions','rate')),id text NOT NULL,doc jsonb NOT NULL,PRIMARY KEY(kind,id));
CREATE TABLE public.clinic_queue_counter(id int PRIMARY KEY CHECK(id=1),number bigint NOT NULL DEFAULT 0);
INSERT INTO public.clinic_queue_counter(id,number) VALUES(1,0);
CREATE UNIQUE INDEX clinic_queue ON public.clinic_items(((doc->>'queueNumber')::bigint)) WHERE kind='appointments';
CREATE UNIQUE INDEX clinic_day ON public.clinic_items((doc->>'dayKey')) WHERE kind='appointments';
CREATE UNIQUE INDEX clinic_active ON public.clinic_items((doc->>'activeKey')) WHERE kind='appointments';
CREATE UNIQUE INDEX clinic_slot ON public.clinic_items((doc->>'slot')) WHERE kind='appointments' AND doc->>'status'='approved';
CREATE INDEX clinic_kind_date ON public.clinic_items(kind,(doc->>'createdAt') DESC,id DESC);
CREATE INDEX clinic_patient_records ON public.clinic_items(kind,(doc->>'patientId'));
CREATE INDEX clinic_reviews_status ON public.clinic_items(kind,(doc->>'status'),(doc->>'createdAt') DESC);
CREATE TABLE public.clinic_staff_credentials(role text PRIMARY KEY CHECK(role IN ('admin','doctor')),password_hash text NOT NULL,created_at timestamptz NOT NULL DEFAULT now());
COMMIT;
