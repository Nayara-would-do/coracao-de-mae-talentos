import { live } from '@/services/env';
import type { AnswerValue, Course, DB, Experience, FamilySnapshot, FormQuestion, Professional, Reference } from '@/types';

export const asString = (v: AnswerValue | undefined): string => (v === null || v === undefined ? '' : Array.isArray(v) ? '' : String(v));
export const asArray = <T = string>(v: AnswerValue | undefined): T[] => (Array.isArray(v) ? (v as T[]) : []);

export const pName = (p: Professional) => asString(p.answers.core_fullName) || 'Sem nome';
export const pPhone = (p: Professional) => asString(p.answers.core_phone);
export const pEmail = (p: Professional) => asString(p.answers.core_email);
export const pHood = (p: Professional) => asString(p.answers.core_neighborhood);
export const pCity = (p: Professional) => asString(p.answers.core_city);
export const pCategories = (p: Professional) => asArray<string>(p.answers.core_categories);
export const pYears = (p: Professional) => Number(p.answers.core_yearsExperience ?? 0) || 0;
export const pSummary = (p: Professional) => asString(p.answers.core_summary);
/** Disponibilidade: pode ter mais de uma opção marcada */
export const pRegimes = (p: Professional): string[] => { const v = p.answers.core_regime; return Array.isArray(v) ? (v as string[]) : asString(v) ? [asString(v)] : []; };
export const pRegime = (p: Professional) => pRegimes(p).join(', ');
export const pSleep = (p: Professional) => asString(p.answers.core_sleepOver);
export const pTravel = (p: Professional) => p.answers.core_travel === true;
export const pFrom = (p: Professional) => asString(p.answers.core_availableFrom);
export const pSalary = (p: Professional) => asString(p.answers.core_salaryExpectation);
export const pExperiences = (p: Professional) => asArray<Experience>(p.answers.core_experiences);
export const pCourses = (p: Professional) => asArray<Course>(p.answers.core_courses);
export const pReferences = (p: Professional) => asArray<Reference>(p.answers.core_references);

export function ageFrom(date: string): number | undefined {
  if (!date) return undefined;
  const d = new Date(date + 'T12:00:00');
  if (Number.isNaN(d.getTime())) return undefined;
  const now = new Date();
  let age = now.getFullYear() - d.getFullYear();
  const m = now.getMonth() - d.getMonth();
  if (m < 0 || (m === 0 && now.getDate() < d.getDate())) age--;
  return age;
}
export const pAge = (p: Professional) => ageFrom(asString(p.answers.core_birthDate));

export const initials = (name: string) =>
  name.split(' ').filter(Boolean).filter((_, i, a) => i === 0 || i === a.length - 1).map((s) => s[0]).join('').toUpperCase();

/** "Ana Paula Ribeiro" → "Ana R." (como a família vê) */
export const displayName = (name: string) => {
  const parts = name.split(' ').filter(Boolean);
  if (parts.length < 2) return parts[0] ?? '';
  return `${parts[0]} ${parts[parts.length - 1][0]}.`;
};

export function isAnswered(q: FormQuestion, v: AnswerValue | undefined): boolean {
  if (v === undefined || v === null) return false;
  if (q.type === 'yes_no') return typeof v === 'boolean';
  if (Array.isArray(v)) return v.length > 0;
  return String(v).trim() !== '';
}

export function visibleQuestions(db: DB) {
  const hiddenSections = new Set(db.sections.filter((s) => s.hidden).map((s) => s.id));
  return db.questions.filter((q) => !q.hidden && !hiddenSections.has(q.sectionId));
}

export function completeness(db: DB, p: Professional): number {
  const qs = visibleQuestions(db);
  if (!qs.length) return 100;
  const done = qs.filter((q) => isAnswered(q, p.answers[q.id])).length;
  return Math.round((done / qs.length) * 100);
}

