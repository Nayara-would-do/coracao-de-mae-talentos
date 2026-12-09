// Dados fictícios para o modo demonstração. Nada aqui é de pessoa real.
import type {
  Answers, AuditEvent, DB, Experience, Family, FamilyMessage, FormQuestion, FormSection, Job, JobCandidate,
  Placement, Professional, ProfileStage, Reference, Course, ApplicationStatus,
} from '@/types';

export const DB_VERSION = 4;

export const CATEGORY_OPTIONS = [
  'Babá', 'Babá de recém-nascido', 'Folguista', 'Doméstica', 'Cozinheira', 'Governanta',
  'Arrumadeira/Passadeira', 'Cuidadora de idosos', 'Motorista particular', 'Caseiro',
];

const sections: FormSection[] = [
  { id: 'sec_basicos', title: 'Dados básicos', description: 'Seus dados de contato ficam só com a agência.', order: 1, hidden: false },
  { id: 'sec_perfil', title: 'Perfil e áreas de atuação', description: 'Conte em que você trabalha e o que sabe fazer.', order: 2, hidden: false },
  { id: 'sec_experiencias', title: 'Experiências', description: 'Comece pelo trabalho mais recente.', order: 3, hidden: false },
  { id: 'sec_cursos', title: 'Cursos e certificações', description: '', order: 4, hidden: false },
  { id: 'sec_disponibilidade', title: 'Disponibilidade', description: 'Como e quando você pode trabalhar.', order: 5, hidden: false },
  { id: 'sec_operacional', title: 'Informações complementares', description: '', order: 6, hidden: false },
  { id: 'sec_referencias', title: 'Referências', description: 'A agência entra em contato com cuidado e discrição.', order: 7, hidden: false },
  { id: 'sec_preferencias', title: 'Pretensão e preferências', description: '', order: 8, hidden: false },
];

let qOrder = 0;
const q = (sectionId: string, partial: Partial<FormQuestion> & Pick<FormQuestion, 'label' | 'type'>): FormQuestion => ({
  id: partial.core ? `core_${partial.core}` : `q_${++qOrder}`,
  sectionId,
  help: '',
  options: [],
  required: false,
  hidden: false,
  showToFamily: false,
  order: ++qOrder,
  ...partial,
});

const questions: FormQuestion[] = [
  q('sec_basicos', { core: 'fullName', label: 'Nome completo', type: 'short_text', required: true }),
  q('sec_basicos', { core: 'birthDate', label: 'Data de nascimento', type: 'date', required: true, showToFamily: true, help: 'A família vê só a idade.' }),
  q('sec_basicos', { core: 'phone', label: 'WhatsApp', type: 'phone', required: true }),
  q('sec_basicos', { core: 'email', label: 'E-mail', type: 'email', required: false }),
  q('sec_basicos', { core: 'city', label: 'Cidade', type: 'short_text', required: true, showToFamily: true }),
  q('sec_basicos', { core: 'neighborhood', label: 'Bairro onde mora', type: 'short_text', required: true, showToFamily: true }),

  q('sec_perfil', { core: 'categories', label: 'Em quais funções você trabalha?', type: 'multiple_choice', options: CATEGORY_OPTIONS, required: true, showToFamily: true, help: 'Pode marcar mais de uma.' }),
  q('sec_perfil', { core: 'yearsExperience', label: 'Quantos anos de experiência você tem?', type: 'number', required: true, showToFamily: true }),
  q('sec_perfil', { core: 'summary', label: 'Conte um pouco sobre você e seu jeito de trabalhar', type: 'long_text', required: true, showToFamily: true, help: 'É o seu cartão de visita para as famílias.' }),
  q('sec_perfil', { label: 'Tem experiência com recém-nascidos?', type: 'yes_no', showToFamily: true }),
  q('sec_perfil', { label: 'Quais atividades você domina?', type: 'multiple_choice', options: ['Cozinha do dia a dia', 'Cozinha elaborada', 'Lavanderia', 'Passar roupa', 'Organização', 'Gestão de equipe', 'Cuidados com pets', 'Introdução alimentar'], showToFamily: true }),

  q('sec_experiencias', { core: 'experiences', label: 'Experiências profissionais', type: 'experiences', required: true, showToFamily: true, help: 'Não coloque o nome completo da família, só a referência (ex.: "Família no Leblon").' }),

  q('sec_cursos', { core: 'courses', label: 'Cursos', type: 'courses', showToFamily: true }),
  q('sec_cursos', { label: 'Tem curso de primeiros socorros?', type: 'yes_no', showToFamily: true }),

  q('sec_disponibilidade', { core: 'regime', label: 'Regime de trabalho', type: 'single_choice', options: ['Integral', 'Meio período', 'Folguista', 'Diarista', 'Noturno'], required: true, showToFamily: true }),
  q('sec_disponibilidade', { core: 'sleepOver', label: 'Aceita dormir no emprego?', type: 'single_choice', options: ['Sim', 'Não', 'Eventualmente'], required: true, showToFamily: true }),
  q('sec_disponibilidade', { core: 'travel', label: 'Pode viajar com a família?', type: 'yes_no', required: true, showToFamily: true }),
  q('sec_disponibilidade', { core: 'availableFrom', label: 'Quando pode começar?', type: 'dropdown', options: ['Imediatamente', 'Em 15 dias', 'Em 30 dias', 'A combinar'], required: true, showToFamily: true }),
  q('sec_disponibilidade', { label: 'Regiões onde aceita trabalhar', type: 'multiple_choice', options: ['Zona Sul', 'Barra e Recreio', 'Zona Norte', 'Centro', 'Zona Oeste', 'Niterói', 'Baixada Fluminense'] }),

  q('sec_operacional', { label: 'Tem passaporte válido?', type: 'yes_no', showToFamily: true }),
  q('sec_operacional', { label: 'Manequim', type: 'dropdown', options: ['PP', 'P', 'M', 'G', 'GG', 'XG'] }),
  q('sec_operacional', { label: 'Número do calçado', type: 'number' }),
  q('sec_operacional', { label: 'Tem carteira de motorista?', type: 'dropdown', options: ['Não', 'A', 'B', 'AB', 'D'] }),
  q('sec_operacional', { label: 'É fumante?', type: 'yes_no' }),

  q('sec_referencias', { core: 'references', label: 'Referências profissionais', type: 'references', required: true, help: 'Pelo menos 2 ex-empregadores. O telefone nunca é mostrado às famílias.' }),

  q('sec_preferencias', { core: 'salaryExpectation', label: 'Pretensão salarial', type: 'short_text', help: 'Ex.: R$ 3.500 a R$ 4.000' }),
  q('sec_preferencias', { label: 'Como conheceu a Coração de Mãe?', type: 'dropdown', options: ['Instagram', 'Indicação', 'Google', 'WhatsApp', 'Outro'] }),
];

