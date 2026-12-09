import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { BriefcaseBusiness, Clock, Globe, MapPin, Plus, Search } from 'lucide-react';
import { Badge, Empty, PageHeader, Tabs } from '@/components/ui';
import { JobForm } from '@/components/JobForm';
import { useDB } from '@/services';
import { fmtDate } from '@/lib/profile';
import { jobTone } from '@/lib/tones';
import type { JobStatus } from '@/types';

type T = 'ativas' | JobStatus | 'todas';

export function Jobs() {
  const db = useDB();
  const navigate = useNavigate();
  const [tab, setTab] = useState<T>('ativas');
  const [q, setQ] = useState('');
  const [creating, setCreating] = useState(false);

  const list = useMemo(() => db.jobs.filter((j) => {
    if (tab === 'ativas' ? !['Aberta', 'Pausada', 'Rascunho'].includes(j.status) : tab !== 'todas' && j.status !== tab) return false;
    const fam = db.families.find((f) => f.id === j.familyId)?.name ?? '';
    return !q || `${j.title} ${j.category} ${j.neighborhood} ${fam}`.toLowerCase().includes(q.toLowerCase());
  }), [db, tab, q]);

  const count = (s: T) => db.jobs.filter((j) => (s === 'ativas' ? ['Aberta', 'Pausada', 'Rascunho'].includes(j.status) : s === 'todas' || j.status === s)).length;

  return (
    <div className="fade-in">
      <PageHeader eyebrow="Operação" title="Vagas" description="Cada vaga tem o seu processo: sugerir, triar, enviar à família, entrevistar e contratar."
        actions={<button onClick={() => setCreating(true)} className="btn-primary"><Plus size={16} /> Nova vaga</button>} />

      <div className="mb-4 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <Tabs value={tab} onChange={setTab} tabs={[{ id: 'ativas', label: 'Em andamento', count: count('ativas') }, { id: 'Preenchida', label: 'Preenchidas', count: count('Preenchida') }, { id: 'Encerrada', label: 'Encerradas', count: count('Encerrada') }, { id: 'todas', label: 'Todas', count: count('todas') }]} />
        <div className="relative md:w-72"><Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-faint" /><input className="input h-10 pl-9" placeholder="Buscar vaga ou família" value={q} onChange={(e) => setQ(e.target.value)} /></div>
      </div>

      {!list.length ? <div className="card"><Empty icon={<BriefcaseBusiness size={24} />} title="Nenhuma vaga aqui" action={<button onClick={() => setCreating(true)} className="btn-primary"><Plus size={16} /> Nova vaga</button>} /></div> : (
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {list.map((j) => {
            const cs = db.candidates.filter((c) => c.jobId === j.id && c.stage !== 'Descartada');
            const sent = cs.filter((c) => c.snapshot).length;
            const interested = cs.filter((c) => c.stage === 'Interessada').length;
            const fam = db.families.find((f) => f.id === j.familyId);
            const news = cs.filter((c) => ['Favorito', 'Escolhida', 'Recusado'].includes(c.familyDecision) && c.stage === 'Enviada à família').length;
            return (
              <Link key={j.id} to={`/admin/vagas/${j.id}`} className="card card-hover flex flex-col p-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0"><div className="font-display font-semibold">{j.title}</div><div className="mt-0.5 text-sm text-muted">{fam?.name}</div></div>
                  <Badge tone={jobTone[j.status]}>{j.status}</Badge>
                </div>
                <div className="mt-3 flex flex-wrap gap-x-3 gap-y-1 text-xs text-muted">
                  <span className="flex items-center gap-1"><MapPin size={12} /> {j.neighborhood || '—'}</span><span className="flex items-center gap-1"><Clock size={12} /> {j.regime || '—'}</span>
                  {j.publishedToProfessionals && <span className="flex items-center gap-1 text-blue"><Globe size={12} /> Divulgada</span>}
                </div>
                <div className="mt-4 grid grid-cols-3 gap-2 border-t bd pt-4 text-center">
                  <div><div className="font-mono text-lg">{cs.length}</div><div className="text-[10px] text-faint">no processo</div></div>
                  <div><div className="font-mono text-lg text-lilac">{sent}</div><div className="text-[10px] text-faint">com a família</div></div>
                  <div><div className={`font-mono text-lg ${interested ? 'text-blue' : ''}`}>{interested}</div><div className="text-[10px] text-faint">interessadas</div></div>
                </div>
                <div className="mt-3 flex items-center justify-between text-[11px] text-faint"><span>Criada {fmtDate(j.createdAt)}</span>{news > 0 && <Badge tone="pink" dot>{news} retorno(s) da família</Badge>}</div>
              </Link>
            );
          })}
        </div>
      )}
      {creating && <JobForm open onClose={() => setCreating(false)} onSaved={(id) => navigate(`/admin/vagas/${id}`)} />}
    </div>
  );
}
