-- Neste projeto o Supabase não dá SELECT/INSERT/UPDATE/DELETE automático aos papéis da API.
-- As regras de RLS continuam decidindo quais linhas cada pessoa vê e altera.
revoke truncate, trigger, references on all tables in schema public from anon, authenticated;

-- Visitante (formulário público): só lê configurações e o formulário
grant select on public.settings, public.form_sections, public.form_questions to anon;

-- Usuário logado: operações normais; o RLS filtra por agência, profissional ou família
grant select, insert, update, delete on
  public.profiles, public.settings, public.agency_emails, public.form_sections, public.form_questions,
  public.professionals, public.professional_internal, public.internal_notes, public.professional_documents,
  public.families, public.family_internal, public.jobs, public.job_internal, public.job_candidates,
  public.placements
to authenticated;
-- Auditoria: só leitura (a escrita é feita pelas funções do banco)
grant select on public.audit_log to authenticated;
