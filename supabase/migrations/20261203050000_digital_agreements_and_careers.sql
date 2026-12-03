-- Digital Agreements Studio & Careers Resume Storage (v3.0.0)
CREATE TABLE IF NOT EXISTS public.digital_agreements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  secure_token text NOT NULL UNIQUE,
  reference_code text NOT NULL UNIQUE,
  agreement_type text NOT NULL,
  agreement_category text NOT NULL,
  title text NOT NULL,
  recipient_name text NOT NULL,
  recipient_email text NOT NULL,
  recipient_phone text NOT NULL DEFAULT '',
  recipient_org text NOT NULL DEFAULT 'Individual',
  recipient_role text NOT NULL DEFAULT 'Authorized Signatory',
  effective_date text NOT NULL,
  compensation_or_fee text NOT NULL DEFAULT 'As per Schedule A',
  custom_terms text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT 'sent' CHECK (status IN ('draft', 'sent', 'viewed', 'signed')),
  signed_name text,
  signed_role text,
  signed_org text,
  signed_at_utc timestamptz,
  signed_ip text,
  signed_user_agent text,
  sha256_hash text,
  source_lead_id text,
  provisioned_staff_user_id uuid,
  created_by text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.digital_agreements
  ADD COLUMN IF NOT EXISTS recipient_phone text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS provisioned_staff_user_id uuid;

CREATE INDEX IF NOT EXISTS idx_digital_agreements_token ON public.digital_agreements(secure_token);
CREATE INDEX IF NOT EXISTS idx_digital_agreements_status ON public.digital_agreements(status, created_at DESC);

ALTER TABLE public.digital_agreements ENABLE ROW LEVEL SECURITY;

-- Restrict direct table access; server-side service role & authenticated active staff manage records.
DROP POLICY IF EXISTS "staff_read_digital_agreements" ON public.digital_agreements;
CREATE POLICY "staff_read_digital_agreements"
  ON public.digital_agreements
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.staff_employees se
      WHERE se.auth_user_id = auth.uid() AND se.employment_status = 'active'
    )
    OR EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = auth.uid() AND p.role IN ('super_admin', 'admin', 'operations')
    )
  );

-- Storage bucket for careers PDF resumes (private; signed URLs or service role access only)
INSERT INTO storage.buckets (id, name, public)
VALUES ('careers-resumes', 'careers-resumes', false)
ON CONFLICT (id) DO NOTHING;