/* ---------- Profissionais ---------- */

const exp = (employer: string, role: string, period: string, description: string, childrenAges = ''): Experience => ({ employer, role, period, description, childrenAges });
const ref = (name: string, relationship: string, phone: string): Reference => ({ name, relationship, phone });
const course = (name: string, institution: string, year: string): Course => ({ name, institution, year });

const findQ = (label: string) => questions.find((x) => x.label === label)!.id;
const Q = {
  newborn: findQ('Tem experiência com recém-nascidos?'),
  skills: findQ('Quais atividades você domina?'),
  firstAid: findQ('Tem curso de primeiros socorros?'),
  regions: findQ('Regiões onde aceita trabalhar'),
  passport: findQ('Tem passaporte válido?'),
  size: findQ('Manequim'),
  shoe: findQ('Número do calçado'),
  cnh: findQ('Tem carteira de motorista?'),
  smoker: findQ('É fumante?'),
  source: findQ('Como conheceu a Coração de Mãe?'),
};

interface P {
  id: string; name: string; birth: string; phone: string; city?: string; hood: string; cats: string[]; years: number; summary: string;
  newborn?: boolean; skills?: string[]; exps: Experience[]; courses?: Course[]; firstAid?: boolean; regime: string; sleep: string; travel: boolean;
  from: string; regions: string[]; passport?: boolean; size?: string; shoe?: number; cnh?: string; refs: Reference[]; salary: string; source?: string;
  status: ApplicationStatus; stage: ProfileStage; available: boolean; tags?: string[]; rating?: number; badge?: boolean; hidden?: boolean;
  checks?: Professional['referenceChecks']; notes?: string[]; created: string; updated: string; rejection?: string;
}

