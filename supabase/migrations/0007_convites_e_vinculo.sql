-- Cadastros importados (ex.: vindos do WhatsApp) ficam sem conta.
-- A profissional assume a ficha de dois jeitos:
--   1. pelo e-mail: cria a conta com o mesmo e-mail que está na ficha; ao entrar (e-mail confirmado), a ficha é ligada a ela;
--   2. pelo convite: a agência manda um link individual pelo WhatsApp; ela cria a conta por ele.

-- Aceite do uso dos dados (quem se inscreve pelo formulário aceita no envio)
alter table public.professionals add column consent_at timestamptz;
update public.professionals set consent_at = created_at where user_id is not null and consent_at is null;

-- A trava que impede a profissional de mexer em user_id abre só durante o vínculo feito pelo banco
create or replace function public.guard_professional_update() returns trigger
language plpgsql set search_path = public as $$
begin
  if not public.is_agency() and coalesce(current_setting('cdm.claiming', true), '') <> 'on' then
    new.application_status := old.application_status;
    new.rejection_reason   := old.rejection_reason;
    new.user_id            := old.user_id;
    new.consent_at         := old.consent_at;
  end if;
  return new;
end $$;

-- Inscrição pelo formulário: registra o aceite
create or replace function public.submit_application(p_answers jsonb) returns uuid
language plpgsql security definer set search_path = public as $$
declare
  s public.settings; v_id uuid; v_refs int;
begin
  if auth.uid() is null then raise exception 'É preciso estar logada'; end if;
  select * into s from public.settings where id = 1;
  if not s.applications_open then raise exception '%', s.closed_message; end if;
  if exists (select 1 from public.professionals where user_id = auth.uid()) then raise exception 'Você já tem um cadastro'; end if;

  insert into public.professionals (user_id, answers, application_status, consent_at)
  values (auth.uid(), p_answers, case when s.auto_approve then 'Aprovada' else 'Pendente' end, now())
  returning id into v_id;

  v_refs := coalesce(jsonb_array_length(p_answers->'core_references'), 0);
  insert into public.professional_internal (professional_id, reference_checks, reference_summaries)
  values (v_id, array_fill('pendente'::text, array[v_refs]), array_fill(''::text, array[v_refs]));

  insert into public.professional_documents (professional_id, type)
  select v_id, t from unnest(s.document_types[1:3]) t;

  update public.profiles set full_name = coalesce(p_answers->>'core_fullName', '') where id = auth.uid();
  perform public.log_event('enviou inscrição', coalesce(p_answers->>'core_fullName', ''));
  return v_id;
end $$;

-- Convites individuais (só a agência vê)
create table public.professional_invites (
  token            uuid primary key default gen_random_uuid(),
  professional_id  uuid not null unique references public.professionals(id) on delete cascade,
  created_at       timestamptz not null default now(),
  used_at          timestamptz
);
alter table public.professional_invites enable row level security;
create policy "convites: agência" on public.professional_invites for all using (public.is_agency()) with check (public.is_agency());
grant select, insert, update, delete on public.professional_invites to authenticated;

-- Agência gera (ou reaproveita) o convite de uma profissional sem conta
create or replace function public.create_invite(p_professional uuid) returns uuid
language plpgsql security definer set search_path = public as $$
declare v_token uuid;
begin
  if not public.is_agency() then raise exception 'Somente a agência'; end if;
  if exists (select 1 from public.professionals where id = p_professional and user_id is not null) then
    raise exception 'Esta profissional já tem acesso';
  end if;
  insert into public.professional_invites (professional_id) values (p_professional)
  on conflict (professional_id) do update set used_at = null
  returning token into v_token;
  perform public.log_event('gerou convite de acesso', (select full_name from public.professionals where id = p_professional));
  return v_token;
end $$;

-- Página do convite: mostra só o primeiro nome, e se o convite ainda vale
create or replace function public.invite_info(p_token uuid) returns table (first_name text, valid boolean)
language sql stable security definer set search_path = public as $$
  select split_part(coalesce(p.full_name, ''), ' ', 1), (i.used_at is null and p.user_id is null)
  from public.professional_invites i join public.professionals p on p.id = i.professional_id
  where i.token = p_token;
$$;

-- Liga a conta logada à ficha: pelo convite, ou pelo e-mail confirmado igual ao da ficha
create or replace function public.claim_profile(p_token uuid default null, p_consent boolean default false) returns uuid
language plpgsql security definer set search_path = public as $$
declare
  v_uid uuid := auth.uid(); v_email text; v_confirmed timestamptz; v_prof uuid;
begin
  if v_uid is null then return null; end if;
  select id into v_prof from public.professionals where user_id = v_uid;
  if v_prof is not null then return v_prof; end if;
  if (select role from public.profiles where id = v_uid) <> 'professional' then return null; end if;

  select email, email_confirmed_at into v_email, v_confirmed from auth.users where id = v_uid;
  if v_confirmed is null then return null; end if;

  if p_token is not null then
    select i.professional_id into v_prof
    from public.professional_invites i join public.professionals p on p.id = i.professional_id
    where i.token = p_token and i.used_at is null and p.user_id is null;
  end if;
  if v_prof is null then
    select id into v_prof from public.professionals
    where user_id is null and lower(answers->>'core_email') = lower(v_email)
    order by created_at limit 1;
  end if;
  if v_prof is null then return null; end if;

  perform set_config('cdm.claiming', 'on', true);
  update public.professionals
     set user_id = v_uid,
         consent_at = case when p_consent then now() else consent_at end,
         answers = case when coalesce(answers->>'core_email', '') = '' then jsonb_set(answers, '{core_email}', to_jsonb(v_email)) else answers end
   where id = v_prof;
  perform set_config('cdm.claiming', 'off', true);
  update public.professional_invites set used_at = now() where professional_id = v_prof;
  update public.profiles set full_name = coalesce((select full_name from public.professionals where id = v_prof), full_name) where id = v_uid;
  perform public.log_event('assumiu o cadastro importado', (select full_name from public.professionals where id = v_prof));
  return v_prof;
end $$;

-- Aceite depois de entrar (para quem assumiu a ficha pelo e-mail)
create or replace function public.give_consent() returns void
language plpgsql security definer set search_path = public as $$
begin
  perform set_config('cdm.claiming', 'on', true);
  update public.professionals set consent_at = now() where user_id = auth.uid() and consent_at is null;
  perform set_config('cdm.claiming', 'off', true);
  perform public.log_event('aceitou o uso dos dados', (select full_name from public.professionals where user_id = auth.uid()));
end $$;

revoke execute on function public.create_invite(uuid), public.invite_info(uuid), public.claim_profile(uuid, boolean), public.give_consent() from public, anon, authenticated;
grant execute on function public.create_invite(uuid), public.claim_profile(uuid, boolean), public.give_consent() to authenticated;
grant execute on function public.invite_info(uuid) to anon, authenticated;
