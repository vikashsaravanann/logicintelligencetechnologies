-- Close remaining wide-open read policies found in the RLS audit.
-- bookings: "admin_read" let the plain admin role read every booking; only super admins may.
-- intake_events: any signed-in account could read every website intake event.
-- newsletter_subscribers: any signed-in account could read every subscriber email.
-- All app writes to these tables use the service role (server only), which bypasses RLS.

DROP POLICY IF EXISTS "admin_read" ON public.bookings;

DROP POLICY IF EXISTS "Admins can view all intake events" ON public.intake_events;
CREATE POLICY "intake_events_super_admin_read" ON public.intake_events
  FOR SELECT TO authenticated
  USING (public.is_super_admin());

DROP POLICY IF EXISTS "Auth read newsletter" ON public.newsletter_subscribers;
CREATE POLICY "newsletter_super_admin_read" ON public.newsletter_subscribers
  FOR SELECT TO authenticated
  USING (public.is_super_admin());
