-- Formulário conforme a ficha que a Suelen usa no WhatsApp.
-- Nada é apagado: as perguntas que não estão na ficha ficam ocultas (a Suelen continua vendo e pode mostrar de novo).

-- Disponibilidade passa a aceitar mais de uma opção (pergunta essencial: libera a trava só nesta mudança)
alter table public.form_questions disable trigger form_questions_protect;
update public.form_questions set type = 'multiple_choice', label = 'Disponibilidade', help = 'Pode marcar mais de uma.',
  options = array['Mensalista dormindo', 'Mensalista ir e vir', 'Folguista', 'Diarista']::text[]
where id = 'core_regime';
alter table public.form_questions enable trigger form_questions_protect;
update public.professionals set answers = jsonb_set(answers, '{core_regime}', jsonb_build_array(answers->'core_regime'))
where jsonb_typeof(answers->'core_regime') = 'string';

-- Etapas
update public.form_sections set title = 'Dados pessoais', description = 'Seus dados de contato e documentos ficam só com a agência. Na foto de perfil, use uma foto de rosto com blusa branca.', "order" = 1, hidden = false where id = 'sec_basicos';
update public.form_sections set title = 'Profissional', description = '', "order" = 2, hidden = false where id = 'sec_perfil';
update public.form_sections set title = 'Formação', description = '', "order" = 3, hidden = false where id = 'sec_cursos';
update public.form_sections set title = 'Disponibilidade', description = '', "order" = 4, hidden = false where id = 'sec_disponibilidade';
update public.form_sections set title = 'Referências', description = 'Até 4 trabalhos anteriores. A agência entra em contato com cuidado e discrição, e o telefone nunca é mostrado às famílias.', "order" = 5, hidden = false where id = 'sec_referencias';
update public.form_sections set title = 'Sobre você', description = '', "order" = 6, hidden = false where id = 'sec_preferencias';
update public.form_sections set "order" = 7, hidden = true where id = 'sec_experiencias';
update public.form_sections set "order" = 8, hidden = true where id = 'sec_operacional';

-- Perguntas que já existiam e continuam (texto, etapa e ordem da ficha)
update public.form_questions q set section_id = v.sec, label = v.label, help = v.help, "order" = v.ord, required = v.req, hidden = false
from (values
  ('core_fullName',        'sec_basicos',         'Nome completo',                         '',                                             1,  true),
  ('core_phone',           'sec_basicos',         'WhatsApp',                              '',                                             2,  true),
  ('core_birthDate',       'sec_basicos',         'Data de nascimento',                    'A família vê só a idade.',                     5,  true),
  ('core_neighborhood',    'sec_basicos',         'Bairro',                                '',                                             8,  true),
  ('core_city',            'sec_basicos',         'Cidade',                                '',                                             9,  true),
  ('q_32',                 'sec_basicos',         'Fuma?',                                 '',                                             10, true),
  ('q_26',                 'sec_basicos',         'Manequim (blusa)',                      '',                                             12, false),
  ('q_28',                 'sec_basicos',         'Número do calçado',                     '',                                             14, false),
  ('core_categories',      'sec_perfil',          'Função desejada',                       'Pode marcar mais de uma.',                     2,  true),
  ('core_yearsExperience', 'sec_perfil',          'Quantos anos de experiência você tem?', '',                                             3,  true),
  ('q_24',                 'sec_perfil',          'Tem passaporte?',                       '',                                             4,  true),
  ('core_travel',          'sec_perfil',          'Disponível para viagens?',              '',                                             6,  true),
  ('core_courses',         'sec_cursos',          'Cursos',                                '',                                             2,  false),
  ('core_regime',          'sec_disponibilidade', 'Disponibilidade',                       'Pode marcar mais de uma.',                     1,  true),
  ('core_references',      'sec_referencias',     'Referências',                           'De 2 a 4 referências. O telefone nunca é mostrado às famílias.', 1, true),
  ('core_summary',         'sec_preferencias',    'Em um breve relato, fale sobre você',   'É o seu cartão de visita para as famílias.',   1,  true)
) as v(id, sec, label, help, ord, req)
where q.id = v.id;

-- Perguntas novas da ficha
insert into public.form_questions (id, section_id, label, help, type, options, required, hidden, show_to_family, "order") values
  ('q_endereco',    'sec_basicos', 'Endereço',                          'Rua, número e complemento.',          'short_text', array[]::text[], true,  false, false, 3),
  ('q_cpf',         'sec_basicos', 'CPF',                               '',                                    'short_text', array[]::text[], true,  false, false, 4),
  ('q_estadocivil', 'sec_basicos', 'Estado civil',                      '',                                    'dropdown',   array['Solteira', 'Casada', 'União estável', 'Divorciada', 'Viúva']::text[], true, false, false, 6),
  ('q_filhos',      'sec_basicos', 'Tem filhos? Se sim, qual a idade?', 'Ex.: Sim, 8 e 12 anos. Ou: Não.',     'short_text', array[]::text[], true,  false, false, 7),
  ('q_bebe',        'sec_basicos', 'Bebe?',                             '',                                    'yes_no',     array[]::text[], true,  false, false, 11),
  ('q_calca',       'sec_basicos', 'Manequim (calça)',                  'Ex.: 40',                             'short_text', array[]::text[], false, false, false, 13),
  ('q_profissao',   'sec_perfil',  'Profissão',                         '',                                    'short_text', array[]::text[], true,  false, false, 1),
  ('q_visto',       'sec_perfil',  'Tem visto?',                        'Ex.: visto americano.',               'yes_no',     array[]::text[], true,  false, true,  5),
  ('q_animais',     'sec_perfil',  'Gosta de animais?',                 '',                                    'yes_no',     array[]::text[], true,  false, true,  7),
  ('q_escolaridade','sec_cursos',  'Escolaridade',                      '',                                    'dropdown',   array['Fundamental incompleto', 'Fundamental completo', 'Médio incompleto', 'Médio completo', 'Técnico', 'Superior incompleto', 'Superior completo']::text[], true, false, true, 1)
on conflict (id) do nothing;

-- O que não está na ficha fica oculto (não obrigatório)
update public.form_questions set hidden = true, required = false
where id in ('core_email', 'core_experiences', 'core_sleepOver', 'core_availableFrom', 'core_salaryExpectation',
             'q_10', 'q_12', 'q_16', 'q_22', 'q_30', 'q_36');

-- Documentos da ficha; todos são pedidos a quem se inscreve
update public.settings set document_types = array['Carta de recomendação', 'Carteira de trabalho', 'Comprovante de residência', 'Antecedentes criminais']::text[] where id = 1;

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
  select v_id, t from unnest(s.document_types) t;

  update public.profiles set full_name = coalesce(p_answers->>'core_fullName', '') where id = auth.uid();
  perform public.log_event('enviou inscrição', coalesce(p_answers->>'core_fullName', ''));
  return v_id;
end $$;
