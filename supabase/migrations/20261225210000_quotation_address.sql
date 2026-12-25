-- The "New quotation" screen asks for the billing address, but there was no place to keep it.
alter table public.quotations add column if not exists billing_address text;
alter table public.quotations add column if not exists city_state_pin text;