const mk = (p: P): Professional => {
  const answers: Answers = {
    core_fullName: p.name, core_birthDate: p.birth, core_phone: p.phone, core_email: `${p.name.split(' ')[0].toLowerCase()}@exemplo.com`,
    core_city: p.city ?? 'Rio de Janeiro', core_neighborhood: p.hood, core_categories: p.cats, core_yearsExperience: p.years, core_summary: p.summary,
    [Q.newborn]: p.newborn ?? false, [Q.skills]: p.skills ?? [], core_experiences: p.exps, core_courses: p.courses ?? [], [Q.firstAid]: p.firstAid ?? false,
    core_regime: p.regime, core_sleepOver: p.sleep, core_travel: p.travel, core_availableFrom: p.from, [Q.regions]: p.regions,
    [Q.passport]: p.passport ?? false, [Q.size]: p.size ?? 'M', [Q.shoe]: p.shoe ?? 37, [Q.cnh]: p.cnh ?? 'Não', [Q.smoker]: false,
    core_references: p.refs, core_salaryExpectation: p.salary, [Q.source]: p.source ?? 'Instagram',
  };
  return {
    id: p.id, answers, applicationStatus: p.status, rejectionReason: p.rejection, stage: p.stage, hidden: p.hidden ?? false, availableNow: p.available,
    tags: p.tags ?? [], rating: p.rating ?? 0, hasAgencyBadge: p.badge ?? false,
    internalNotes: (p.notes ?? []).map((text, i) => ({ id: `${p.id}-n${i}`, author: 'Suelen', createdAt: p.updated, text })),
    referenceChecks: p.checks ?? p.refs.map(() => 'pendente'), referenceSummaries: p.refs.map(() => ''),
    documents: [
      { id: `${p.id}-d1`, type: 'RG e CPF', status: p.status === 'Aprovada' ? 'aprovado' : 'enviado', fileName: 'documento.pdf' },
      { id: `${p.id}-d2`, type: 'Comprovante de residência', status: p.status === 'Aprovada' ? 'aprovado' : 'pendente' },
      { id: `${p.id}-d3`, type: 'Antecedentes criminais', status: p.status === 'Aprovada' ? 'aprovado' : 'pendente', expiresAt: p.status === 'Aprovada' ? '2027-03-15' : undefined },
    ],
    createdAt: p.created, updatedAt: p.updated,
  };
};

