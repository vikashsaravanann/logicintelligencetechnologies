-- Harden bookings RLS.
-- Before: "Admins can manage all bookings" was FOR ALL TO authenticated USING (true),
-- so any signed-in account could read, edit or delete every booking.
-- After: clients see only their own bookings; only super admins manage all bookings.
-- Inserts from the public consultation form go through the server (service role),
-- which bypasses RLS, so the open insert policy is narrowed to the caller's own rows.

ALTER TABLE public.bookings ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Admins can manage all bookings" ON public.bookings;
DROP POLICY IF EXISTS "Allow public insert to bookings" ON public.bookings;
DROP POLICY IF EXISTS "Clients can view own bookings" ON public.bookings;
DROP POLICY IF EXISTS "bookings_select_own" ON public.bookings;
DROP POLICY IF EXISTS "bookings_insert_own" ON public.bookings;
DROP POLICY IF EXISTS "bookings_super_admin_all" ON public.bookings;

-- A signed-in client reads only bookings linked to their account or verified email.
CREATE POLICY "bookings_select_own" ON public.bookings
  FOR SELECT TO authenticated
  USING (
    user_id = auth.uid()
    OR (
      user_id IS NULL
      AND lower(email) = lower(COALESCE(auth.jwt() ->> 'email', ''))
    )
  );

-- A signed-in client may create a booking only for themselves.
CREATE POLICY "bookings_insert_own" ON public.bookings
  FOR INSERT TO authenticated
  WITH CHECK (user_id = auth.uid());

-- Super admins manage every booking.
CREATE POLICY "bookings_super_admin_all" ON public.bookings
  FOR ALL TO authenticated
  USING (public.is_super_admin())
  WITH CHECK (public.is_super_admin());

-- Anonymous users get nothing directly; the API uses the service role.
REVOKE ALL ON public.bookings FROM anon;
