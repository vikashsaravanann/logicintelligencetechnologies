-- These SECURITY DEFINER functions approve payments or accept/revise quotations.
-- The app calls them only with the service role; signed-in users and the public
-- must not reach them through /rest/v1/rpc.
REVOKE EXECUTE ON FUNCTION public.reconcile_and_approve_payment(uuid, uuid, uuid, text, bigint, text, text) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.accept_quotation_v6(text, text, text, text, text, bigint, text, text, text) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.request_quotation_revision_v6(text, text, text, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.reconcile_and_approve_payment(uuid, uuid, uuid, text, bigint, text, text) TO service_role;
GRANT EXECUTE ON FUNCTION public.accept_quotation_v6(text, text, text, text, text, bigint, text, text, text) TO service_role;
GRANT EXECUTE ON FUNCTION public.request_quotation_revision_v6(text, text, text, text) TO service_role;
