// Modelos de dados do sistema. Espelham as tabelas que vão existir no Supabase.

export type Role = 'agency' | 'professional' | 'family';

/* ---------- Formulário configurável (editado pela agência) ---------- */

export type QuestionType =
  | 'short_text'
  | 'long_text'
  | 'single_choice'
  | 'multiple_choice'
  | 'dropdown'
  | 'yes_no'
  | 'number'
  | 'date'
  | 'phone'
  | 'email'
  | 'experiences'
  | 'references'
  | 'courses';

/** Campos que o sistema usa para filtros, cards e privacidade. Não podem ser apagados, só renomeados/ajustados. */
export type CoreField =
  | 'fullName'
  | 'birthDate'
  | 'phone'
  | 'email'
  | 'neighborhood'
  | 'city'
  | 'categories'
  | 'yearsExperience'
  | 'summary'
  | 'regime'
  | 'sleepOver'
  | 'travel'
  | 'availableFrom'
  | 'salaryExpectation'
  | 'experiences'
  | 'courses'
  | 'references';

export interface FormSection {
  id: string;
  title: string;
  description: string;
  order: number;
  hidden: boolean;
}

export interface FormQuestion {
  id: string;
  sectionId: string;
  label: string;
  help: string;
  type: QuestionType;
  options: string[];
  required: boolean;
  hidden: boolean;
  /** Aparece no perfil apresentado à família (camada C) */
  showToFamily: boolean;
  order: number;
  core?: CoreField;
}

export type AnswerValue = string | number | boolean | string[] | Experience[] | Reference[] | Course[] | null;
export type Answers = Record<string, AnswerValue>;

export interface Experience {
  employer: string;
  role: string;
  period: string;
  childrenAges: string;
  description: string;
}
export interface Reference {
  name: string;
  phone: string;
  /** Formato antigo; os cadastros novos usam os campos abaixo */
  relationship?: string;
  /** Função que exerceu nesse trabalho */
  role?: string;
  period?: string;
  childAge?: string;
  leaveReason?: string;
}
export interface Course {
  name: string;
  institution: string;
  year: string;
}

/* ---------- Profissional ---------- */

export type ApplicationStatus = 'Pendente' | 'Aprovada' | 'Recusada';

export const PROFILE_STAGES = [
  'Triagem',
  'Entrevista',
  'Referências',
  'Validada',
  'Disponível',
  'Em processo',
  'Contratada',
  'Indisponível',
  'Arquivada',
] as const;
export type ProfileStage = (typeof PROFILE_STAGES)[number];

export type ReferenceCheck = 'pendente' | 'validada' | 'sem resposta' | 'negativa';
export type DocumentStatus = 'pendente' | 'enviado' | 'aprovado' | 'recusado';

export interface ProfessionalDocument {
  id: string;
  type: string;
  fileName?: string;
  filePath?: string;
  status: DocumentStatus;
  expiresAt?: string;
  note?: string;
}

export interface InternalNote {
  id: string;
  author: string;
  createdAt: string;
  text: string;
}

export interface Professional {
  id: string;
  /** Foto de perfil (na demonstração, imagem reduzida em data URL; no Supabase, caminho no bucket "fotos") */
  photo?: string;
  /** Caminho da foto no armazenamento (modo real) */
  photoPath?: string;
  answers: Answers;
  applicationStatus: ApplicationStatus;
  rejectionReason?: string;
  stage: ProfileStage;
  /** Perfil oculto: não aparece em sugestões nem pode ser enviado a famílias */
  hidden: boolean;
  availableNow: boolean;
  tags: string[];
  rating: number; // 0 a 5, interno
  hasAgencyBadge: boolean;
  internalNotes: InternalNote[];
  referenceChecks: ReferenceCheck[]; // mesma ordem das referências respondidas
  referenceSummaries: string[];
  documents: ProfessionalDocument[];
  /** Modo real: se já tem conta de acesso (cadastros importados começam sem) */
  hasAccount?: boolean;
  /** Modo real: quando aceitou o uso dos dados (null = ainda não aceitou) */
  consentAt?: string | null;
  createdAt: string;
  updatedAt: string;
}

