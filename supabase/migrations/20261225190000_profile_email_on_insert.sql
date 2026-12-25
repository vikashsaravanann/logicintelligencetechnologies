-- A profile made by the signed-in person always gets the email of that sign-in account.
-- Before this, only a later change of the email was checked, not the first entry.
create or replace function public.profile_email_from_account() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if coalesce(auth.role(), '') in ('authenticated', 'anon') then
    new.email := (select u.email from auth.users u where u.id = new.id);
  end if;
  return new;
end;
$$;
revoke all on function public.profile_email_from_account() from public, anon, authenticated;
drop trigger if exists profile_email_from_account on public.profiles;
create trigger profile_email_from_account before insert on public.profiles
  for each row execute function public.profile_email_from_account();
