// Camada de serviços: única porta de entrada das telas para ler e alterar dados.
// Hoje grava no armazenamento local (modo demonstração); depois cada função vira uma chamada ao Supabase.
import { addDays, buildSnapshot, pName, todayISO, uid } from '@/lib/profile';
import type {
  Answers, ContractType, DB, FamilyDecision, FormQuestion, FormSection, Job, JobStatus, PipelineStage, Placement,
  ProfileStage, QuestionType, ReferenceCheck, DocumentStatus, Settings, Session, Family,
} from '@/types';
import { getDB, getSession, resetDB, setSession, update } from './store';
import { live } from './env';
import { remoteActions, remoteAuth, remoteFiles } from './remote';

export { useDB, useSession, useStatus, getDB } from './store';
export { live } from './env';
export { startRemote, onRemoteError, remoteAuth } from './remote';

const now = () => new Date().toISOString().slice(0, 16);
const actor = () => getSession()?.name ?? 'Sistema';
const log = (d: DB, action: string, target: string, who = actor()) => {
  d.audit.unshift({ id: uid('a'), actor: who, action, target, createdAt: now() });
};
const profName = (d: DB, id: string) => { const p = d.professionals.find((x) => x.id === id); return p ? pName(p) : id; };
const famName = (d: DB, id: string) => d.families.find((x) => x.id === id)?.name ?? id;

/* ---------- Sessão (modo demonstração) ---------- */
export const auth = {
  enterAs(role: Session['role']) {
    const d = getDB();
    if (role === 'agency') setSession({ role, name: d.settings.team[0]?.name ?? 'Agência' });
    if (role === 'professional') setSession({ role, userId: 'p-001', name: 'Ana Paula Ribeiro' });
    if (role === 'family') setSession({ role, userId: 'f-001', name: 'Carolina Almeida' });
  },
  enterAsProfessional(id: string) {
    const p = getDB().professionals.find((x) => x.id === id);
    if (p) setSession({ role: 'professional', userId: id, name: pName(p) });
  },
  async signOut() { if (live) await remoteAuth.signOut(); else setSession(null); },
};

export const demo = { reset: () => { if (!live) resetDB(); } };

/* ---------- Configurações ---------- */
export const settingsService = {
  update(patch: Partial<Settings>) {
    update((d) => {
      if (patch.applicationsOpen !== undefined && patch.applicationsOpen !== d.settings.applicationsOpen) {
        log(d, patch.applicationsOpen ? 'abriu as inscrições' : 'fechou as inscrições', 'Formulário de cadastro');
      }
      d.settings = { ...d.settings, ...patch };
    });
  },
};

/* ---------- Formulário ---------- */
const reorder = <T extends { order: number }>(list: T[]) => list.sort((a, b) => a.order - b.order).forEach((x, i) => (x.order = i + 1));

