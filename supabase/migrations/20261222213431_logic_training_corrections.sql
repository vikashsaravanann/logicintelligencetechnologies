-- Auto-learning from mistakes: a teacher-written correction for each reply a
-- user rated down (consented / opted-in only) is stored as source 'correction'.
alter table public.logic_training_examples drop constraint if exists logic_training_examples_source_check;
alter table public.logic_training_examples add constraint logic_training_examples_source_check
  check (source = any (array['conversation', 'rating', 'teacher', 'correction']));
