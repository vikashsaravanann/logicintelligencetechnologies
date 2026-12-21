-- Chat sales flow: remember the proposal and quotation raised from each chat
-- so the bot sends each one only once. Server-only table (RLS on, no policies).
ALTER TABLE public.channel_chats ADD COLUMN IF NOT EXISTS deal_stage text
  CHECK (deal_stage IN ('browsing', 'interested', 'ready_for_proposal', 'accepted_proposal', 'wants_quotation'));
ALTER TABLE public.channel_chats ADD COLUMN IF NOT EXISTS proposal_id uuid REFERENCES public.proposals(id) ON DELETE SET NULL;
ALTER TABLE public.channel_chats ADD COLUMN IF NOT EXISTS quotation_id uuid REFERENCES public.quotations(id) ON DELETE SET NULL;
ALTER TABLE public.channel_chats ADD COLUMN IF NOT EXISTS deal_email text CHECK (char_length(deal_email) <= 254);