export const formService = {
  addSection(title = 'Nova etapa') {
    const id = uid('sec');
    update((d) => {
      d.sections.push({ id, title, description: '', order: d.sections.length + 1, hidden: false });
      log(d, 'criou etapa no formulário', title);
    });
    return id;
  },
  updateSection(id: string, patch: Partial<FormSection>) {
    update((d) => { const s = d.sections.find((x) => x.id === id); if (s) Object.assign(s, patch); });
  },
  deleteSection(id: string): string | null {
    const d0 = getDB();
    if (d0.questions.some((q) => q.sectionId === id && q.core)) return 'Esta etapa tem perguntas essenciais do sistema. Mova-as para outra etapa antes de excluir.';
    update((d) => {
      const s = d.sections.find((x) => x.id === id);
      d.questions = d.questions.filter((q) => q.sectionId !== id);
      d.sections = d.sections.filter((x) => x.id !== id);
      reorder(d.sections);
      log(d, 'excluiu etapa do formulário', s?.title ?? id);
    });
    return null;
  },
  moveSection(id: string, dir: -1 | 1) {
    update((d) => {
      reorder(d.sections);
      const s = d.sections.find((x) => x.id === id); if (!s) return;
      const other = d.sections.find((x) => x.order === s.order + dir); if (!other) return;
      [s.order, other.order] = [other.order, s.order];
    });
  },
  addQuestion(sectionId: string, type: QuestionType = 'short_text') {
    const id = uid('q');
    update((d) => {
      const inSection = d.questions.filter((q) => q.sectionId === sectionId);
      const hasOptions = ['single_choice', 'multiple_choice', 'dropdown'].includes(type);
      d.questions.push({
        id, sectionId, label: 'Nova pergunta', help: '', type, options: hasOptions ? ['Opção 1', 'Opção 2'] : [],
        required: false, hidden: false, showToFamily: false, order: Math.max(0, ...inSection.map((q) => q.order)) + 1,
      });
      log(d, 'criou pergunta no formulário', d.sections.find((s) => s.id === sectionId)?.title ?? '');
    });
    return id;
  },
  updateQuestion(id: string, patch: Partial<FormQuestion>) {
    update((d) => { const q = d.questions.find((x) => x.id === id); if (q) Object.assign(q, patch); });
  },
  duplicateQuestion(id: string) {
    update((d) => {
      const q = d.questions.find((x) => x.id === id); if (!q) return;
      const copy: FormQuestion = { ...structuredClone(q), id: uid('q'), core: undefined, label: `${q.label} (cópia)`, order: q.order + 0.5 };
      if (['experiences', 'references', 'courses'].includes(copy.type)) return;
      d.questions.push(copy);
      reorder(d.questions.filter((x) => x.sectionId === q.sectionId));
    });
  },
  deleteQuestion(id: string): string | null {
    const q0 = getDB().questions.find((x) => x.id === id);
    if (q0?.core) return 'Esta pergunta é usada pelo sistema (filtros, cards e privacidade). Você pode renomear ou ocultar, mas não excluir.';
    update((d) => {
      d.questions = d.questions.filter((x) => x.id !== id);
      log(d, 'excluiu pergunta do formulário', q0?.label ?? id);
    });
    return null;
  },
  moveQuestion(id: string, dir: -1 | 1) {
    update((d) => {
      const q = d.questions.find((x) => x.id === id); if (!q) return;
      const siblings = d.questions.filter((x) => x.sectionId === q.sectionId);
      reorder(siblings);
      const other = siblings.find((x) => x.order === q.order + dir); if (!other) return;
      [q.order, other.order] = [other.order, q.order];
    });
  },
  moveQuestionToSection(id: string, sectionId: string) {
    update((d) => {
      const q = d.questions.find((x) => x.id === id); if (!q) return;
      q.sectionId = sectionId;
      q.order = Math.max(0, ...d.questions.filter((x) => x.sectionId === sectionId && x.id !== id).map((x) => x.order)) + 1;
    });
  },
};

/* ---------- Profissionais ---------- */
const withProf = (id: string, fn: (p: DB['professionals'][number], d: DB) => void) =>
  update((d) => { const p = d.professionals.find((x) => x.id === id); if (p) { fn(p, d); p.updatedAt = todayISO(); } });

