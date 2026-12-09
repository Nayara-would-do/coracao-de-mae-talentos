// Ligação com o Supabase (modo real). Carrega o que o usuário logado pode ver e envia as alterações.
// As regras de quem vê o quê estão no banco (RLS); aqui só seguimos o que ele devolve.
import { emptyDB, getSession, onChange, replaceDB, setSession, setStatus, storage, update } from './store';
import { sb } from './supabase';
import { live } from './env';
import type {
  AuditEvent, DB, Family, FamilySnapshot, FormQuestion, FormSection, Job, JobCandidate, Placement, Professional, Role, Settings,
} from '@/types';

/* ---------- Erros ---------- */
type ErrListener = (msg: string) => void;
const errListeners = new Set<ErrListener>();
export const onRemoteError = (fn: ErrListener) => { errListeners.add(fn); return () => { errListeners.delete(fn); }; };
const fail = (e: unknown) => {
  const msg = (e as { message?: string })?.message ?? String(e);
  console.error('[supabase]', e);
  errListeners.forEach((l) => l(msg));
};
const must = async <T,>(p: PromiseLike<{ data: T; error: unknown }>): Promise<T> => { const { data, error } = await p; if (error) throw error; return data; };

/* ---------- Fila: envia na ordem em que as alterações aconteceram ---------- */
let queue: Promise<void> = Promise.resolve();
const enqueue = (job: () => Promise<unknown>) => {
  queue = queue.then(() => job().then(() => undefined)).catch((e) => { fail(e); void reload(); });
  return queue;
};
const timers = new Map<string, ReturnType<typeof setTimeout>>();
/** Junta digitação rápida numa só gravação */
const debounced = (key: string, job: () => Promise<unknown>, ms = 450) => {
  clearTimeout(timers.get(key));
  timers.set(key, setTimeout(() => { timers.delete(key); void enqueue(job); }, ms));
};