export function formatAnswer(q: FormQuestion, v: AnswerValue | undefined): string {
  if (v === undefined || v === null || v === '') return '—';
  if (q.type === 'yes_no') return v === true ? 'Sim' : v === false ? 'Não' : '—';
  if (q.type === 'date') return fmtDate(String(v));
  if (Array.isArray(v)) return v.length ? (typeof v[0] === 'string' ? (v as string[]).join(', ') : `${v.length} item(ns)`) : '—';
  return String(v);
}

export function buildSnapshot(db: DB, p: Professional): FamilySnapshot {
  const famQs = visibleQuestions(db).filter((q) => q.showToFamily);
  const show = (core: string) => famQs.some((q) => q.core === core);
  const refs = pReferences(p);
  const extra = famQs
    .filter((q) => !q.core && isAnswered(q, p.answers[q.id]))
    .map((q) => ({ label: q.label, value: formatAnswer(q, p.answers[q.id]) }));
  return {
    displayName: displayName(pName(p)),
    photo: p.photo,
    photoPath: p.photoPath,
    age: show('birthDate') ? pAge(p) : undefined,
    neighborhood: show('neighborhood') ? pHood(p) : '',
    city: show('city') ? pCity(p) : '',
    categories: show('categories') ? pCategories(p) : [],
    yearsExperience: show('yearsExperience') ? pYears(p) : undefined,
    summary: show('summary') ? pSummary(p) : '',
    // Sem o bloco de experiências, a família vê o histórico vindo das referências (sem nome, telefone nem motivo da saída)
    experiences: show('experiences') && pExperiences(p).length ? pExperiences(p)
      : refs.filter((r) => r.role || r.period).map((r) => ({ employer: 'trabalho anterior', role: r.role ?? '', period: r.period ?? '', childrenAges: r.childAge ?? '', description: '' })),
    courses: show('courses') ? pCourses(p) : [],
    regime: show('regime') ? pRegime(p) : undefined,
    sleepOver: show('sleepOver') ? pSleep(p) : undefined,
    travel: show('travel') ? (pTravel(p) ? 'Sim' : 'Não') : undefined,
    availableFrom: show('availableFrom') ? pFrom(p) : undefined,
    validatedReferences: p.referenceChecks.filter((c) => c === 'validada').length,
    totalReferences: refs.length,
    hasAgencyBadge: p.hasAgencyBadge,
    extra,
    sentAt: new Date().toISOString(),
  };
}

/** Pontuação simples e explicável de aderência de uma profissional a uma vaga (0 a 100) */
export function matchScore(db: DB, p: Professional, job: { category: string; regime: string; neighborhood: string }): { score: number; reasons: string[] } {
  const reasons: string[] = [];
  let score = 0;
  if (pCategories(p).includes(job.category)) { score += 45; reasons.push('Função compatível'); }
  if (pRegimes(p).includes(job.regime)) { score += 20; reasons.push('Disponibilidade compatível'); }
  if (pHood(p) === job.neighborhood) { score += 15; reasons.push('Mora no bairro'); }
  if (p.availableNow) { score += 10; reasons.push('Disponível'); }
  if (p.referenceChecks.some((c) => c === 'validada')) { score += 5; reasons.push('Referência validada'); }
  if (p.hasAgencyBadge) { score += 5; reasons.push('Selo Coração de Mãe'); }
  void db;
  return { score: Math.min(100, score), reasons };
}

export function fmtDate(iso: string, opts?: { time?: boolean }): string {
  if (!iso) return '—';
  const d = new Date(iso.length === 10 ? iso + 'T12:00:00' : iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', year: 'numeric', ...(opts?.time ? { hour: '2-digit', minute: '2-digit' } : {}) }).replace('.', '');
}

export function daysBetween(a: string, b: string) {
  return Math.round((new Date(b + 'T12:00:00').getTime() - new Date(a + 'T12:00:00').getTime()) / 86400000);
}

export function addDays(iso: string, days: number) {
  const d = new Date(iso + 'T12:00:00');
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

export const todayISO = () => new Date().toISOString().slice(0, 10);
export const uid = (prefix: string) => (live ? crypto.randomUUID() : `${prefix}-${Math.random().toString(36).slice(2, 8)}${Date.now().toString(36).slice(-3)}`);