const professionals: Professional[] = [
  mk({ id: 'p-001', name: 'Ana Paula Ribeiro', birth: '1987-04-12', phone: '(21) 98811-2040', hood: 'Barra da Tijuca', cats: ['Babá', 'Babá de recém-nascido'], years: 12,
    summary: 'Babá carinhosa e organizada, com experiência em rotina de recém-nascidos, sono e introdução alimentar. Gosto de trabalhar junto com a família.',
    newborn: true, skills: ['Introdução alimentar', 'Organização', 'Cozinha do dia a dia'], firstAid: true, regime: 'Integral', sleep: 'Eventualmente', travel: true, from: 'Imediatamente',
    regions: ['Barra e Recreio', 'Zona Sul'], passport: true, refs: [ref('Mariana S.', 'Ex-empregadora', '(21) 99999-0001'), ref('Carla T.', 'Ex-empregadora', '(21) 99999-0002')],
    exps: [exp('Família em Ipanema', 'Babá de recém-nascido', '2022 a 2025', 'Cuidado integral do bebê desde a maternidade, rotina de sono e amamentação.', '0 a 2 anos'), exp('Família na Barra', 'Babá', '2018 a 2022', 'Duas crianças, levar à escola, atividades e organização do quarto.', '3 e 6 anos')],
    courses: [course('Cuidados com recém-nascidos', 'Coração de Mãe', '2024'), course('Primeiros socorros pediátricos', 'Cruz Vermelha', '2023')],
    salary: 'R$ 4.800 a R$ 5.500', status: 'Aprovada', stage: 'Disponível', available: true, tags: ['Recém-nascido', 'Viaja', 'Top'], rating: 5, badge: true, checks: ['validada', 'validada'],
    notes: ['Excelente comunicação na entrevista. Perfil muito alinhado a famílias com bebê.'], created: '2025-03-10', updated: '2026-11-26' }),
  mk({ id: 'p-002', name: 'Beatriz Cristina de Souza', birth: '1979-09-08', phone: '(21) 98744-5118', hood: 'Leblon', cats: ['Governanta', 'Doméstica', 'Cozinheira'], years: 18,
    summary: 'Governanta discreta, com domínio de rotinas de casas grandes, compras, fornecedores e coordenação de equipe.',
    skills: ['Gestão de equipe', 'Cozinha elaborada', 'Lavanderia', 'Organização'], regime: 'Integral', sleep: 'Não', travel: false, from: 'Em 30 dias', regions: ['Zona Sul'],
    refs: [ref('Helena M.', 'Ex-empregadora', '(21) 99999-0003'), ref('Roberto F.', 'Ex-empregador', '(21) 99999-0004')],
    exps: [exp('Residência no Leblon', 'Governanta', '2015 a 2026', 'Gestão da casa e de equipe de quatro pessoas, compras e agenda da família.')],
    courses: [course('Gestão do lar', 'Coração de Mãe', '2022')], salary: 'R$ 6.500', status: 'Aprovada', stage: 'Em processo', available: false, tags: ['Casa grande', 'Gestão de equipe'], rating: 5, badge: true, checks: ['validada', 'validada'],
    notes: ['Muito reservada, prefere casas com rotina bem definida.'], created: '2024-08-02', updated: '2026-12-01' }),
  mk({ id: 'p-003', name: 'Daniela Alves Moreira', birth: '1983-01-21', phone: '(21) 97701-3344', hood: 'Botafogo', cats: ['Cuidadora de idosos'], years: 9,
    summary: 'Cuidadora com técnico de enfermagem, experiência com idosos com Alzheimer e mobilidade reduzida.',
    skills: ['Cozinha do dia a dia', 'Organização'], firstAid: true, regime: 'Noturno', sleep: 'Sim', travel: false, from: 'Em 15 dias', regions: ['Zona Sul', 'Centro'],
    refs: [ref('Fernanda L.', 'Filha de paciente', '(21) 99999-0005'), ref('Clínica Bem Viver', 'Ex-empregador', '(21) 99999-0006')],
    exps: [exp('Família em Laranjeiras', 'Cuidadora', '2020 a 2025', 'Acompanhamento noturno de idosa de 88 anos, medicação e higiene.')],
    courses: [course('Técnico de enfermagem', 'Senac', '2014')], salary: 'R$ 4.200', status: 'Aprovada', stage: 'Disponível', available: true, tags: ['Noturno', 'Enfermagem'], rating: 4, checks: ['validada', 'pendente'],
    created: '2025-06-14', updated: '2026-11-18' }),
  mk({ id: 'p-004', name: 'Juliana Ferreira Lima', birth: '1995-07-30', phone: '(21) 96620-1188', hood: 'Tijuca', cats: ['Babá', 'Folguista'], years: 5,
    summary: 'Babá jovem e animada, gosto de atividades ao ar livre, leitura e brincadeiras educativas.',
    skills: ['Organização', 'Cuidados com pets'], regime: 'Folguista', sleep: 'Eventualmente', travel: true, from: 'Imediatamente', regions: ['Zona Norte', 'Zona Sul', 'Centro'],
    refs: [ref('Patrícia R.', 'Ex-empregadora', '(21) 99999-0007'), ref('Luciana P.', 'Ex-empregadora', '(21) 99999-0008')],
    exps: [exp('Família na Tijuca', 'Babá folguista', '2021 a 2026', 'Fins de semana com duas crianças.', '4 e 7 anos')],
    salary: 'R$ 250 a diária', status: 'Aprovada', stage: 'Disponível', available: true, tags: ['Folguista', 'Viaja'], rating: 4, checks: ['validada', 'validada'], created: '2025-11-03', updated: '2026-11-29' }),
  mk({ id: 'p-005', name: 'Marlene dos Santos Costa', birth: '1972-03-05', phone: '(21) 98123-4455', hood: 'Méier', cats: ['Doméstica', 'Cozinheira', 'Arrumadeira/Passadeira'], years: 22,
    summary: 'Doméstica experiente, cozinha caseira muito elogiada, cuidadosa com roupas e organização.',
    skills: ['Cozinha do dia a dia', 'Cozinha elaborada', 'Passar roupa', 'Lavanderia'], regime: 'Diarista', sleep: 'Não', travel: false, from: 'Imediatamente', regions: ['Zona Norte', 'Centro'],
    refs: [ref('Sônia A.', 'Ex-empregadora', '(21) 99999-0009'), ref('Marcos V.', 'Ex-empregador', '(21) 99999-0010')],
    exps: [exp('Família na Tijuca', 'Doméstica', '2010 a 2024', 'Limpeza, cozinha e roupas para família de cinco pessoas.')],
    salary: 'R$ 220 a diária', status: 'Aprovada', stage: 'Contratada', available: false, tags: ['Cozinha'], rating: 4, checks: ['validada', 'validada'], created: '2024-02-20', updated: '2026-11-20' }),
  mk({ id: 'p-006', name: 'Renata Oliveira Prado', birth: '1990-11-17', phone: '(21) 99410-7788', hood: 'Recreio dos Bandeirantes', cats: ['Babá', 'Babá de recém-nascido'], years: 8,
    summary: 'Babá com experiência em gêmeos e rotina de amamentação. Calma e paciente.',
    newborn: true, skills: ['Introdução alimentar', 'Organização'], firstAid: true, regime: 'Integral', sleep: 'Sim', travel: true, from: 'Em 15 dias', regions: ['Barra e Recreio', 'Zona Oeste'],
    passport: true, refs: [ref('Tatiana G.', 'Ex-empregadora', '(21) 99999-0011'), ref('Bruna K.', 'Ex-empregadora', '(21) 99999-0012')],
    exps: [exp('Família no Recreio', 'Babá de gêmeos', '2021 a 2026', 'Gêmeos desde o nascimento até 3 anos.', '0 a 3 anos')],
    courses: [course('Cuidados com recém-nascidos', 'Coração de Mãe', '2023')], salary: 'R$ 5.000', status: 'Aprovada', stage: 'Em processo', available: true, tags: ['Recém-nascido', 'Gêmeos'], rating: 5, badge: true, checks: ['validada', 'validada'],
    created: '2025-01-22', updated: '2026-12-03' }),
  mk({ id: 'p-007', name: 'Cláudia Mendes Rocha', birth: '1985-06-02', phone: '(21) 97345-9911', hood: 'Copacabana', cats: ['Governanta', 'Arrumadeira/Passadeira'], years: 14,
    summary: 'Arrumadeira e governanta, experiência em hotel cinco estrelas e residências.',
    skills: ['Organização', 'Passar roupa', 'Lavanderia', 'Gestão de equipe'], regime: 'Integral', sleep: 'Não', travel: true, from: 'A combinar', regions: ['Zona Sul'],
    refs: [ref('Hotel Atlântico', 'Ex-empregador', '(21) 99999-0013'), ref('Vera N.', 'Ex-empregadora', '(21) 99999-0014')],
    exps: [exp('Hotel em Copacabana', 'Governanta de andar', '2012 a 2019', 'Coordenação de camareiras.'), exp('Residência em Ipanema', 'Arrumadeira', '2019 a 2026', 'Cuidado com roupas finas e organização.')],
    salary: 'R$ 4.500', status: 'Aprovada', stage: 'Validada', available: true, tags: ['Casa grande'], rating: 4, checks: ['validada', 'sem resposta'], created: '2025-09-09', updated: '2026-10-30' }),
  mk({ id: 'p-008', name: 'Sandra Regina Lopes', birth: '1976-12-11', phone: '(21) 98877-6655', hood: 'Duque de Caxias', cats: ['Doméstica', 'Folguista'], years: 16,
    summary: 'Doméstica e folguista de confiança, disponível para fins de semana.', regime: 'Folguista', sleep: 'Sim', travel: false, from: 'Imediatamente', regions: ['Baixada Fluminense', 'Zona Norte'],
    refs: [ref('Elaine C.', 'Ex-empregadora', '(21) 99999-0015')], exps: [exp('Família em Caxias', 'Doméstica', '2012 a 2025', 'Casa com três crianças.')],
    salary: 'R$ 230 a diária', status: 'Aprovada', stage: 'Referências', available: true, tags: ['Folguista'], rating: 3, checks: ['pendente'], created: '2026-10-12', updated: '2026-11-15' }),
  mk({ id: 'p-009', name: 'Patrícia Gomes Viana', birth: '1992-02-14', phone: '(21) 96543-2211', hood: 'Laranjeiras', cats: ['Babá'], years: 6,
    summary: 'Pedagoga, babá com foco em desenvolvimento infantil e rotina escolar.', skills: ['Organização'], firstAid: true, regime: 'Meio período', sleep: 'Não', travel: false, from: 'Em 30 dias', regions: ['Zona Sul'],
    refs: [ref('Adriana F.', 'Ex-empregadora', '(21) 99999-0016'), ref('Escola Arco-Íris', 'Ex-empregador', '(21) 99999-0017')],
    exps: [exp('Família no Flamengo', 'Babá', '2020 a 2026', 'Meio período, dever de casa e atividades.', '5 e 9 anos')], courses: [course('Pedagogia', 'UERJ', '2019')],
    salary: 'R$ 3.200', status: 'Aprovada', stage: 'Disponível', available: true, tags: ['Pedagoga'], rating: 4, hidden: true, checks: ['validada', 'validada'],
    notes: ['Pediu para ficar oculta até janeiro (viagem familiar).'], created: '2025-05-05', updated: '2026-11-10' }),
  mk({ id: 'p-010', name: 'Fernanda Rocha Martins', birth: '1988-08-25', phone: '(21) 99123-0099', hood: 'Niterói', city: 'Niterói', cats: ['Cuidadora de idosos', 'Doméstica'], years: 10,
    summary: 'Cuidadora e doméstica, experiência com idosos acamados e alimentação especial.', firstAid: true, regime: 'Integral', sleep: 'Sim', travel: false, from: 'Imediatamente', regions: ['Niterói'],
    refs: [ref('Rosa P.', 'Ex-empregadora', '(21) 99999-0018'), ref('Gilberto S.', 'Filho de paciente', '(21) 99999-0019')], exps: [exp('Família em Icaraí', 'Cuidadora', '2019 a 2025', 'Idoso acamado, alimentação por sonda.')],
    salary: 'R$ 3.800', status: 'Aprovada', stage: 'Triagem', available: true, created: '2026-11-25', updated: '2026-11-25' }),
  mk({ id: 'p-011', name: 'Luana Pereira Santos', birth: '1998-05-19', phone: '(21) 98000-1212', hood: 'Jacarepaguá', cats: ['Babá', 'Folguista'], years: 3,
    summary: 'Babá dedicada, fiz curso de primeiros socorros e gosto muito de crianças pequenas.', firstAid: true, regime: 'Folguista', sleep: 'Eventualmente', travel: true, from: 'Imediatamente', regions: ['Zona Oeste', 'Barra e Recreio'],
    refs: [ref('Camila B.', 'Ex-empregadora', '(21) 99999-0020'), ref('Joana M.', 'Ex-empregadora', '(21) 99999-0021')], exps: [exp('Família em Jacarepaguá', 'Babá', '2023 a 2026', 'Bebê de 1 ano.', '1 ano')],
    salary: 'R$ 2.800', status: 'Pendente', stage: 'Triagem', available: true, created: '2026-12-07', updated: '2026-12-07' }),
  mk({ id: 'p-012', name: 'Rosângela Freitas', birth: '1969-10-03', phone: '(21) 97777-3434', hood: 'Belford Roxo', cats: ['Cozinheira', 'Doméstica'], years: 25,
    summary: 'Cozinheira de forno e fogão, comida caseira e festas.', skills: ['Cozinha elaborada', 'Cozinha do dia a dia'], regime: 'Integral', sleep: 'Não', travel: false, from: 'Em 15 dias', regions: ['Baixada Fluminense', 'Zona Norte', 'Centro'],
    refs: [ref('Dona Lúcia', 'Ex-empregadora', '(21) 99999-0022'), ref('Restaurante Sabor', 'Ex-empregador', '(21) 99999-0023')], exps: [exp('Restaurante no Centro', 'Cozinheira', '2005 a 2020', 'Cozinha de almoço executivo.')],
    salary: 'R$ 3.500', status: 'Pendente', stage: 'Triagem', available: true, created: '2026-12-08', updated: '2026-12-08' }),
  mk({ id: 'p-013', name: 'Kátia Nascimento Silva', birth: '1981-04-28', phone: '(21) 96111-5566', hood: 'Ipanema', cats: ['Governanta'], years: 11,
    summary: 'Governanta bilíngue (inglês), experiência com famílias estrangeiras.', skills: ['Gestão de equipe', 'Organização'], regime: 'Integral', sleep: 'Eventualmente', travel: true, from: 'Em 30 dias', regions: ['Zona Sul'],
    passport: true, refs: [ref('Mrs. Taylor', 'Ex-empregadora', '(21) 99999-0024'), ref('Ana Lúcia', 'Ex-empregadora', '(21) 99999-0025')], exps: [exp('Família americana em Ipanema', 'Governanta', '2017 a 2026', 'Casa com cinco funcionários.')],
    salary: 'R$ 7.000', status: 'Pendente', stage: 'Triagem', available: true, created: '2026-12-09', updated: '2026-12-09' }),
  mk({ id: 'p-014', name: 'Vanessa Duarte', birth: '2000-01-09', phone: '(21) 95555-0101', hood: 'Campo Grande', cats: ['Babá'], years: 1,
    summary: 'Procurando primeira oportunidade fixa como babá.', regime: 'Meio período', sleep: 'Não', travel: false, from: 'Imediatamente', regions: ['Zona Oeste'],
    refs: [ref('Vizinha Marta', 'Conhecida', '(21) 99999-0026')], exps: [exp('Família de amigos', 'Babá eventual', '2025', 'Cuidava de criança de 4 anos aos sábados.', '4 anos')],
    salary: 'R$ 2.000', status: 'Recusada', rejection: 'Experiência ainda abaixo do mínimo exigido pela agência (2 anos com referência profissional).', stage: 'Arquivada', available: false, created: '2026-11-30', updated: '2026-12-02' }),
];