/* ---------- Famílias e vagas ---------- */

export interface Family {
  id: string;
  name: string;
  contactName: string;
  email: string;
  phone: string;
  neighborhood: string;
  notes: string; // interno
  /** Foto de perfil da família (opcional) */
  photo?: string;
  photoPath?: string;
  createdAt: string;
}

export type JobStatus = 'Rascunho' | 'Aberta' | 'Pausada' | 'Preenchida' | 'Encerrada';
export type ContractType = 'CLT doméstica' | 'Diarista' | 'Temporário';

export interface Job {
  id: string;
  familyId: string;
  title: string;
  category: string;
  neighborhood: string;
  regime: string;
  schedule: string;
  contractType: ContractType;
  salaryRange: string;
  description: string;
  requirements: string[];
  niceToHave: string[];
  internalNotes: string;
  status: JobStatus;
  /** Vaga aparece para as profissionais na área delas */
  publishedToProfessionals: boolean;
  createdAt: string;
}

export const PIPELINE = [
  'Sugerida',
  'Interessada',
  'Triagem',
  'Enviada à família',
  'Entrevista',
  'Diária-teste',
  'Aprovada',
  'Contratada',
  'Descartada',
] as const;
export type PipelineStage = (typeof PIPELINE)[number];

export type FamilyDecision = 'Novo' | 'Visualizado' | 'Favorito' | 'Entrevista solicitada' | 'Escolhida' | 'Recusado';

/** Recorte do perfil enviado à família (camada C), congelado no momento do envio */
export interface FamilySnapshot {
  displayName: string;
  photo?: string;
  photoPath?: string;
  age?: number;
  neighborhood: string;
  city: string;
  categories: string[];
  yearsExperience?: number;
  summary: string;
  experiences: Experience[];
  courses: Course[];
  regime?: string;
  sleepOver?: string;
  travel?: string;
  availableFrom?: string;
  validatedReferences: number;
  totalReferences: number;
  hasAgencyBadge: boolean;
  extra: { label: string; value: string }[];
  sentAt: string;
}

export interface JobCandidate {
  id: string;
  jobId: string;
  professionalId: string;
  stage: PipelineStage;
  agencyReason: string; // motivo da indicação, mostrado à família
  snapshot?: FamilySnapshot;
  familyDecision: FamilyDecision;
  familyComment: string;
  interviewAt?: string;
  updatedAt: string;
}

export interface Placement {
  id: string;
  professionalId: string;
  familyId: string;
  jobId: string;
  startDate: string;
  trialDays: number;
  guaranteeDays: number;
  status: 'Ativa' | 'Encerrada' | 'Reposição';
  checkins: { day: 7 | 30 | 90; done: boolean; note: string }[];
}

export interface FamilyMessage {
  id: string;
  familyId: string;
  jobId?: string;
  from: 'family' | 'agency';
  text: string;
  createdAt: string;
  read: boolean;
}

export interface AuditEvent {
  id: string;
  actor: string;
  action: string;
  target: string;
  createdAt: string;
}

export interface Settings {
  agencyName: string;
  whatsapp: string;
  applicationsOpen: boolean;
  closedMessage: string;
  autoApprove: boolean;
  tags: string[];
  documentTypes: string[];
  regions: string[];
  team: { id: string; name: string; email: string; role: 'Administradora' | 'Equipe' }[];
}

export interface DB {
  version: number;
  settings: Settings;
  sections: FormSection[];
  questions: FormQuestion[];
  professionals: Professional[];
  families: Family[];
  jobs: Job[];
  candidates: JobCandidate[];
  placements: Placement[];
  messages: FamilyMessage[];
  audit: AuditEvent[];
}

export interface Session {
  role: Role;
  /** id da profissional ou da família logada (modo demonstração) */
  userId?: string;
  name: string;
  email?: string;
}
