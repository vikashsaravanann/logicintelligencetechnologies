-- Paid project enquiry (₹199, credited to the first invoice) and the free
-- general contact form. Both write to contact_leads; paid ones link to a
-- Cashfree payment order and only count as paid after server verification.

ALTER TABLE public.payment_orders DROP CONSTRAINT IF EXISTS payment_orders_purpose_check;
ALTER TABLE public.payment_orders ADD CONSTRAINT payment_orders_purpose_check CHECK (purpose IN (
  'consultation', 'service_starter', 'maintenance', 'agent_plan',
  'voice_plan', 'chatbot_channel', 'healthcare_plan', 'quotation_milestone',
  'project_enquiry'));

ALTER TABLE public.contact_leads
  ADD COLUMN IF NOT EXISTS enquiry_type text
    CHECK (enquiry_type IS NULL OR enquiry_type IN ('paid_project', 'general')),
  ADD COLUMN IF NOT EXISTS payment_status text
    CHECK (payment_status IS NULL OR payment_status IN ('pending', 'paid')),
  ADD COLUMN IF NOT EXISTS payment_order_id uuid REFERENCES public.payment_orders(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_contact_leads_enquiry_type
  ON public.contact_leads(enquiry_type, created_at DESC);
