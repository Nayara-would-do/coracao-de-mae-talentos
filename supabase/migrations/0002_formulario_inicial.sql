-- Formulário inicial (o mesmo da demonstração). A Suelen pode mudar tudo depois pela tela "Formulário".

update public.settings set agency_name = 'Agência Coração de Mãe', whatsapp = '(21) 99999-0000',
  closed_message = 'As inscrições estão fechadas no momento. Acompanhe nosso Instagram para saber quando abrirmos novamente.',
  tags = array['Top', 'Recém-nascido', 'Viaja', 'Casa grande', 'Gestão de equipe', 'Noturno', 'Folguista', 'Cozinha', 'Enfermagem', 'Gêmeos', 'Pedagoga']::text[],
  document_types = array['RG e CPF', 'Comprovante de residência', 'Antecedentes criminais', 'Certificado de curso', 'Carteira de vacinação']::text[]
where id = 1;

insert into public.form_sections (id, title, description, "order", hidden) values
  ('sec_basicos', 'Dados básicos', 'Seus dados de contato ficam só com a agência.', 1, false),
  ('sec_perfil', 'Perfil e áreas de atuação', 'Conte em que você trabalha e o que sabe fazer.', 2, false),
  ('sec_experiencias', 'Experiências', 'Comece pelo trabalho mais recente.', 3, false),
  ('sec_cursos', 'Cursos e certificações', '', 4, false),
  ('sec_disponibilidade', 'Disponibilidade', 'Como e quando você pode trabalhar.', 5, false),
  ('sec_operacional', 'Informações complementares', '', 6, false),
  ('sec_referencias', 'Referências', 'A agência entra em contato com cuidado e discrição.', 7, false),
  ('sec_preferencias', 'Pretensão e preferências', '', 8, false);

insert into public.form_questions (id, section_id, label, help, type, options, required, hidden, show_to_family, "order", core) values
  ('core_fullName', 'sec_basicos', 'Nome completo', '', 'short_text', array[]::text[], true, false, false, 1, 'fullName'),
  ('core_birthDate', 'sec_basicos', 'Data de nascimento', 'A família vê só a idade.', 'date', array[]::text[], true, false, true, 2, 'birthDate'),
  ('core_phone', 'sec_basicos', 'WhatsApp', '', 'phone', array[]::text[], true, false, false, 3, 'phone'),
  ('core_email', 'sec_basicos', 'E-mail', '', 'email', array[]::text[], false, false, false, 4, 'email'),
  ('core_city', 'sec_basicos', 'Cidade', '', 'short_text', array[]::text[], true, false, true, 5, 'city'),
  ('core_neighborhood', 'sec_basicos', 'Bairro onde mora', '', 'short_text', array[]::text[], true, false, true, 6, 'neighborhood'),
  ('core_categories', 'sec_perfil', 'Em quais funções você trabalha?', 'Pode marcar mais de uma.', 'multiple_choice', array['Babá', 'Babá de recém-nascido', 'Folguista', 'Doméstica', 'Cozinheira', 'Governanta', 'Arrumadeira/Passadeira', 'Cuidadora de idosos', 'Motorista particular', 'Caseiro']::text[], true, false, true, 7, 'categories'),
  ('core_yearsExperience', 'sec_perfil', 'Quantos anos de experiência você tem?', '', 'number', array[]::text[], true, false, true, 8, 'yearsExperience'),
  ('core_summary', 'sec_perfil', 'Conte um pouco sobre você e seu jeito de trabalhar', 'É o seu cartão de visita para as famílias.', 'long_text', array[]::text[], true, false, true, 9, 'summary'),
  ('q_10', 'sec_perfil', 'Tem experiência com recém-nascidos?', '', 'yes_no', array[]::text[], false, false, true, 11, null),
  ('q_12', 'sec_perfil', 'Quais atividades você domina?', '', 'multiple_choice', array['Cozinha do dia a dia', 'Cozinha elaborada', 'Lavanderia', 'Passar roupa', 'Organização', 'Gestão de equipe', 'Cuidados com pets', 'Introdução alimentar']::text[], false, false, true, 13, null),
  ('core_experiences', 'sec_experiencias', 'Experiências profissionais', 'Não coloque o nome completo da família, só a referência (ex.: "Família no Leblon").', 'experiences', array[]::text[], true, false, true, 14, 'experiences'),
  ('core_courses', 'sec_cursos', 'Cursos', '', 'courses', array[]::text[], false, false, true, 15, 'courses'),
  ('q_16', 'sec_cursos', 'Tem curso de primeiros socorros?', '', 'yes_no', array[]::text[], false, false, true, 17, null),
  ('core_regime', 'sec_disponibilidade', 'Regime de trabalho', '', 'single_choice', array['Integral', 'Meio período', 'Folguista', 'Diarista', 'Noturno']::text[], true, false, true, 18, 'regime'),
  ('core_sleepOver', 'sec_disponibilidade', 'Aceita dormir no emprego?', '', 'single_choice', array['Sim', 'Não', 'Eventualmente']::text[], true, false, true, 19, 'sleepOver'),
  ('core_travel', 'sec_disponibilidade', 'Pode viajar com a família?', '', 'yes_no', array[]::text[], true, false, true, 20, 'travel'),
  ('core_availableFrom', 'sec_disponibilidade', 'Quando pode começar?', '', 'dropdown', array['Imediatamente', 'Em 15 dias', 'Em 30 dias', 'A combinar']::text[], true, false, true, 21, 'availableFrom'),
  ('q_22', 'sec_disponibilidade', 'Regiões onde aceita trabalhar', '', 'multiple_choice', array['Zona Sul', 'Barra e Recreio', 'Zona Norte', 'Centro', 'Zona Oeste', 'Niterói', 'Baixada Fluminense']::text[], false, false, false, 23, null),
  ('q_24', 'sec_operacional', 'Tem passaporte válido?', '', 'yes_no', array[]::text[], false, false, true, 25, null),
  ('q_26', 'sec_operacional', 'Manequim', '', 'dropdown', array['PP', 'P', 'M', 'G', 'GG', 'XG']::text[], false, false, false, 27, null),
  ('q_28', 'sec_operacional', 'Número do calçado', '', 'number', array[]::text[], false, false, false, 29, null),
  ('q_30', 'sec_operacional', 'Tem carteira de motorista?', '', 'dropdown', array['Não', 'A', 'B', 'AB', 'D']::text[], false, false, false, 31, null),
  ('q_32', 'sec_operacional', 'É fumante?', '', 'yes_no', array[]::text[], false, false, false, 33, null),
  ('core_references', 'sec_referencias', 'Referências profissionais', 'Pelo menos 2 ex-empregadores. O telefone nunca é mostrado às famílias.', 'references', array[]::text[], true, false, false, 34, 'references'),
  ('core_salaryExpectation', 'sec_preferencias', 'Pretensão salarial', 'Ex.: R$ 3.500 a R$ 4.000', 'short_text', array[]::text[], false, false, false, 35, 'salaryExpectation'),
  ('q_36', 'sec_preferencias', 'Como conheceu a Coração de Mãe?', '', 'dropdown', array['Instagram', 'Indicação', 'Google', 'WhatsApp', 'Outro']::text[], false, false, false, 37, null);
