-- The ticks of a WhatsApp message: Meta tells us "delivered" and "read".
alter table public.channel_messages drop constraint if exists channel_messages_status_check;
alter table public.channel_messages add constraint channel_messages_status_check check (status in ('received', 'sent', 'delivered', 'read', 'failed'));