/* ---------- Famílias, vagas, processos ---------- */

const families: Family[] = [
  { id: 'f-001', name: 'Família Almeida', contactName: 'Carolina Almeida', email: 'carolina@exemplo.com', phone: '(21) 99888-1000', neighborhood: 'Barra da Tijuca', notes: 'Primeiro filho, bebê nasce em janeiro. Mãe volta ao trabalho em abril.', createdAt: '2026-11-12' },
  { id: 'f-002', name: 'Família Ferraz', contactName: 'Ricardo Ferraz', email: 'ricardo@exemplo.com', phone: '(21) 99888-2000', neighborhood: 'Leblon', notes: 'Casa grande, já tem motorista e caseiro. Exigentes com discrição.', createdAt: '2026-10-03' },
  { id: 'f-003', name: 'Família Costa', contactName: 'Mariana Costa', email: 'mariana@exemplo.com', phone: '(21) 99888-3000', neighborhood: 'Botafogo', notes: '', createdAt: '2026-09-20' },
  { id: 'f-004', name: 'Família Lima Rocha', contactName: 'Paulo Rocha', email: 'paulo@exemplo.com', phone: '(21) 99888-4000', neighborhood: 'Recreio dos Bandeirantes', notes: 'Cuidado para a mãe do Paulo (91 anos).', createdAt: '2026-11-28' },
];

