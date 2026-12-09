-- =====================================================================
-- Coração de Mãe · Talentos — estrutura do banco (Supabase / PostgreSQL)
-- Rodar no SQL Editor do Supabase, na ordem: 0001, 0002, 0003.
--
-- Privacidade em camadas:
--   A  dados da profissional ........ professionals.answers (ela lê e edita)
--   B  dados internos da agência .... professional_internal, internal_notes,
--                                     family_internal, job_internal (só agência)
--   C  recorte enviado à família .... job_candidates.snapshot (congelado no envio)
-- A família nunca lê a tabela professionals. Ela só recebe o snapshot.
-- =====================================================================

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------
-- Perfis de acesso (1 por usuário do Supabase Auth)
-- ---------------------------------------------------------------------
create table public.profiles (
  id          uuid primary key references auth.users(id) on delete cascade,
  role        text not null default 'professional' check (role in ('agency', 'professional', 'family')),
  full_name   text not null default '',
  email       text not null default '',
  created_at  timestamptz not null default now()
);

-- Papel de quem cria conta (nunca escolhido pelo próprio usuário):
--   e-mail na tabela agency_emails ................. agência
--   e-mail cadastrado pela agência numa família .... família (e a conta é vinculada a ela)
--   qualquer outro .................................. profissional
-- IMPORTANTE: manter "Confirm email" LIGADO no Supabase Auth, para ninguém criar conta com o e-mail de outra pessoa.
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
declare v_role text := 'professional'; v_family uuid;
begin
  if exists (select 1 from public.agency_emails where lower(email) = lower(new.email)) then
    v_role := 'agency';
  else
    select id into v_family from public.families where lower(email) = lower(new.email) and user_id is null limit 1;
    if v_family is not null then
      v_role := 'family';
      update public.families set user_id = new.id where id = v_family;
    end if;
  end if;
  insert into public.profiles (id, role, full_name, email)
  values (new.id, v_role, coalesce(new.raw_user_meta_data->>'full_name', ''), coalesce(new.email, ''))
  on conflict (id) do nothing;
  return new;
end $$;

create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

create or replace function public.is_agency() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'agency');
$$;

-- ---------------------------------------------------------------------
-- Configurações (linha única)
-- ---------------------------------------------------------------------
create table public.settings (
  id                 int primary key default 1 check (id = 1),
  agency_name        text not null default 'Agência Coração de Mãe',
  whatsapp           text not null default '',
  applications_open  boolean not null default true,
  closed_message     text not null default 'As inscrições estão fechadas no momento.',
  auto_approve       boolean not null default false,
  tags               text[] not null default '{}',
  document_types     text[] not null default '{}',
  updated_at         timestamptz not null default now()
);
insert into public.settings (id) values (1);

