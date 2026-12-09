import { Briefcase, GraduationCap, Phone } from 'lucide-react';
import { Badge } from '@/components/ui';
import { formatAnswer } from '@/lib/profile';
import { refTone } from '@/lib/tones';
import type { Course, DB, Experience, Professional, Reference } from '@/types';

/** Mostra todas as respostas da profissional, organizadas pelas etapas do formulário atual */
export function ProfileAnswers({ db, p, showReferenceChecks = true }: { db: DB; p: Professional; showReferenceChecks?: boolean }) {
  const sections = [...db.sections].sort((a, b) => a.order - b.order);
  const answeredIds = new Set(Object.keys(p.answers));
  const orphan = Object.keys(p.answers).filter((id) => !db.questions.some((q) => q.id === id));
  void answeredIds;

  return (
    <div className="space-y-5">
      {sections.map((s) => {
        const qs = db.questions.filter((q) => q.sectionId === s.id).sort((a, b) => a.order - b.order);
        const shown = qs.filter((q) => !q.hidden || p.answers[q.id] !== undefined);
        if (!shown.length) return null;
        return (
          <section key={s.id} className="card p-4 md:p-5">
            <h3 className="mb-4 font-display text-sm font-semibold">{s.title}</h3>
            <div className="space-y-4">
              {shown.map((q) => {
                const v = p.answers[q.id];
                if (q.type === 'experiences') {
                  const items = (v as Experience[]) ?? [];
                  return <div key={q.id}><div className="mb-2 text-xs text-muted">{q.label}</div>
                    {items.length ? <div className="space-y-2">{items.map((e, i) => (
                      <div key={i} className="rounded-xl border bd bg-canvas/40 p-3.5">
                        <div className="flex items-start gap-2"><Briefcase size={15} className="mt-0.5 shrink-0 text-blue" /><div className="min-w-0"><div className="text-sm font-medium">{e.role} <span className="font-normal text-muted">· {e.employer}</span></div><div className="text-xs text-faint">{e.period}{e.childrenAges ? ` · crianças: ${e.childrenAges}` : ''}</div>{e.description && <p className="mt-1.5 text-sm text-muted">{e.description}</p>}</div></div>
                      </div>))}</div> : <div className="text-sm text-faint">Não informado</div>}
                  </div>;
                }
                if (q.type === 'courses') {
                  const items = (v as Course[]) ?? [];
                  return <div key={q.id}><div className="mb-2 text-xs text-muted">{q.label}</div>
                    {items.length ? <div className="flex flex-wrap gap-2">{items.map((c, i) => <span key={i} className="chip"><GraduationCap size={12} className="text-lilac" /> {c.name} · {c.institution} {c.year}</span>)}</div> : <div className="text-sm text-faint">Nenhum curso informado</div>}
                  </div>;
                }
                if (q.type === 'references') {
                  const items = (v as Reference[]) ?? [];
                  return <div key={q.id}><div className="mb-2 text-xs text-muted">{q.label}</div>
                    <div className="space-y-2">{items.map((r, i) => (
                      <div key={i} className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-xl border bd bg-canvas/40 px-3.5 py-2.5 text-sm">
                        <span className="font-medium">{r.name}</span><span className="text-muted">{[r.role, r.period, r.childAge && `criança: ${r.childAge}`].filter(Boolean).join(' · ') || r.relationship}</span>
                        <a href={`tel:${r.phone}`} className="flex items-center gap-1 text-blue"><Phone size={12} /> {r.phone}</a>
                        {r.leaveReason && <span className="w-full text-xs text-muted">Motivo da saída: {r.leaveReason}</span>}
                        {showReferenceChecks && <Badge tone={refTone[p.referenceChecks[i] ?? 'pendente']} className="ml-auto">{p.referenceChecks[i] ?? 'pendente'}</Badge>}
                      </div>))}
                      {!items.length && <div className="text-sm text-faint">Nenhuma referência</div>}
                    </div>
                  </div>;
                }
                return (
                  <div key={q.id} className="grid gap-1 sm:grid-cols-[minmax(0,240px)_1fr] sm:gap-4">
                    <div className="text-xs text-muted">{q.label}{q.hidden && <span className="ml-1 text-amber">(oculta)</span>}</div>
                    <div className="text-sm">{formatAnswer(q, v)}</div>
                  </div>
                );
              })}
            </div>
          </section>
        );
      })}
      {orphan.length > 0 && <p className="text-[11px] text-faint">{orphan.length} resposta(s) de perguntas que foram excluídas do formulário ficam guardadas, mas não aparecem aqui.</p>}
    </div>
  );
}