const jobs: Job[] = [
  { id: 'v-001', familyId: 'f-001', title: 'Babá de recém-nascido', category: 'Babá de recém-nascido', neighborhood: 'Barra da Tijuca', regime: 'Integral', schedule: 'Segunda a sexta, 8h às 18h', contractType: 'CLT doméstica', salaryRange: 'R$ 4.500 a R$ 5.500',
    description: 'Família com primeiro bebê procura babá experiente para rotina integral a partir de janeiro.', requirements: ['Experiência comprovada com recém-nascido', 'Primeiros socorros', 'Referências validadas'], niceToHave: ['Disponível para viagens', 'Curso Coração de Mãe'],
    internalNotes: 'Mãe é médica, muito detalhista. Preferem alguém acima de 30 anos.', status: 'Aberta', publishedToProfessionals: true, createdAt: '2026-11-14' },
  { id: 'v-002', familyId: 'f-002', title: 'Governanta para residência', category: 'Governanta', neighborhood: 'Leblon', regime: 'Integral', schedule: 'Segunda a sexta, 9h às 18h', contractType: 'CLT doméstica', salaryRange: 'R$ 6.000 a R$ 7.500',
    description: 'Coordenar a rotina da casa e uma equipe de três pessoas.', requirements: ['Gestão de equipe', 'Experiência em casa grande'], niceToHave: ['Inglês'], internalNotes: 'Ricardo quer entrevistar até dia 15/12.', status: 'Aberta', publishedToProfessionals: true, createdAt: '2026-11-20' },
  { id: 'v-003', familyId: 'f-003', title: 'Folguista de fim de semana', category: 'Folguista', neighborhood: 'Botafogo', regime: 'Folguista', schedule: 'Sábado e domingo, 9h às 19h', contractType: 'Diarista', salaryRange: 'R$ 250 a diária',
    description: 'Duas crianças (3 e 6 anos).', requirements: ['Experiência com crianças pequenas'], niceToHave: [], internalNotes: '', status: 'Aberta', publishedToProfessionals: true, createdAt: '2026-12-02' },
  { id: 'v-004', familyId: 'f-004', title: 'Cuidadora noturna', category: 'Cuidadora de idosos', neighborhood: 'Recreio dos Bandeirantes', regime: 'Noturno', schedule: '12x36, 19h às 7h', contractType: 'CLT doméstica', salaryRange: 'R$ 4.000',
    description: 'Idosa de 91 anos, lúcida, com mobilidade reduzida.', requirements: ['Experiência com idosos', 'Técnico de enfermagem'], niceToHave: [], internalNotes: 'Família pausou até resolver internação.', status: 'Pausada', publishedToProfessionals: false, createdAt: '2026-11-29' },
  { id: 'v-005', familyId: 'f-003', title: 'Doméstica diarista', category: 'Doméstica', neighborhood: 'Botafogo', regime: 'Diarista', schedule: 'Terças e sextas', contractType: 'Diarista', salaryRange: 'R$ 220 a diária',
    description: 'Limpeza e roupas.', requirements: [], niceToHave: ['Cozinha'], internalNotes: '', status: 'Preenchida', publishedToProfessionals: false, createdAt: '2026-10-28' },
];