/* ---------- Conversões ---------- */
const day = (ts?: string | null) => (ts ? ts.slice(0, 10) : '');
const localStamp = (ts: string) => { const d = new Date(ts); const p = (n: number) => String(n).padStart(2, '0'); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`; };

type Row = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any

const toSection = (r: Row): FormSection => ({ id: r.id, title: r.title, description: r.description, order: Number(r.order), hidden: r.hidden });
const fromSection = (s: FormSection) => ({ id: s.id, title: s.title, description: s.description, order: s.order, hidden: s.hidden });
const toQuestion = (r: Row): FormQuestion => ({ id: r.id, sectionId: r.section_id, label: r.label, help: r.help, type: r.type, options: r.options ?? [], required: r.required, hidden: r.hidden, showToFamily: r.show_to_family, order: Number(r.order), core: r.core ?? undefined });
const fromQuestion = (q: FormQuestion) => ({ id: q.id, section_id: q.sectionId, label: q.label, help: q.help, type: q.type, options: q.options, required: q.required, hidden: q.hidden, show_to_family: q.showToFamily, order: q.order, core: q.core ?? null });

function toProfessional(r: Row, internal: Row | undefined, notes: Row[], docs: Row[], photos: Map<string, string>): Professional {
  return {
    id: r.id, photoPath: r.photo_path ?? undefined, photo: r.photo_path ? photos.get(r.photo_path) : undefined,
    answers: r.answers ?? {}, applicationStatus: r.application_status, rejectionReason: r.rejection_reason ?? undefined,
    stage: internal?.stage ?? 'Triagem', hidden: internal?.hidden ?? false, availableNow: r.available_now,
    tags: internal?.tags ?? [], rating: internal?.rating ?? 0, hasAgencyBadge: internal?.has_agency_badge ?? false,
    internalNotes: notes.map((n) => ({ id: n.id, author: n.author_name, createdAt: localStamp(n.created_at), text: n.text })),
    referenceChecks: internal?.reference_checks ?? [], referenceSummaries: internal?.reference_summaries ?? [],
    documents: docs.map((d) => ({ id: d.id, type: d.type, fileName: d.file_name ?? undefined, filePath: d.file_path ?? undefined, status: d.status, expiresAt: d.expires_at ?? undefined, note: d.note ?? undefined })),
    hasAccount: Boolean(r.user_id), consentAt: r.consent_at ?? null,
    createdAt: day(r.created_at), updatedAt: day(r.updated_at),
  };
}
const toFamily = (r: Row, notes?: string, photos?: Map<string, string>): Family => ({ id: r.id, name: r.name, contactName: r.contact_name, email: r.email, phone: r.phone, neighborhood: r.neighborhood, notes: notes ?? '', photoPath: r.photo_path ?? undefined, photo: r.photo_path ? photos?.get(r.photo_path) : undefined, createdAt: day(r.created_at) });
const fromFamily = (f: Family) => ({ id: f.id, name: f.name, contact_name: f.contactName, email: f.email.trim().toLowerCase(), phone: f.phone, neighborhood: f.neighborhood });
const toJob = (r: Row, notes?: string): Job => ({
  id: r.id, familyId: r.family_id, title: r.title, category: r.category, neighborhood: r.neighborhood, regime: r.regime, schedule: r.schedule, contractType: r.contract_type,
  salaryRange: r.salary_range, description: r.description, requirements: r.requirements ?? [], niceToHave: r.nice_to_have ?? [], internalNotes: notes ?? '', status: r.status,
  publishedToProfessionals: r.published_to_professionals, createdAt: day(r.created_at),
});
const fromJob = (j: Job) => ({
  id: j.id, family_id: j.familyId, title: j.title, category: j.category, neighborhood: j.neighborhood, regime: j.regime, schedule: j.schedule, contract_type: j.contractType,
  salary_range: j.salaryRange, description: j.description, requirements: j.requirements, nice_to_have: j.niceToHave, status: j.status, published_to_professionals: j.publishedToProfessionals,
});
const toCandidate = (r: Row): JobCandidate => ({
  id: r.id, jobId: r.job_id, professionalId: r.professional_id, stage: r.stage, agencyReason: r.agency_reason ?? '', snapshot: r.snapshot ?? undefined,
  familyDecision: r.family_decision ?? 'Novo', familyComment: r.family_comment ?? '', interviewAt: r.interview_at ? localStamp(r.interview_at) : undefined, updatedAt: day(r.updated_at),
});
const cleanSnapshot = (s?: FamilySnapshot) => (s ? { ...s, photo: undefined } : null);
const fromCandidate = (c: JobCandidate) => ({
  id: c.id, job_id: c.jobId, professional_id: c.professionalId, stage: c.stage, agency_reason: c.agencyReason, snapshot: cleanSnapshot(c.snapshot),
  family_decision: c.familyDecision, family_comment: c.familyComment,
});
const toPlacement = (r: Row): Placement => ({ id: r.id, professionalId: r.professional_id, familyId: r.family_id, jobId: r.job_id, startDate: r.start_date, trialDays: r.trial_days, guaranteeDays: r.guarantee_days, status: r.status, checkins: r.checkins });
const fromPlacement = (p: Placement) => ({ id: p.id, professional_id: p.professionalId, family_id: p.familyId, job_id: p.jobId, start_date: p.startDate, trial_days: p.trialDays, guarantee_days: p.guaranteeDays, status: p.status, checkins: p.checkins });
const toSettings = (r: Row, team: Settings['team']): Settings => ({
  agencyName: r.agency_name, whatsapp: r.whatsapp, applicationsOpen: r.applications_open, closedMessage: r.closed_message, autoApprove: r.auto_approve,
  tags: r.tags ?? [], documentTypes: r.document_types ?? [], regions: [], team,
});
const fromSettings = (s: Settings) => ({ agency_name: s.agencyName, whatsapp: s.whatsapp, applications_open: s.applicationsOpen, closed_message: s.closedMessage, auto_approve: s.autoApprove, tags: s.tags, document_types: s.documentTypes });

async function signPhotos(paths: (string | undefined | null)[]) {
  const list = [...new Set(paths.filter(Boolean) as string[])];
  const map = new Map<string, string>();
  if (!list.length) return map;
  const { data } = await sb.storage.from('fotos').createSignedUrls(list, 60 * 60 * 12);
  data?.forEach((d) => { if (d.signedUrl && d.path) map.set(d.path, d.signedUrl); });
  return map;
}

/* ---------- Carga ---------- */
async function loadPublic(base: DB) {
  const [settings, sections, questions] = await Promise.all([
    must(sb.from('settings').select('*').eq('id', 1).single()),
    must(sb.from('form_sections').select('*')),
    must(sb.from('form_questions').select('*')),
  ]);
  base.settings = toSettings(settings as Row, base.settings.team);
  base.sections = (sections as Row[]).map(toSection);
  base.questions = (questions as Row[]).map(toQuestion);
}

async function loadAgency(base: DB, myEmail: string) {
  const [profs, internals, notes, docs, fams, famInt, jobs, jobInt, cands, placements, audit, team] = await Promise.all([
    must(sb.from('professionals').select('*').order('created_at', { ascending: false })),
    must(sb.from('professional_internal').select('*')),
    must(sb.from('internal_notes').select('*').order('created_at', { ascending: false })),
    must(sb.from('professional_documents').select('*').order('created_at')),
    must(sb.from('families').select('*').order('created_at', { ascending: false })),
    must(sb.from('family_internal').select('*')),
    must(sb.from('jobs').select('*').order('created_at', { ascending: false })),
    must(sb.from('job_internal').select('*')),
    must(sb.from('job_candidates').select('*')),
    must(sb.from('placements').select('*').order('start_date', { ascending: false })),
    must(sb.from('audit_log').select('*').order('created_at', { ascending: false }).limit(300)),
    must(sb.from('agency_emails').select('*').order('created_at')),
  ]) as Row[][];
  const photos = await signPhotos([...profs.map((p) => p.photo_path), ...fams.map((f) => f.photo_path)]);
  base.professionals = profs.map((p) => toProfessional(p, internals.find((i) => i.professional_id === p.id), notes.filter((n) => n.professional_id === p.id), docs.filter((d) => d.professional_id === p.id), photos));
  base.families = fams.map((f) => toFamily(f, famInt.find((i) => i.family_id === f.id)?.notes, photos));
  base.jobs = jobs.map((j) => toJob(j, jobInt.find((i) => i.job_id === j.id)?.notes));
  base.candidates = cands.map(toCandidate).map((c) => (c.snapshot?.photoPath ? { ...c, snapshot: { ...c.snapshot, photo: photos.get(c.snapshot.photoPath) } } : c));
  base.placements = placements.map(toPlacement);
  base.audit = audit.map((a): AuditEvent => ({ id: String(a.id), actor: a.actor_name || 'Sistema', action: a.action, target: a.target, createdAt: localStamp(a.created_at) }));
  base.settings.team = team.map((t) => ({ id: t.email, name: t.name || t.email.split('@')[0], email: t.email, role: t.email.toLowerCase() === myEmail.toLowerCase() ? 'Administradora' : 'Equipe' }));
}

async function loadProfessional(base: DB, uid: string) {
  const prof = await must(sb.from('professionals').select('*').eq('user_id', uid).maybeSingle()) as Row | null;
  if (!prof) return undefined;
  const [docs, jobs, apps] = await Promise.all([
    must(sb.from('professional_documents').select('*').eq('professional_id', prof.id).order('created_at')),
    must(sb.from('jobs').select('*').order('created_at', { ascending: false })),
    must(sb.rpc('my_applications')),
  ]) as Row[][];
  const photos = await signPhotos([prof.photo_path]);
  base.professionals = [toProfessional(prof, undefined, [], docs, photos)];
  base.jobs = jobs.map((j) => toJob(j));
  base.candidates = apps.map((a) => ({ id: `app-${a.job_id}`, jobId: a.job_id, professionalId: prof.id, stage: a.stage, agencyReason: '', familyDecision: 'Novo', familyComment: '', updatedAt: day(a.updated_at) }));
  return prof.id as string;
}

async function loadFamily(base: DB, uid: string) {
  const fam = await must(sb.from('families').select('*').eq('user_id', uid).maybeSingle()) as Row | null;
  if (!fam) return undefined;
  const [jobs, cands] = await Promise.all([
    must(sb.from('jobs').select('*').eq('family_id', fam.id).order('created_at', { ascending: false })),
    must(sb.from('job_candidates').select('*')),
  ]) as Row[][];
  const list = cands.map(toCandidate);
  const photos = await signPhotos([...list.map((c) => c.snapshot?.photoPath), fam.photo_path]);
  base.families = [toFamily(fam, undefined, photos)];
  base.jobs = jobs.map((j) => toJob(j));
  base.candidates = list.map((c) => (c.snapshot?.photoPath ? { ...c, snapshot: { ...c.snapshot, photo: photos.get(c.snapshot.photoPath) } } : c));
  return fam.id as string;
}

let lastLoad = 0;
/** Carrega tudo o que o usuário atual pode ver */
let loading = false;
export async function reload() {
  if (!live) return;
  loading = true;
  setStatus({ loading: true });
  try {
    const base = emptyDB();
    await loadPublic(base);
    const { data: { user } } = await sb.auth.getUser();
    if (!user) { replaceDB(base); setSession(null); return; }
    const profile = await must(sb.from('profiles').select('*').eq('id', user.id).single()) as Row;
    const role = profile.role as Role;
    let userId: string | undefined;
    if (role === 'agency') await loadAgency(base, user.email ?? '');
    if (role === 'professional') {
      userId = await loadProfessional(base, user.id);
      if (!userId) userId = await claimImported(base, user.id, user.user_metadata ?? {});
      if (!userId) userId = await submitPendingApplication(base, user.id);
    }
    if (role === 'family') userId = await loadFamily(base, user.id);
    replaceDB(base);
    setSession({ role, userId, name: profile.full_name || user.email?.split('@')[0] || '', email: user.email ?? '' });
    lastLoad = Date.now();
  } catch (e) { fail(e); } finally { loading = false; setStatus({ loading: false, ready: true }); }
}

/* ---------- Inscrição (profissional) ---------- */
const PENDING_KEY = 'cdm-pending-application';
type Pending = { answers: Professional['answers']; photo?: string };

async function uploadPhotoFor(profId: string, dataUrl: string) {
  const blob = await (await fetch(dataUrl)).blob();
  const path = `${profId}/perfil-${Date.now()}.jpg`;
  const { error } = await sb.storage.from('fotos').upload(path, blob, { contentType: 'image/jpeg', upsert: true });
  if (error) throw error;
  return path;
}

async function submitPendingApplication(base: DB, uid: string): Promise<string | undefined> {
  const raw = storage.get(PENDING_KEY);
  if (!raw) return undefined;
  const pending = JSON.parse(raw) as Pending;
  const id = await must(sb.rpc('submit_application', { p_answers: pending.answers })) as string;
  if (pending.photo) {
    try { const path = await uploadPhotoFor(id, pending.photo); await must(sb.from('professionals').update({ photo_path: path }).eq('id', id)); } catch (e) { fail(e); }
  }
  storage.set(PENDING_KEY, null);
  return (await loadProfessional(base, uid)) ?? id;
}

/** Cadastro importado (ex.: do WhatsApp): liga a conta à ficha pelo convite ou pelo e-mail confirmado */
async function claimImported(base: DB, uid: string, meta: Record<string, unknown>): Promise<string | undefined> {
  const token = typeof meta.invite_token === 'string' ? meta.invite_token : null;
  const raw = storage.get(PENDING_KEY);
  const pending = raw ? (JSON.parse(raw) as Pending) : null;
  const claimed = await must(sb.rpc('claim_profile', { p_token: token, p_consent: Boolean(meta.invite_consent) || Boolean(pending) })) as string | null;
  if (!claimed) return undefined;
  if (pending) {
    // Ela preencheu o formulário completo antes de entrar: as respostas novas valem sobre as importadas
    const cur = await must(sb.from('professionals').select('answers').eq('id', claimed).single()) as Row;
    await must(sb.from('professionals').update({ answers: { ...(cur.answers ?? {}), ...pending.answers } }).eq('id', claimed));
    if (pending.photo) { try { const path = await uploadPhotoFor(claimed, pending.photo); await must(sb.from('professionals').update({ photo_path: path }).eq('id', claimed)); } catch (e) { fail(e); } }
    storage.set(PENDING_KEY, null);
  }
  return loadProfessional(base, uid);
}

export const remoteInvites = {
  /** Agência: gera o link individual de uma profissional sem conta */
  async create(profId: string): Promise<string | null> {
    try { return await must(sb.rpc('create_invite', { p_professional: profId })) as string; } catch (e) { fail(e); return null; }
  },
  /** Página do convite: primeiro nome e se ainda vale */
  async info(token: string): Promise<{ firstName: string; valid: boolean } | null> {
    const rows = await must(sb.rpc('invite_info', { p_token: token })) as Row[] | null;
    const r = rows?.[0];
    return r ? { firstName: r.first_name ?? '', valid: Boolean(r.valid) } : null;
  },
  /** Já logada: liga a conta à ficha do convite */
  async claim(token: string, consent: boolean) {
    await must(sb.rpc('claim_profile', { p_token: token, p_consent: consent }));
    await reload();
    return getSession();
  },
  async giveConsent() {
    try { await must(sb.rpc('give_consent')); await reload(); } catch (e) { fail(e); }
  },
};

export const remoteAuth = {
  async signIn(email: string, password: string) {
    const { error } = await sb.auth.signInWithPassword({ email: email.trim(), password });
    if (error) throw new Error(error.message.includes('Invalid login') ? 'E-mail ou senha incorretos' : error.message.includes('Email not confirmed') ? 'Confirme seu e-mail antes de entrar (veja sua caixa de entrada)' : error.message);
    await reload();
    return getSession();
  },
  /** Cria conta. Retorna true se já entrou; false se precisa confirmar o e-mail. */
  async signUp(email: string, password: string, fullName: string, extra: Record<string, unknown> = {}) {
    const { data, error } = await sb.auth.signUp({ email: email.trim(), password, options: { data: { full_name: fullName, ...extra }, emailRedirectTo: `${window.location.origin}/login?confirmado=1` } });
    if (error) throw new Error(error.message.includes('already registered') ? 'Este e-mail já tem conta. Use "Entrar".' : error.message);
    return Boolean(data.session);
  },
  /** Envio do cadastro: com conta já logada envia na hora; sem sessão guarda para enviar no primeiro login */
  async submitApplication(answers: Professional['answers'], photo?: string, account?: { email: string; password: string }) {
    storage.set(PENDING_KEY, JSON.stringify({ answers, photo } satisfies Pending));
    const { data: { user } } = await sb.auth.getUser();
    if (!user) {
      if (!account) throw new Error('Informe e-mail e senha');
      const loggedIn = await remoteAuth.signUp(account.email, account.password, String(answers.core_fullName ?? ''));
      if (!loggedIn) return { needsConfirmation: true };
    }
    await reload();
    if (storage.get(PENDING_KEY)) throw new Error('Não foi possível enviar o cadastro. Tente de novo.');
    return { needsConfirmation: false };
  },
  async resetPassword(email: string) {
    const { error } = await sb.auth.resetPasswordForEmail(email.trim(), { redirectTo: `${window.location.origin}/redefinir-senha` });
    if (error) throw error;
  },
  async updatePassword(password: string) {
    const { error } = await sb.auth.updateUser({ password });
    if (error) throw error;
    await reload();
    return getSession();
  },
  async signOut() { await sb.auth.signOut(); replaceDB(emptyDB()); setSession(null); await reload(); },
};

/* ---------- Arquivos ---------- */
export const remoteFiles = {
  /** Foto da família (a própria família ou a agência) */
  async setFamilyPhoto(famId: string, dataUrl: string | undefined) {
    update((d) => { const f = d.families.find((x) => x.id === famId); if (f) f.photo = dataUrl; });
    try {
      let path: string | null = null;
      if (dataUrl) {
        const blob = await (await fetch(dataUrl)).blob();
        path = `familias/${famId}/perfil-${Date.now()}.jpg`;
        const { error } = await sb.storage.from('fotos').upload(path, blob, { contentType: 'image/jpeg', upsert: true });
        if (error) throw error;
      }
      await must(sb.from('families').update({ photo_path: path }).eq('id', famId));
      update((d) => { const f = d.families.find((x) => x.id === famId); if (f) f.photoPath = path ?? undefined; });
    } catch (e) { fail(e); }
  },
  async setPhoto(profId: string, dataUrl: string | undefined) {
    if (!dataUrl) { update((d) => { const p = d.professionals.find((x) => x.id === profId); if (p) p.photoPath = undefined; }); return; }
    try {
      const path = await uploadPhotoFor(profId, dataUrl);
      update((d) => { const p = d.professionals.find((x) => x.id === profId); if (p) p.photoPath = path; });
    } catch (e) { fail(e); }
  },
  async uploadDocument(profId: string, docId: string, file: File) {
    const safe = file.name.normalize('NFD').replace(/[^\w.-]+/g, '_');
    const path = `${profId}/${docId}-${safe}`;
    const { error } = await sb.storage.from('documentos').upload(path, file, { upsert: true });
    if (error) { fail(error); return false; }
    await enqueue(() => must(sb.from('professional_documents').update({ file_path: path, file_name: file.name, status: 'enviado' }).eq('id', docId)));
    update((d) => { const doc = d.professionals.find((x) => x.id === profId)?.documents.find((x) => x.id === docId); if (doc) doc.filePath = path; });
    return true;
  },
  async documentUrl(path: string) {
    const { data, error } = await sb.storage.from('documentos').createSignedUrl(path, 60 * 10);
    if (error) { fail(error); return null; }
    return data.signedUrl;
  },
};

/* ---------- Ações de profissional e família (via funções do banco) ---------- */
export const remoteActions = {
  expressInterest: (jobId: string) => enqueue(() => must(sb.rpc('express_interest', { p_job: jobId }))),
  withdrawInterest: (jobId: string) => enqueue(() => must(sb.rpc('withdraw_interest', { p_job: jobId }))),
  familyDecide: (candidateId: string, decision: string, comment?: string) =>
    enqueue(() => must(sb.rpc('family_decide', { p_candidate: candidateId, p_decision: decision, p_comment: comment ?? null }))),
};

/* ---------- Sincronização das alterações da agência ---------- */
const changed = <T,>(a: T, b: T) => JSON.stringify(a) !== JSON.stringify(b);
function diffById<T extends { id: string }>(prev: T[], next: T[]) {
  const pm = new Map(prev.map((x) => [x.id, x]));
  const nm = new Map(next.map((x) => [x.id, x]));
  return {
    added: next.filter((x) => !pm.has(x.id)),
    updated: next.filter((x) => pm.has(x.id) && changed(pm.get(x.id), x)).map((x) => [pm.get(x.id)!, x] as const),
    removed: prev.filter((x) => !nm.has(x.id)),
  };
}

function syncAgency(prev: DB, next: DB) {
  // Configurações e equipe
  if (changed(fromSettings(prev.settings), fromSettings(next.settings))) debounced('settings', () => must(sb.from('settings').update(fromSettings(next.settings)).eq('id', 1)));
  const team = diffById(prev.settings.team, next.settings.team);
  team.added.forEach((t) => enqueue(() => must(sb.from('agency_emails').insert({ email: t.email.trim().toLowerCase(), name: t.name }))));
  team.removed.forEach((t) => enqueue(() => must(sb.from('agency_emails').delete().eq('email', t.email))));

  // Formulário
  const secs = diffById(prev.sections, next.sections);
  secs.added.forEach((s) => enqueue(() => must(sb.from('form_sections').insert(fromSection(s)))));
  secs.updated.forEach(([, s]) => debounced(`sec:${s.id}`, () => must(sb.from('form_sections').update(fromSection(s)).eq('id', s.id))));
  const qs = diffById(prev.questions, next.questions);
  qs.added.forEach((q) => enqueue(() => must(sb.from('form_questions').insert(fromQuestion(q)))));
  qs.updated.forEach(([, q]) => debounced(`q:${q.id}`, () => must(sb.from('form_questions').update(fromQuestion(q)).eq('id', q.id))));
  qs.removed.forEach((q) => enqueue(() => must(sb.from('form_questions').delete().eq('id', q.id))));
  secs.removed.forEach((s) => enqueue(() => must(sb.from('form_sections').delete().eq('id', s.id))));

  // Famílias
  const fams = diffById(prev.families, next.families);
  fams.added.forEach((f) => enqueue(async () => { await must(sb.from('families').insert(fromFamily(f))); await must(sb.from('family_internal').upsert({ family_id: f.id, notes: f.notes })); }));
  fams.updated.forEach(([a, f]) => {
    if (changed(fromFamily(a), fromFamily(f))) debounced(`fam:${f.id}`, () => must(sb.from('families').update(fromFamily(f)).eq('id', f.id)));
    if (a.notes !== f.notes) debounced(`famint:${f.id}`, () => must(sb.from('family_internal').upsert({ family_id: f.id, notes: f.notes })));
  });

  // Vagas
  const jobs = diffById(prev.jobs, next.jobs);
  jobs.added.forEach((j) => enqueue(async () => { await must(sb.from('jobs').insert(fromJob(j))); await must(sb.from('job_internal').upsert({ job_id: j.id, notes: j.internalNotes })); }));
  jobs.updated.forEach(([a, j]) => {
    if (changed(fromJob(a), fromJob(j))) debounced(`job:${j.id}`, () => must(sb.from('jobs').update(fromJob(j)).eq('id', j.id)));
    if (a.internalNotes !== j.internalNotes) debounced(`jobint:${j.id}`, () => must(sb.from('job_internal').upsert({ job_id: j.id, notes: j.internalNotes })));
  });

  // Profissionais (dados, camada interna, notas e documentos)
  diffById(prev.professionals, next.professionals).updated.forEach(([a, p]) => {
    const row = (x: Professional) => ({ answers: x.answers, application_status: x.applicationStatus, rejection_reason: x.rejectionReason ?? null, available_now: x.availableNow, photo_path: x.photoPath ?? null });
    const internal = (x: Professional) => ({ professional_id: x.id, stage: x.stage, hidden: x.hidden, tags: x.tags, rating: x.rating, has_agency_badge: x.hasAgencyBadge, reference_checks: x.referenceChecks, reference_summaries: x.referenceSummaries });
    if (changed(row(a), row(p))) debounced(`prof:${p.id}`, () => must(sb.from('professionals').update(row(p)).eq('id', p.id)));
    if (changed(internal(a), internal(p))) debounced(`profint:${p.id}`, () => must(sb.from('professional_internal').upsert(internal(p))));
    const notes = diffById(a.internalNotes, p.internalNotes);
    notes.added.forEach((n) => enqueue(async () => { const { data: { user } } = await sb.auth.getUser(); return must(sb.from('internal_notes').insert({ id: n.id, professional_id: p.id, author_id: user?.id, author_name: n.author, text: n.text })); }));
    notes.removed.forEach((n) => enqueue(() => must(sb.from('internal_notes').delete().eq('id', n.id))));
    const docs = diffById(a.documents, p.documents);
    docs.added.forEach((d) => enqueue(() => must(sb.from('professional_documents').insert({ id: d.id, professional_id: p.id, type: d.type, status: d.status }))));
    docs.updated.forEach(([, d]) => debounced(`doc:${d.id}`, () => must(sb.from('professional_documents').update({ status: d.status, expires_at: d.expiresAt ?? null, note: d.note ?? null }).eq('id', d.id))));
  });

  // Candidatas por vaga
  const cands = diffById(prev.candidates, next.candidates);
  cands.added.forEach((c) => enqueue(() => must(sb.from('job_candidates').insert(fromCandidate(c)))));
  cands.updated.forEach(([a, c]) => { if (changed(fromCandidate(a), fromCandidate(c))) debounced(`cand:${c.id}`, () => must(sb.from('job_candidates').update(fromCandidate(c)).eq('id', c.id)), 150); });
  cands.removed.forEach((c) => enqueue(() => must(sb.from('job_candidates').delete().eq('id', c.id))));

  // Contratações
  const pls = diffById(prev.placements, next.placements);
  pls.added.forEach((p) => enqueue(() => must(sb.from('placements').insert(fromPlacement(p)))));
  pls.updated.forEach(([, p]) => debounced(`pl:${p.id}`, () => must(sb.from('placements').update(fromPlacement(p)).eq('id', p.id))));

  // Auditoria: só os registros novos feitos pela agência
  const known = new Set(prev.audit.map((a) => a.id));
  next.audit.filter((a) => !known.has(a.id)).reverse().forEach((a) => enqueue(() => must(sb.rpc('agency_log', { p_action: a.action, p_target: a.target }))));
}

function syncProfessional(prev: DB, next: DB) {
  const id = getSession()?.userId; if (!id) return;
  const a = prev.professionals.find((x) => x.id === id); const p = next.professionals.find((x) => x.id === id);
  if (!a || !p) return;
  const row = (x: Professional) => ({ answers: x.answers, available_now: x.availableNow, photo_path: x.photoPath ?? null });
  if (changed(row(a), row(p))) debounced(`prof:${p.id}`, () => must(sb.from('professionals').update(row(p)).eq('id', p.id)));
}

/* ---------- Início ---------- */
export function startRemote() {
  if (!live) return;
  onChange((prev, next) => {
    const role = getSession()?.role;
    if (role === 'agency') syncAgency(prev, next);
    if (role === 'professional') syncProfessional(prev, next);
  });
  sb.auth.onAuthStateChange((event) => {
    if (event === 'PASSWORD_RECOVERY' && !window.location.pathname.startsWith('/redefinir-senha')) window.location.assign('/redefinir-senha');
    if (event === 'SIGNED_OUT') { replaceDB(emptyDB()); setSession(null); }
    // chegou pelo link de confirmação de e-mail: carrega a área da pessoa
    if (event === 'SIGNED_IN' && !getSession() && !loading) void reload();
  });
  void reload();
  // Atualiza ao voltar para a aba (novas inscrições, retorno das famílias)
  window.addEventListener('focus', () => { if (Date.now() - lastLoad > 30_000 && timers.size === 0) void queue.then(reload); });
}
