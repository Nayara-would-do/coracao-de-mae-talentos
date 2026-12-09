-- Ajustes apontados pelo verificador de segurança do Supabase
alter function public.protect_core_questions() set search_path = public;
alter function public.protect_sections() set search_path = public;
alter function public.touch_updated_at() set search_path = public;
alter function public.guard_professional_update() set search_path = public;
revoke execute on function public.handle_new_user() from public, anon, authenticated;
-- is_agency(), my_professional_id() e my_family_id() continuam executáveis de propósito:
-- as regras de RLS dependem delas e elas só dizem algo sobre o próprio usuário logado.