export const DEMO_NOW = '2026-12-09';

const candidates: JobCandidate[] = [
  { id: 'c-001', jobId: 'v-001', professionalId: 'p-001', stage: 'Enviada à família', agencyReason: 'Doze anos de experiência, quatro com recém-nascidos. Fez nosso curso de cuidados com o bebê e as duas referências foram excelentes.', familyDecision: 'Favorito', familyComment: 'Gostamos muito do perfil!', updatedAt: '2026-12-04' },
  { id: 'c-002', jobId: 'v-001', professionalId: 'p-006', stage: 'Enviada à família', agencyReason: 'Cuidou de gêmeos desde o nascimento, muito calma. Disponível para dormir quando precisarem.', familyDecision: 'Visualizado', familyComment: '', updatedAt: '2026-12-04' },
  { id: 'c-003', jobId: 'v-001', professionalId: 'p-011', stage: 'Sugerida', agencyReason: '', familyDecision: 'Novo', familyComment: '', updatedAt: '2026-12-08' },
  { id: 'c-004', jobId: 'v-002', professionalId: 'p-002', stage: 'Entrevista', agencyReason: 'Dezoito anos como governanta, coordenou equipe de quatro pessoas no Leblon.', familyDecision: 'Favorito', familyComment: 'Gostamos da experiência com equipe.', updatedAt: '2026-12-06' },
  { id: 'c-005', jobId: 'v-002', professionalId: 'p-007', stage: 'Triagem', agencyReason: '', familyDecision: 'Novo', familyComment: '', updatedAt: '2026-12-05' },
  { id: 'c-006', jobId: 'v-003', professionalId: 'p-004', stage: 'Interessada', agencyReason: '', familyDecision: 'Novo', familyComment: '', updatedAt: '2026-12-03' },
  { id: 'c-007', jobId: 'v-005', professionalId: 'p-005', stage: 'Contratada', agencyReason: 'Vinte e dois anos de casa, cozinha muito elogiada.', familyDecision: 'Escolhida', familyComment: '', updatedAt: '2026-11-18' },
];

