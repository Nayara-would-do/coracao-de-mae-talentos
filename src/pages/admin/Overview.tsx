import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, ArrowRight, BriefcaseBusiness, CalendarCheck, ChevronRight, FileWarning, Handshake, Heart, Inbox, UserCheck, Users } from 'lucide-react';
import { Badge, PageHeader, Stat } from '@/components/ui';
import { useDB, useSession } from '@/services';
import { addDays, daysBetween, fmtDate, pCategories, pName, todayISO } from '@/lib/profile';
import { jobTone } from '@/lib/tones';
import { PIPELINE } from '@/types';

export function Overview() {
  const db = useDB();
  const session = useSession();
  const today = todayISO();
  const hour = new Date().getHours();
  const greet = hour < 12 ? 'Bom dia' : hour < 18 ? 'Boa tarde' : 'Boa noite';

  const approved = db.professionals.filter((p) => p.applicationStatus === 'Aprovada');
  const pending = db.professionals.filter((p) => p.applicationStatus === 'Pendente');
  const available = approved.filter((p) => p.availableNow && !p.hidden);
  const openJobs = db.jobs.filter((j) => j.status === 'Aberta');
  const activePlacements = db.placements.filter((p) => p.status === 'Ativa');

  const tasks = useMemo(() => {
    const t: { icon: typeof Inbox; tone: string; text: string; sub: string; to: string }[] = [];
    pending.forEach((p) => t.push({ icon: Inbox, tone: 'text-amber bg-amber/12', text: `Nova inscrição: ${pName(p)}`, sub: pCategories(p).slice(0, 2).join(', '), to: '/admin/inscricoes' }));
    db.candidates.filter((c) => ['Favorito', 'Escolhida', 'Recusado'].includes(c.familyDecision) && c.stage === 'Enviada à família').forEach((c) => {
      const j = db.jobs.find((x) => x.id === c.jobId);
      t.push({ icon: Heart, tone: 'text-lilac bg-lilac/12', text: `${db.families.find((f) => f.id === j?.familyId)?.name}: "${c.familyDecision}"`, sub: `${c.snapshot?.displayName} · ${j?.title}`, to: `/admin/vagas/${c.jobId}` });
    });
    db.candidates.filter((c) => c.stage === 'Interessada').forEach((c) => {
      const p = db.professionals.find((x) => x.id === c.professionalId); const j = db.jobs.find((x) => x.id === c.jobId);
      t.push({ icon: UserCheck, tone: 'text-blue bg-blue/12', text: `${p ? pName(p) : ''} tem interesse`, sub: j?.title ?? '', to: `/admin/vagas/${c.jobId}` });
    });
    activePlacements.forEach((pl) => pl.checkins.filter((c) => !c.done && addDays(pl.startDate, c.day) <= addDays(today, 3)).forEach((c) => {
      const p = db.professionals.find((x) => x.id === pl.professionalId);
      t.push({ icon: CalendarCheck, tone: 'text-green bg-green/12', text: `Check-in de ${c.day} dias`, sub: `${p ? pName(p) : ''} · ${fmtDate(addDays(pl.startDate, c.day))}`, to: '/admin/contratacoes' });
    }));
    approved.forEach((p) => p.documents.filter((d) => d.expiresAt && daysBetween(today, d.expiresAt) <= 30).forEach((d) => {
      t.push({ icon: FileWarning, tone: 'text-red bg-red/12', text: `${d.type} ${daysBetween(today, d.expiresAt!) < 0 ? 'vencido' : 'vence em breve'}`, sub: `${pName(p)} · ${fmtDate(d.expiresAt!)}`, to: `/admin/profissionais/${p.id}` });
    }));
    return t;
  }, [db, today]);

  const byCategory = useMemo(() => {
    const cats = db.questions.find((q) => q.core === 'categories')?.options ?? [];
    return cats.map((c) => ({ c, total: approved.filter((p) => pCategories(p).includes(c)).length, avail: available.filter((p) => pCategories(p).includes(c)).length })).filter((x) => x.total).sort((a, b) => b.total - a.total);
  }, [db]);
  const max = Math.max(1, ...byCategory.map((x) => x.total));

  return (
    <div className="fade-in">
      <PageHeader eyebrow={new Date().toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' })} title={`${greet}, ${session?.name ?? ''}`} description="O que está acontecendo na agência hoje." />

      <div className="mb-6 grid grid-cols-2 gap-3 md:gap-4 xl:grid-cols-4">
        <Link to="/admin/inscricoes"><Stat label="Inscrições aguardando" value={pending.length} tone="amber" icon={<Inbox size={15} />} hint="para aprovar ou recusar" /></Link>
        <Link to="/admin/profissionais"><Stat label="Disponíveis agora" value={available.length} tone="green" icon={<Users size={15} />} hint={`de ${approved.length} no banco`} /></Link>
        <Link to="/admin/vagas"><Stat label="Vagas abertas" value={openJobs.length} tone="blue" icon={<BriefcaseBusiness size={15} />} hint={`${db.jobs.filter((j) => j.status === 'Pausada').length} pausada(s)`} /></Link>
        <Link to="/admin/contratacoes"><Stat label="Contratações ativas" value={activePlacements.length} tone="pink" icon={<Handshake size={15} />} hint="em acompanhamento" /></Link>
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.2fr_1fr]">
        <section className="card">
          <div className="flex items-center justify-between border-b bd px-5 py-4"><h2 className="font-display font-semibold">Precisa da sua atenção</h2><Badge tone={tasks.length ? 'pink' : 'green'}>{tasks.length}</Badge></div>
          <div className="rows">
            {tasks.slice(0, 9).map((t, i) => {
              const Icon = t.icon;
              return (
                <Link key={i} to={t.to} className="flex items-center gap-3 px-5 py-3.5 transition hover:bg-blue/5">
                  <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${t.tone}`}><Icon size={16} /></span>
                  <div className="min-w-0 flex-1"><div className="truncate text-sm font-medium">{t.text}</div><div className="truncate text-xs text-muted">{t.sub}</div></div>
                  <ChevronRight size={16} className="shrink-0 text-faint" />
                </Link>
              );
            })}
            {!tasks.length && <div className="px-5 py-10 text-center text-sm text-muted">Tudo em dia por aqui. ✨</div>}
          </div>
        </section>

        <section className="card">
          <div className="flex items-center justify-between border-b bd px-5 py-4"><h2 className="font-display font-semibold">Vagas em andamento</h2><Link to="/admin/vagas" className="flex items-center gap-1 text-xs text-blue hover:underline">Ver todas <ArrowRight size={12} /></Link></div>
          <div className="rows">
            {db.jobs.filter((j) => j.status === 'Aberta' || j.status === 'Pausada').map((j) => {
              const cs = db.candidates.filter((c) => c.jobId === j.id && c.stage !== 'Descartada');
              return (
                <Link key={j.id} to={`/admin/vagas/${j.id}`} className="block px-5 py-4 transition hover:bg-blue/5">
                  <div className="flex items-start justify-between gap-3"><div className="min-w-0"><div className="truncate text-sm font-medium">{j.title}</div><div className="text-xs text-muted">{db.families.find((f) => f.id === j.familyId)?.name} · {j.neighborhood}</div></div><Badge tone={jobTone[j.status]}>{j.status}</Badge></div>
                  <div className="mt-3 flex h-1.5 gap-0.5 overflow-hidden rounded-full bg-ink/8">
                    {PIPELINE.filter((s) => s !== 'Descartada').map((s, i) => { const n = cs.filter((c) => c.stage === s).length; return n ? <div key={s} className={['bg-faint', 'bg-blue', 'bg-amber', 'bg-lilac', 'bg-lilac', 'bg-pink', 'bg-green', 'bg-green'][i]} style={{ flex: n }} title={`${s}: ${n}`} /> : null; })}
                  </div>
                  <div className="mt-1.5 text-[11px] text-faint">{cs.length} candidata(s) · {cs.filter((c) => c.snapshot).length} enviada(s) à família</div>
                </Link>
              );
            })}
          </div>
        </section>

        <section className="card p-5">
          <h2 className="mb-4 font-display font-semibold">Banco por função</h2>
          <div className="space-y-3">
            {byCategory.map((x) => (
              <div key={x.c}>
                <div className="mb-1 flex justify-between text-xs"><span>{x.c}</span><span className="font-mono text-muted"><span className="text-green">{x.avail}</span> / {x.total}</span></div>
                <div className="relative h-2 overflow-hidden rounded-full bg-ink/8"><div className="absolute inset-y-0 left-0 rounded-full bg-blue/35" style={{ width: `${(x.total / max) * 100}%` }} /><div className="absolute inset-y-0 left-0 rounded-full bg-green" style={{ width: `${(x.avail / max) * 100}%` }} /></div>
              </div>
            ))}
          </div>
          <div className="mt-4 flex gap-4 text-[11px] text-faint"><span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-green" /> disponíveis</span><span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-blue/35" /> total</span></div>
        </section>

        <section className="card">
          <div className="flex items-center justify-between border-b bd px-5 py-4"><h2 className="font-display font-semibold">Atividade recente</h2><Link to="/admin/auditoria" className="text-xs text-blue hover:underline">Auditoria</Link></div>
          <div className="rows">
            {db.audit.slice(0, 6).map((a) => (
              <div key={a.id} className="flex gap-3 px-5 py-3 text-sm"><span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-blue" /><div className="min-w-0"><span className="font-medium">{a.actor}</span> <span className="text-muted">{a.action}</span><div className="truncate text-xs text-faint">{a.target} · {fmtDate(a.createdAt, { time: true })}</div></div></div>
            ))}
          </div>
        </section>
      </div>
      {!db.settings.applicationsOpen && <div className="mt-6 flex items-center gap-2 rounded-xl border border-amber/30 bg-amber/8 px-4 py-3 text-sm text-amber"><AlertTriangle size={16} /> As inscrições estão fechadas. <Link to="/admin/formulario" className="underline">Abrir</Link></div>}
    </div>
  );
}
