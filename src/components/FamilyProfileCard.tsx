import { Award, Briefcase, CalendarClock, GraduationCap, MapPin, Moon, Plane, ShieldCheck, Sparkles } from 'lucide-react';
import { Avatar } from '@/components/ui';
import type { FamilySnapshot } from '@/types';

/** Perfil como a família enxerga (camada C): sem contato, documentos, telefone de referência ou notas internas */
export function FamilyProfileCard({ s, reason, compact }: { s: FamilySnapshot; reason?: string; compact?: boolean }) {
  const facts = [
    s.regime && { icon: CalendarClock, label: s.regime },
    s.sleepOver && { icon: Moon, label: `Dorme: ${s.sleepOver}` },
    s.travel && { icon: Plane, label: `Viaja: ${s.travel}` },
    s.availableFrom && { icon: Sparkles, label: `Início: ${s.availableFrom}` },
  ].filter(Boolean) as { icon: typeof Moon; label: string }[];

  return (
    <div className="space-y-4">
      <div className="flex items-start gap-4">
        <Avatar name={s.displayName} size="xl" src={s.photo} zoom />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="font-display text-xl font-semibold">{s.displayName}</h3>
            {s.hasAgencyBadge && <span className="inline-flex items-center gap-1 rounded-full bg-pink/12 px-2 py-0.5 text-[11px] font-medium text-pink"><Award size={12} /> Selo Coração de Mãe</span>}
          </div>
          <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted">
            {s.age !== undefined && <span>{s.age} anos</span>}
            {(s.neighborhood || s.city) && <span className="flex items-center gap-1"><MapPin size={13} /> {[s.neighborhood, s.city].filter(Boolean).join(', ')}</span>}
            {s.yearsExperience !== undefined && <span>{s.yearsExperience} anos de experiência</span>}
          </div>
          {s.categories.length > 0 && <div className="mt-2 flex flex-wrap gap-1.5">{s.categories.map((c) => <span key={c} className="chip">{c}</span>)}</div>}
        </div>
      </div>

      {reason && (
        <div className="rounded-xl border border-blue/25 bg-blue/8 p-3.5">
          <div className="mb-1 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[.14em] text-blue"><Sparkles size={12} /> Por que a agência indicou</div>
          <p className="text-sm leading-6">{reason}</p>
        </div>
      )}

      {s.summary && <p className="text-sm leading-6 text-muted">{s.summary}</p>}

      {facts.length > 0 && <div className="grid grid-cols-2 gap-2">{facts.map(({ icon: Icon, label }) => <div key={label} className="flex items-center gap-2 rounded-xl border bd px-3 py-2.5 text-xs"><Icon size={14} className="shrink-0 text-lilac" /> {label}</div>)}</div>}

      {!compact && s.experiences.length > 0 && (
        <div>
          <div className="mb-2 text-xs font-semibold uppercase tracking-[.14em] text-faint">Experiências</div>
          <div className="space-y-2">{s.experiences.map((e, i) => (
            <div key={i} className="flex gap-3 rounded-xl border bd p-3"><Briefcase size={15} className="mt-0.5 shrink-0 text-blue" /><div className="min-w-0"><div className="text-sm font-medium">{e.role} <span className="font-normal text-muted">· {e.employer}</span></div><div className="text-xs text-faint">{e.period}{e.childrenAges ? ` · crianças de ${e.childrenAges}` : ''}</div>{e.description && <p className="mt-1 text-sm text-muted">{e.description}</p>}</div></div>
          ))}</div>
        </div>
      )}

      {!compact && s.courses.length > 0 && (
        <div>
          <div className="mb-2 text-xs font-semibold uppercase tracking-[.14em] text-faint">Cursos</div>
          <div className="flex flex-wrap gap-2">{s.courses.map((c, i) => <span key={i} className="chip"><GraduationCap size={12} className="text-lilac" /> {c.name} · {c.institution}</span>)}</div>
        </div>
      )}

      {!compact && s.extra.length > 0 && (
        <div className="grid gap-2 sm:grid-cols-2">{s.extra.map((x) => <div key={x.label} className="rounded-xl border bd px-3 py-2.5"><div className="text-[11px] text-faint">{x.label}</div><div className="text-sm">{x.value}</div></div>)}</div>
      )}

      <div className="flex items-center gap-2 rounded-xl bg-green/8 px-3.5 py-2.5 text-sm"><ShieldCheck size={16} className="shrink-0 text-green" /> {s.validatedReferences} de {s.totalReferences} referências confirmadas pela agência</div>
    </div>
  );
}