export const professionalService = {
  /** Envio do formulário público. Retorna o id criado ou um erro. */
  submitApplication(answers: Answers, photo?: string): { id?: string; error?: string } {
    const d0 = getDB();
    if (!d0.settings.applicationsOpen) return { error: d0.settings.closedMessage };
    const id = uid('p');
    update((d) => {
      const refs = Array.isArray(answers.core_references) ? answers.core_references : [];
      d.professionals.unshift({
        id, photo, answers, applicationStatus: d.settings.autoApprove ? 'Aprovada' : 'Pendente', stage: 'Triagem', hidden: false, availableNow: true,
        tags: [], rating: 0, hasAgencyBadge: false, internalNotes: [], referenceChecks: refs.map(() => 'pendente' as ReferenceCheck),
        referenceSummaries: refs.map(() => ''),
        documents: d.settings.documentTypes.slice(0, 3).map((type) => ({ id: uid('doc'), type, status: 'pendente' as DocumentStatus })),
        createdAt: todayISO(), updatedAt: todayISO(),
      });
      log(d, 'enviou inscrição', String(answers.core_fullName ?? ''), String(answers.core_fullName ?? 'Candidata'));
    });
    return { id };
  },
  updateAnswers(id: string, answers: Answers) {
    withProf(id, (p, d) => {
      p.answers = { ...p.answers, ...answers };
      const refs = Array.isArray(p.answers.core_references) ? p.answers.core_references : [];
      while (p.referenceChecks.length < refs.length) { p.referenceChecks.push('pendente'); p.referenceSummaries.push(''); }
      p.referenceChecks.length = refs.length; p.referenceSummaries.length = refs.length;
      log(d, 'atualizou dados do perfil', pName(p));
    });
  },
  approve(id: string) {
    withProf(id, (p, d) => { p.applicationStatus = 'Aprovada'; p.rejectionReason = undefined; if (p.stage === 'Arquivada') p.stage = 'Triagem'; log(d, 'aprovou inscrição', pName(p)); });
  },
  reject(id: string, reason: string) {
    withProf(id, (p, d) => { p.applicationStatus = 'Recusada'; p.rejectionReason = reason; p.stage = 'Arquivada'; log(d, 'recusou inscrição', pName(p)); });
  },
  setHidden(id: string, hidden: boolean) {
    withProf(id, (p, d) => { p.hidden = hidden; log(d, hidden ? 'ocultou perfil' : 'reexibiu perfil', pName(p)); });
  },
  setStage(id: string, stage: ProfileStage) {
    withProf(id, (p, d) => { p.stage = stage; log(d, `moveu para "${stage}"`, pName(p)); });
  },
  setPhoto(id: string, photo: string | undefined) {
    withProf(id, (p, d) => { p.photo = photo; log(d, photo ? 'atualizou a foto de perfil' : 'removeu a foto de perfil', pName(p)); });
    if (live) void remoteFiles.setPhoto(id, photo);
  },
  setAvailable(id: string, availableNow: boolean) { withProf(id, (p) => { p.availableNow = availableNow; }); },
  setTags(id: string, tags: string[]) { withProf(id, (p) => { p.tags = tags; }); },
  setRating(id: string, rating: number) { withProf(id, (p) => { p.rating = rating; }); },
  setBadge(id: string, hasAgencyBadge: boolean) {
    withProf(id, (p, d) => { p.hasAgencyBadge = hasAgencyBadge; log(d, hasAgencyBadge ? 'deu o Selo Coração de Mãe' : 'removeu o Selo Coração de Mãe', pName(p)); });
  },
  addNote(id: string, text: string) {
    withProf(id, (p, d) => { p.internalNotes.unshift({ id: uid('n'), author: actor(), createdAt: now(), text }); log(d, 'adicionou nota interna', pName(p)); });
  },
  deleteNote(id: string, noteId: string) { withProf(id, (p) => { p.internalNotes = p.internalNotes.filter((n) => n.id !== noteId); }); },
  setReferenceCheck(id: string, index: number, status: ReferenceCheck, summary?: string) {
    withProf(id, (p, d) => {
      p.referenceChecks[index] = status;
      if (summary !== undefined) p.referenceSummaries[index] = summary;
      log(d, `marcou referência como ${status}`, pName(p));
    });
  },
  setDocumentStatus(id: string, docId: string, status: DocumentStatus, expiresAt?: string) {
    withProf(id, (p, d) => {
      const doc = p.documents.find((x) => x.id === docId); if (!doc) return;
      doc.status = status; if (expiresAt !== undefined) doc.expiresAt = expiresAt || undefined;
      log(d, `documento ${status}`, `${doc.type} · ${pName(p)}`);
    });
  },
  async uploadDocument(id: string, docId: string, file: File) {
    withProf(id, (p) => { const doc = p.documents.find((x) => x.id === docId); if (doc) { doc.fileName = file.name; doc.status = 'enviado'; } });
    if (live) return remoteFiles.uploadDocument(id, docId, file);
    return true;
  },
  /** Link temporário para abrir o arquivo (só no modo real) */
  documentUrl(path?: string) { return live && path ? remoteFiles.documentUrl(path) : Promise.resolve(null); },
  requestDocument(id: string, type: string) {
    withProf(id, (p) => { p.documents.push({ id: uid('doc'), type, status: 'pendente' }); });
  },
};

