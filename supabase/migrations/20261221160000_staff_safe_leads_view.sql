-- Staff read leads through a masked view: no raw email, phone or message.
-- Paid project enquiries appear only after Cashfree confirms payment.
CREATE OR REPLACE VIEW public.v_staff_safe_leads
WITH (security_invoker = true)
AS
SELECT
  l.id,
  l.name,
  public.mask_email(l.email) AS masked_email,
  public.mask_phone(l.phone) AS masked_phone,
  l.company,
  l.project_type,
  l.service_interest,
  l.source,
  l.enquiry_type,
  l.pipeline_stage,
  l.follow_up_status,
  l.created_at
FROM public.contact_leads l
WHERE l.enquiry_type IS DISTINCT FROM 'paid_project' OR l.payment_status = 'paid';

REVOKE ALL ON public.v_staff_safe_leads FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.v_staff_safe_leads TO service_role;