-- E-mails da equipe da agência (só a agência vê e edita)
create table public.agency_emails (
  email       text primary key,
  name        text not null default '',
  created_at  timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- Formulário configurável
-- ---------------------------------------------------------------------
create table public.form_sections (
  id           text primary key default ('sec_' || substr(gen_random_uuid()::text, 1, 8)),
  title        text not null,
  description  text not null default '',
  "order"      numeric not null default 0,
  hidden       boolean not null default false
);

create table public.form_questions (
  id              text primary key default ('q_' || substr(gen_random_uuid()::text, 1, 8)),
  section_id      text not null references public.form_sections(id) on delete cascade,
  label           text not null,
  help            text not null default '',
  type            text not null check (type in ('short_text','long_text','single_choice','multiple_choice','dropdown','yes_no','number','date','phone','email','experiences','references','courses')),
  options         text[] not null default '{}',
  required        boolean not null default false,
  hidden          boolean not null default false,
  show_to_family  boolean not null default false,
  "order"         numeric not null default 0,
  core            text unique  -- campo essencial do sistema (não pode ser excluído)
);

-- Perguntas essenciais não podem ser apagadas nem mudar de tipo
create or replace function public.protect_core_questions() returns trigger
language plpgsql as $$
begin
  if tg_op = 'DELETE' and old.core is not null then
    raise exception 'Pergunta essencial (%) não pode ser excluída', old.core;
  end if;
  if tg_op = 'UPDATE' and old.core is not null and (new.type <> old.type or new.core is distinct from old.core) then
    raise exception 'Pergunta essencial (%) não pode mudar de tipo', old.core;
  end if;
  return coalesce(new, old);
end $$;
create trigger form_questions_protect before update or delete on public.form_questions
  for each row execute function public.protect_core_questions();

-- Etapa com pergunta essencial não pode ser apagada (o cascade levaria a pergunta junto)
create or replace function public.protect_sections() returns trigger
language plpgsql as $$
begin
  if exists (select 1 from public.form_questions where section_id = old.id and core is not null) then
    raise exception 'Esta etapa tem perguntas essenciais. Mova-as antes de excluir.';
  end if;
  return old;
end $$;
create trigger form_sections_protect before delete on public.form_sections
  for each row execute function public.protect_sections();

-- ---------------------------------------------------------------------
-- Profissionais
-- ---------------------------------------------------------------------
create table public.professionals (
  id                  uuid primary key default gen_random_uuid(),
  user_id             uuid unique references auth.users(id) on delete set null,
  photo_path          text,                                              -- foto no bucket "fotos": <id>/perfil.jpg
  answers             jsonb not null default '{}'::jsonb,               -- camada A
  application_status  text not null default 'Pendente' check (application_status in ('Pendente','Aprovada','Recusada')),
  rejection_reason    text,
  available_now       boolean not null default true,
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now()
);
-- Colunas geradas para busca e filtros rápidos
alter table public.professionals
  add column full_name    text generated always as (answers->>'core_fullName') stored,
  add column neighborhood text generated always as (answers->>'core_neighborhood') stored;
create index professionals_status_idx on public.professionals (application_status);
create index professionals_answers_idx on public.professionals using gin (answers);

create table public.professional_internal (                            -- camada B
  professional_id      uuid primary key references public.professionals(id) on delete cascade,
  stage                text not null default 'Triagem' check (stage in ('Triagem','Entrevista','Referências','Validada','Disponível','Em processo','Contratada','Indisponível','Arquivada')),
  hidden               boolean not null default false,
  tags                 text[] not null default '{}',
  rating               int not null default 0 check (rating between 0 and 5),
  has_agency_badge     boolean not null default false,
  reference_checks     text[] not null default '{}',
  reference_summaries  text[] not null default '{}',
  updated_at           timestamptz not null default now()
);

create table public.internal_notes (                                   -- camada B
  id               uuid primary key default gen_random_uuid(),
  professional_id  uuid not null references public.professionals(id) on delete cascade,
  author_id        uuid references auth.users(id) on delete set null,
  author_name      text not null default '',
  text             text not null,
  created_at       timestamptz not null default now()
);

create table public.professional_documents (
  id               uuid primary key default gen_random_uuid(),
  professional_id  uuid not null references public.professionals(id) on delete cascade,
  type             text not null,
  file_path        text,          -- caminho no bucket privado "documentos"
  file_name        text,
  status           text not null default 'pendente' check (status in ('pendente','enviado','aprovado','recusado')),
  expires_at       date,
  note             text,
  created_at       timestamptz not null default now()
);

create or replace function public.my_professional_id() returns uuid
language sql stable security definer set search_path = public as $$
  select id from public.professionals where user_id = auth.uid();
$$;

-- ---------------------------------------------------------------------
-- Famílias e vagas
-- ---------------------------------------------------------------------
create table public.families (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid unique references auth.users(id) on delete set null,
  name          text not null,
  contact_name  text not null default '',
  email         text not null default '',
  phone         text not null default '',
  neighborhood  text not null default '',
  created_at    timestamptz not null default now()
);
create table public.family_internal (
  family_id  uuid primary key references public.families(id) on delete cascade,
  notes      text not null default ''
);

create or replace function public.my_family_id() returns uuid
language sql stable security definer set search_path = public as $$
  select id from public.families where user_id = auth.uid();
$$;

create table public.jobs (
  id                           uuid primary key default gen_random_uuid(),
  family_id                    uuid not null references public.families(id) on delete cascade,
  title                        text not null,
  category                     text not null,
  neighborhood                 text not null default '',
  regime                       text not null default '',
  schedule                     text not null default '',
  contract_type                text not null default 'CLT doméstica' check (contract_type in ('CLT doméstica','Diarista','Temporário')),
  salary_range                 text not null default '',
  description                  text not null default '',
  requirements                 text[] not null default '{}',
  nice_to_have                 text[] not null default '{}',
  status                       text not null default 'Aberta' check (status in ('Rascunho','Aberta','Pausada','Preenchida','Encerrada')),
  published_to_professionals   boolean not null default true,
  created_at                   timestamptz not null default now()
);
create table public.job_internal (
  job_id  uuid primary key references public.jobs(id) on delete cascade,
  notes   text not null default ''
);

create table public.job_candidates (
  id               uuid primary key default gen_random_uuid(),
  job_id           uuid not null references public.jobs(id) on delete cascade,
  professional_id  uuid not null references public.professionals(id) on delete cascade,
  stage            text not null default 'Sugerida' check (stage in ('Sugerida','Interessada','Triagem','Enviada à família','Entrevista','Diária-teste','Aprovada','Contratada','Descartada')),
  agency_reason    text not null default '',
  snapshot         jsonb,                                              -- camada C
  family_decision  text not null default 'Novo' check (family_decision in ('Novo','Visualizado','Favorito','Entrevista solicitada','Escolhida','Recusado')),
  family_comment   text not null default '',
  interview_at     timestamptz,
  updated_at       timestamptz not null default now(),
  unique (job_id, professional_id)
);

create table public.placements (
  id               uuid primary key default gen_random_uuid(),
  professional_id  uuid not null references public.professionals(id) on delete cascade,
  family_id        uuid not null references public.families(id) on delete cascade,
  job_id           uuid not null references public.jobs(id) on delete cascade,
  start_date       date not null default current_date,
  trial_days       int not null default 30,
  guarantee_days   int not null default 90,
  status           text not null default 'Ativa' check (status in ('Ativa','Encerrada','Reposição')),
  checkins         jsonb not null default '[{"day":7,"done":false,"note":""},{"day":30,"done":false,"note":""},{"day":90,"done":false,"note":""}]'::jsonb,
  created_at       timestamptz not null default now()
);

create table public.audit_log (
  id          bigint generated always as identity primary key,
  actor_id    uuid,
  actor_name  text not null default '',
  action      text not null,
  target      text not null default '',
  created_at  timestamptz not null default now()
);

create or replace function public.log_event(p_action text, p_target text) returns void
language plpgsql security definer set search_path = public as $$
begin
  insert into public.audit_log (actor_id, actor_name, action, target)
  values (auth.uid(), coalesce((select full_name from public.profiles where id = auth.uid()), ''), p_action, coalesce(p_target, ''));
end $$;

-- updated_at automático
create or replace function public.touch_updated_at() returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end $$;
create trigger professionals_touch before update on public.professionals for each row execute function public.touch_updated_at();
create trigger professional_internal_touch before update on public.professional_internal for each row execute function public.touch_updated_at();
create trigger job_candidates_touch before update on public.job_candidates for each row execute function public.touch_updated_at();

-- A profissional não pode mudar o próprio status de aprovação
create or replace function public.guard_professional_update() returns trigger
language plpgsql as $$
begin
  if not public.is_agency() then
    new.application_status := old.application_status;
    new.rejection_reason   := old.rejection_reason;
    new.user_id            := old.user_id;
  end if;
  return new;
end $$;
create trigger professionals_guard before update on public.professionals
  for each row execute function public.guard_professional_update();

-- =====================================================================
-- RLS
-- =====================================================================
alter table public.profiles               enable row level security;
alter table public.settings               enable row level security;
alter table public.agency_emails          enable row level security;
alter table public.form_sections          enable row level security;
alter table public.form_questions         enable row level security;
alter table public.professionals          enable row level security;
alter table public.professional_internal  enable row level security;
alter table public.internal_notes         enable row level security;
alter table public.professional_documents enable row level security;
alter table public.families               enable row level security;
alter table public.family_internal        enable row level security;
alter table public.jobs                   enable row level security;
alter table public.job_internal           enable row level security;
alter table public.job_candidates         enable row level security;
alter table public.placements             enable row level security;
alter table public.audit_log              enable row level security;

-- profiles
create policy "profile: ver o próprio" on public.profiles for select using (id = auth.uid() or public.is_agency());
create policy "profile: agência edita" on public.profiles for update using (public.is_agency());

-- settings e formulário: qualquer um lê (o formulário público precisa), só a agência altera
create policy "settings: leitura" on public.settings for select using (true);

create policy "settings: agência" on public.settings for update using (public.is_agency());
create policy "equipe: agência" on public.agency_emails for all using (public.is_agency()) with check (public.is_agency());
create policy "sections: leitura" on public.form_sections for select using (true);
create policy "sections: agência" on public.form_sections for all using (public.is_agency()) with check (public.is_agency());
create policy "questions: leitura" on public.form_questions for select using (true);
create policy "questions: agência" on public.form_questions for all using (public.is_agency()) with check (public.is_agency());

-- professionals (camada A): a própria e a agência. Família não lê.
create policy "prof: agência" on public.professionals for all using (public.is_agency()) with check (public.is_agency());
create policy "prof: ver a própria" on public.professionals for select using (user_id = auth.uid());
create policy "prof: editar a própria" on public.professionals for update using (user_id = auth.uid()) with check (user_id = auth.uid());

-- camada B: só agência
create policy "interno: agência" on public.professional_internal for all using (public.is_agency()) with check (public.is_agency());
create policy "notas: agência" on public.internal_notes for all using (public.is_agency()) with check (public.is_agency());
create policy "família interno: agência" on public.family_internal for all using (public.is_agency()) with check (public.is_agency());
create policy "vaga interno: agência" on public.job_internal for all using (public.is_agency()) with check (public.is_agency());

-- documentos: agência tudo; profissional vê e envia os próprios
create policy "docs: agência" on public.professional_documents for all using (public.is_agency()) with check (public.is_agency());
create policy "docs: ver os próprios" on public.professional_documents for select using (professional_id = public.my_professional_id());
create policy "docs: enviar os próprios" on public.professional_documents for update
  using (professional_id = public.my_professional_id() and status <> 'aprovado')
  with check (professional_id = public.my_professional_id() and status = 'enviado');

-- famílias
create policy "fam: agência" on public.families for all using (public.is_agency()) with check (public.is_agency());
create policy "fam: ver a própria" on public.families for select using (user_id = auth.uid());

-- vagas: agência tudo; família as suas; profissional as divulgadas e abertas
create policy "vagas: agência" on public.jobs for all using (public.is_agency()) with check (public.is_agency());
create policy "vagas: família" on public.jobs for select using (family_id = public.my_family_id());
create policy "vagas: profissional" on public.jobs for select using (
  public.my_professional_id() is not null and status = 'Aberta' and published_to_professionals);

-- candidatas: agência tudo; família só o que foi enviado para as vagas dela (escrita via função)
create policy "cand: agência" on public.job_candidates for all using (public.is_agency()) with check (public.is_agency());
create policy "cand: família" on public.job_candidates for select using (
  snapshot is not null and stage <> 'Descartada'
  and job_id in (select id from public.jobs where family_id = public.my_family_id()));

-- contratações: só agência
create policy "contratações: agência" on public.placements for all using (public.is_agency()) with check (public.is_agency());

-- auditoria: só agência lê; escrita via log_event()
create policy "audit: agência lê" on public.audit_log for select using (public.is_agency());

-- =====================================================================
-- Funções chamadas pelo app (regras que não podem ficar só no navegador)
-- =====================================================================

-- Envio do formulário pela profissional logada
create or replace function public.submit_application(p_answers jsonb) returns uuid
language plpgsql security definer set search_path = public as $$
declare
  s public.settings; v_id uuid; v_refs int;
begin
  if auth.uid() is null then raise exception 'É preciso estar logada'; end if;
  select * into s from public.settings where id = 1;
  if not s.applications_open then raise exception '%', s.closed_message; end if;
  if exists (select 1 from public.professionals where user_id = auth.uid()) then raise exception 'Você já tem um cadastro'; end if;

  insert into public.professionals (user_id, answers, application_status)
  values (auth.uid(), p_answers, case when s.auto_approve then 'Aprovada' else 'Pendente' end)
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

-- Profissional demonstra / retira interesse numa vaga
create or replace function public.express_interest(p_job uuid) returns void
language plpgsql security definer set search_path = public as $$
declare v_prof uuid := public.my_professional_id();
begin
  if v_prof is null then raise exception 'Sem cadastro'; end if;
  if not exists (select 1 from public.professionals where id = v_prof and application_status = 'Aprovada') then raise exception 'Cadastro ainda não aprovado'; end if;
  if not exists (select 1 from public.jobs where id = p_job and status = 'Aberta' and published_to_professionals) then raise exception 'Vaga indisponível'; end if;
  insert into public.job_candidates (job_id, professional_id, stage) values (p_job, v_prof, 'Interessada') on conflict do nothing;
  perform public.log_event('demonstrou interesse na vaga', (select title from public.jobs where id = p_job));
end $$;

create or replace function public.withdraw_interest(p_job uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  delete from public.job_candidates where job_id = p_job and professional_id = public.my_professional_id() and stage = 'Interessada';
end $$;

-- O que a profissional vê das próprias candidaturas (sem snapshot, motivo ou retorno da família)
create or replace function public.my_applications()
returns table (job_id uuid, stage text, updated_at timestamptz)
language sql stable security definer set search_path = public as $$
  select job_id, stage, updated_at from public.job_candidates where professional_id = public.my_professional_id();
$$;

-- Decisão da família sobre um perfil recebido
create or replace function public.family_decide(p_candidate uuid, p_decision text, p_comment text default null, p_interview timestamptz default null) returns void
language plpgsql security definer set search_path = public as $$
begin
  if p_decision not in ('Visualizado','Favorito','Entrevista solicitada','Escolhida','Recusado') then raise exception 'Decisão inválida'; end if;
  update public.job_candidates c
     set family_decision = p_decision,
         family_comment  = coalesce(p_comment, c.family_comment),
         interview_at    = coalesce(p_interview, c.interview_at)
   where c.id = p_candidate
     and c.snapshot is not null
     and c.job_id in (select id from public.jobs where family_id = public.my_family_id());
  if not found then raise exception 'Perfil não encontrado'; end if;
  perform public.log_event('família marcou "' || p_decision || '"', (select snapshot->>'displayName' from public.job_candidates where id = p_candidate));
end $$;

-- Agência define o papel de um usuário (ex.: dar acesso de agência à equipe, ou vincular família)
create or replace function public.set_user_role(p_user uuid, p_role text, p_family uuid default null) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_agency() then raise exception 'Somente a agência'; end if;
  update public.profiles set role = p_role where id = p_user;
  if p_role = 'family' and p_family is not null then update public.families set user_id = p_user where id = p_family; end if;
  perform public.log_event('alterou acesso de usuário para ' || p_role, p_user::text);
end $$;

-- Registro manual de auditoria pela agência (as outras funções registram sozinhas)
create or replace function public.agency_log(p_action text, p_target text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_agency() then raise exception 'Somente a agência'; end if;
  perform public.log_event(p_action, p_target);
end $$;

-- Permissões das funções
revoke execute on function public.submit_application(jsonb), public.express_interest(uuid), public.withdraw_interest(uuid),
  public.my_applications(), public.family_decide(uuid, text, text, timestamptz),
  public.set_user_role(uuid, text, uuid), public.log_event(text, text), public.agency_log(text, text) from public, anon, authenticated;
grant execute on function public.submit_application(jsonb), public.express_interest(uuid), public.withdraw_interest(uuid),
  public.my_applications(), public.family_decide(uuid, text, text, timestamptz),
  public.set_user_role(uuid, text, uuid), public.agency_log(text, text) to authenticated;