/* ---------- Famílias ---------- */
export const familyService = {
  create(data: Omit<Family, 'id' | 'createdAt'>) {
    const id = uid('f');
    update((d) => { d.families.unshift({ ...data, id, createdAt: todayISO() }); log(d, 'cadastrou família', data.name); });
    return id;
  },
  update(id: string, patch: Partial<Family>) {
    update((d) => { const f = d.families.find((x) => x.id === id); if (f) Object.assign(f, patch); });
  },
};

/* ---------- Vagas ---------- */
export type JobInput = Omit<Job, 'id' | 'createdAt'>;
export const jobService = {
  create(data: JobInput) {
    const id = uid('v');
    update((d) => { d.jobs.unshift({ ...data, id, createdAt: todayISO() }); log(d, 'criou vaga', `${data.title} · ${famName(d, data.familyId)}`); });
    return id;
  },
  update(id: string, patch: Partial<Job>) {
    update((d) => { const j = d.jobs.find((x) => x.id === id); if (j) Object.assign(j, patch); });
  },
  setStatus(id: string, status: JobStatus) {
    update((d) => { const j = d.jobs.find((x) => x.id === id); if (j) { j.status = status; log(d, `mudou vaga para "${status}"`, j.title); } });
  },
};

/* ---------- Processo seletivo (candidatas por vaga) ---------- */
export const pipelineService = {
  add(jobId: string, professionalId: string, stage: PipelineStage = 'Sugerida') {
    update((d) => {
      if (d.candidates.some((c) => c.jobId === jobId && c.professionalId === professionalId)) return;
      d.candidates.push({ id: uid('c'), jobId, professionalId, stage, agencyReason: '', familyDecision: 'Novo', familyComment: '', updatedAt: todayISO() });
      log(d, 'adicionou à vaga', `${profName(d, professionalId)} → ${d.jobs.find((j) => j.id === jobId)?.title ?? ''}`);
    });
  },
  remove(id: string) { update((d) => { d.candidates = d.candidates.filter((c) => c.id !== id); }); },
  move(id: string, stage: PipelineStage) {
    update((d) => {
      const c = d.candidates.find((x) => x.id === id); if (!c) return;
      c.stage = stage; c.updatedAt = todayISO();
      const p = d.professionals.find((x) => x.id === c.professionalId);
      if (p && stage === 'Contratada') {
        p.stage = 'Contratada'; p.availableNow = false;
        const job = d.jobs.find((j) => j.id === c.jobId);
        if (job && !d.placements.some((pl) => pl.jobId === job.id && pl.professionalId === p.id)) {
          d.placements.unshift({
            id: uid('ct'), professionalId: p.id, familyId: job.familyId, jobId: job.id, startDate: todayISO(), trialDays: 30, guaranteeDays: 90, status: 'Ativa',
            checkins: [7, 30, 90].map((day) => ({ day: day as 7 | 30 | 90, done: false, note: '' })),
          });
          job.status = 'Preenchida';
        }
      } else if (p && ['Triagem', 'Enviada à família', 'Entrevista', 'Diária-teste', 'Aprovada'].includes(stage) && p.stage === 'Disponível') {
        p.stage = 'Em processo';
      }
      log(d, `moveu para "${stage}"`, profName(d, c.professionalId));
    });
  },
  setReason(id: string, agencyReason: string) { update((d) => { const c = d.candidates.find((x) => x.id === id); if (c) c.agencyReason = agencyReason; }); },
  sendToFamily(id: string) {
    update((d) => {
      const c = d.candidates.find((x) => x.id === id); if (!c) return;
      const p = d.professionals.find((x) => x.id === c.professionalId); if (!p) return;
      c.snapshot = buildSnapshot(d, p);
      c.stage = 'Enviada à família'; c.familyDecision = 'Novo'; c.updatedAt = todayISO();
      if (p.stage === 'Disponível') p.stage = 'Em processo';
      const job = d.jobs.find((j) => j.id === c.jobId);
      log(d, 'enviou perfil à família', `${pName(p)} → ${job ? famName(d, job.familyId) : ''}`);
    });
  },
  withdrawFromFamily(id: string) {
    update((d) => { const c = d.candidates.find((x) => x.id === id); if (c) { c.stage = 'Triagem'; c.snapshot = undefined; log(d, 'retirou perfil da família', profName(d, c.professionalId)); } });
  },
  /** Profissional demonstra interesse numa vaga publicada */
  expressInterest(jobId: string, professionalId: string) {
    update((d) => {
      if (d.candidates.some((c) => c.jobId === jobId && c.professionalId === professionalId)) return;
      d.candidates.push({ id: uid('c'), jobId, professionalId, stage: 'Interessada', agencyReason: '', familyDecision: 'Novo', familyComment: '', updatedAt: todayISO() });
      log(d, 'demonstrou interesse na vaga', d.jobs.find((j) => j.id === jobId)?.title ?? '', profName(d, professionalId));
    });
    if (live) void remoteActions.expressInterest(jobId);
  },
  withdrawInterest(jobId: string, professionalId: string) {
    update((d) => { d.candidates = d.candidates.filter((c) => !(c.jobId === jobId && c.professionalId === professionalId && c.stage === 'Interessada')); });
    if (live) void remoteActions.withdrawInterest(jobId);
  },
  /** Ações da família sobre um perfil recebido */
  familyDecide(id: string, decision: FamilyDecision, comment?: string, interviewAt?: string) {
    update((d) => {
      const c = d.candidates.find((x) => x.id === id); if (!c) return;
      c.familyDecision = decision;
      if (comment !== undefined) c.familyComment = comment;
      if (interviewAt) c.interviewAt = interviewAt;
      c.updatedAt = todayISO();
      log(d, `família marcou "${decision}"`, c.snapshot?.displayName ?? '');
    });
    if (live && getSession()?.role === 'family') void remoteActions.familyDecide(id, decision, comment);
  },
};

