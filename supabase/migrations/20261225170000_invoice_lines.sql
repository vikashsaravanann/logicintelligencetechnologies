-- The lines of an invoice that is written by hand in the admin area, so that the PDF prints each of them.
alter table public.invoices add column if not exists line_items jsonb;