const placements: Placement[] = [
  { id: 'ct-001', professionalId: 'p-005', familyId: 'f-003', jobId: 'v-005', startDate: '2026-11-20', trialDays: 30, guaranteeDays: 90, status: 'Ativa',
    checkins: [{ day: 7, done: true, note: 'Família muito satisfeita. Marlene também.' }, { day: 30, done: false, note: '' }, { day: 90, done: false, note: '' }] },
  { id: 'ct-002', professionalId: 'p-004', familyId: 'f-002', jobId: 'v-002', startDate: '2026-06-02', trialDays: 30, guaranteeDays: 90, status: 'Encerrada',
    checkins: [{ day: 7, done: true, note: 'Tudo certo.' }, { day: 30, done: true, note: 'Adaptação ótima.' }, { day: 90, done: true, note: 'Encerrou por mudança da família para SP.' }] },
];

const messages: FamilyMessage[] = [];

const audit: AuditEvent[] = [
  { id: 'a-1', actor: 'Suelen', action: 'enviou perfil à família', target: 'Ana Paula Ribeiro → Família Almeida', createdAt: '2026-12-04T09:10' },
  { id: 'a-2', actor: 'Suelen', action: 'aprovou inscrição', target: 'Fernanda Rocha Martins', createdAt: '2026-11-25T14:02' },
  { id: 'a-3', actor: 'Suelen', action: 'ocultou perfil', target: 'Patrícia Gomes Viana', createdAt: '2026-11-10T11:30' },
  { id: 'a-4', actor: 'Carolina Almeida', action: 'favoritou perfil', target: 'Ana P. · Babá de recém-nascido', createdAt: '2026-12-05T20:35' },
  { id: 'a-5', actor: 'Suelen', action: 'registrou check-in de 7 dias', target: 'Marlene dos Santos Costa · Família Costa', createdAt: '2026-11-27T16:00' },
];

export function createSeed(): DB {
  return {
    version: DB_VERSION,
    settings: {
      agencyName: 'Agência Coração de Mãe',
      whatsapp: '(21) 99999-0000',
      applicationsOpen: true,
      closedMessage: 'As inscrições estão fechadas no momento. Acompanhe nosso Instagram para saber quando abrirmos novamente.',
      autoApprove: false,
      tags: ['Top', 'Recém-nascido', 'Viaja', 'Casa grande', 'Gestão de equipe', 'Noturno', 'Folguista', 'Cozinha', 'Enfermagem', 'Gêmeos', 'Pedagoga'],
      documentTypes: ['RG e CPF', 'Comprovante de residência', 'Antecedentes criminais', 'Certificado de curso', 'Carteira de vacinação'],
      regions: ['Zona Sul', 'Barra e Recreio', 'Zona Norte', 'Centro', 'Zona Oeste', 'Niterói', 'Baixada Fluminense'],
      team: [
        { id: 'u-1', name: 'Suelen', email: 'suelen@coracaodemae.com.br', role: 'Administradora' },
      ],
    },
    sections: structuredClone(sections),
    questions: structuredClone(questions),
    professionals: structuredClone(professionals),
    families: structuredClone(families),
    jobs: structuredClone(jobs),
    candidates: structuredClone(candidates),
    placements: structuredClone(placements),
    messages: structuredClone(messages),
    audit: structuredClone(audit),
  };
}