/* ---------- Contratações ---------- */
export const placementService = {
  toggleCheckin(id: string, day: 7 | 30 | 90, done: boolean, note?: string) {
    update((d) => {
      const pl = d.placements.find((x) => x.id === id); if (!pl) return;
      const ck = pl.checkins.find((c) => c.day === day); if (!ck) return;
      ck.done = done; if (note !== undefined) ck.note = note;
      if (done) log(d, `registrou check-in de ${day} dias`, `${profName(d, pl.professionalId)} · ${famName(d, pl.familyId)}`);
    });
  },
  setStatus(id: string, status: Placement['status']) {
    update((d) => {
      const pl = d.placements.find((x) => x.id === id); if (!pl) return;
      pl.status = status;
      const p = d.professionals.find((x) => x.id === pl.professionalId);
      if (status === 'Reposição') {
        const job = d.jobs.find((j) => j.id === pl.jobId); if (job) job.status = 'Aberta';
        if (p) { p.stage = 'Disponível'; p.availableNow = true; }
        log(d, 'abriu reposição', `${famName(d, pl.familyId)} · ${job?.title ?? ''}`);
      }
      if (status === 'Encerrada' && p) { p.stage = 'Disponível'; p.availableNow = true; log(d, 'encerrou contratação', profName(d, pl.professionalId)); }
    });
  },
};
export const placementDates = (pl: Placement) => ({ trialEnds: addDays(pl.startDate, pl.trialDays), guaranteeEnds: addDays(pl.startDate, pl.guaranteeDays) });

/* ---------- Mensagens família ↔ agência ---------- */
export const messageService = {
  send(familyId: string, from: 'family' | 'agency', text: string, jobId?: string) {
    update((d) => { d.messages.push({ id: uid('m'), familyId, jobId, from, text, createdAt: now(), read: false }); });
  },
  markRead(familyId: string, reader: 'family' | 'agency') {
    update((d) => { d.messages.forEach((m) => { if (m.familyId === familyId && m.from !== reader) m.read = true; }); });
  },
};

export type { ContractType };
