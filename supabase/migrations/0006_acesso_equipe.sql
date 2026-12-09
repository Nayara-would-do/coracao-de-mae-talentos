-- Acesso de agência depende de o e-mail continuar na lista da equipe.
-- Tirou da lista: perde o acesso na hora, mesmo já tendo senha.
create or replace function public.is_agency() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.profiles p
    join public.agency_emails a on lower(a.email) = lower(p.email)
    where p.id = auth.uid() and p.role = 'agency');
$$;

-- Entrou na lista: se a pessoa já tinha conta, vira equipe. Saiu: volta a ser conta comum.
create or replace function public.sync_agency_role() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    update public.profiles set role = 'agency' where lower(email) = lower(new.email);
    perform public.log_event('deu acesso de equipe', new.email);
    return new;
  else
    update public.profiles set role = 'professional' where lower(email) = lower(old.email) and role = 'agency';
    perform public.log_event('tirou acesso de equipe', old.email);
    return old;
  end if;
end $$;
revoke execute on function public.sync_agency_role() from public, anon, authenticated;
create trigger agency_emails_sync after insert or delete on public.agency_emails
  for each row execute function public.sync_agency_role();
