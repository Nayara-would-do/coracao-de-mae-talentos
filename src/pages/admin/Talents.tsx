import { useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Award, EyeOff, Filter, MapPin, Search, SlidersHorizontal, Users, X } from 'lucide-react';
import { Avatar, Badge, Empty, PageHeader, Sheet, Stars, Toggle } from '@/components/ui';
import { useDB } from '@/services';
import { completeness, pCategories, pHood, pName, pRegime, pRegimes, pSummary, pYears, visibleQuestions } from '@/lib/profile';
import { stageTone } from '@/lib/tones';
import { PROFILE_STAGES, type Professional } from '@/types';

interface Filters {
  category: string; stage: string; regime: string; tag: string; hood: string; minYears: number;
  available: boolean; badge: boolean; validatedRef: boolean; showHidden: boolean; onlyHidden: boolean;
  custom: { qid: string; value: string }[];
}
const empty: Filters = { category: '', stage: '', regime: '', tag: '', hood: '', minYears: 0, available: false, badge: false, validatedRef: false, showHidden: false, onlyHidden: false, custom: [] };

export function Talents() {
  const db = useDB();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const search = params.get('busca') ?? '';
  const [f, setF] = useState<Filters>(empty);
  const [panel, setPanel] = useState(false);
  const set = <K extends keyof Filters>(k: K, v: Filters[K]) => setF((x) => ({ ...x, [k]: v }));

  const categories = db.questions.find((q) => q.core === 'categories')?.options ?? [];
  const regimes = db.questions.find((q) => q.core === 'regime')?.options ?? [];
  const filterable = visibleQuestions(db).filter((q) => !q.core && ['single_choice', 'multiple_choice', 'dropdown', 'yes_no'].includes(q.type));
  const hoods = useMemo(() => [...new Set(db.professionals.map(pHood).filter(Boolean))].sort(), [db.professionals]);

  const base = db.professionals.filter((p) => p.applicationStatus === 'Aprovada');
  const list = useMemo(() => {
    const s = search.toLowerCase().trim();
    return base.filter((p) => {
      if (f.onlyHidden ? !p.hidden : !f.showHidden && p.hidden) return false;
      if (s && ![pName(p), pHood(p), pSummary(p), ...pCategories(p), ...p.tags].join(' ').toLowerCase().includes(s)) return false;
      if (f.category && !pCategories(p).includes(f.category)) return false;
      if (f.stage && p.stage !== f.stage) return false;
      if (f.regime && !pRegimes(p).includes(f.regime)) return false;
      if (f.tag && !p.tags.includes(f.tag)) return false;
      if (f.hood && pHood(p) !== f.hood) return false;
      if (f.minYears && pYears(p) < f.minYears) return false;
      if (f.available && !p.availableNow) return false;
      if (f.badge && !p.hasAgencyBadge) return false;
      if (f.validatedRef && !p.referenceChecks.includes('validada')) return false;
      for (const c of f.custom) {
        const v = p.answers[c.qid];
        if (c.value === 'Sim' || c.value === 'Não') { if (v !== (c.value === 'Sim')) return false; continue; }
        if (Array.isArray(v) ? !(v as string[]).includes(c.value) : v !== c.value) return false;
      }
      return true;
    }).sort((a, b) => Number(b.availableNow) - Number(a.availableNow) || b.rating - a.rating || pName(a).localeCompare(pName(b)));
  }, [base, f, search]);

  const activeCount = [f.category, f.stage, f.regime, f.tag, f.hood, f.minYears, f.available, f.badge, f.validatedRef, f.onlyHidden].filter(Boolean).length + f.custom.length;
  const hiddenCount = base.filter((p) => p.hidden).length;

  const chips: { label: string; clear: () => void }[] = [
    f.category && { label: f.category, clear: () => set('category', '') },
    f.stage && { label: f.stage, clear: () => set('stage', '') },
    f.regime && { label: f.regime, clear: () => set('regime', '') },
    f.tag && { label: `#${f.tag}`, clear: () => set('tag', '') },
    f.hood && { label: f.hood, clear: () => set('hood', '') },
    f.minYears > 0 && { label: `${f.minYears}+ anos`, clear: () => set('minYears', 0) },
    f.available && { label: 'Disponível agora', clear: () => set('available', false) },
    f.badge && { label: 'Selo CM', clear: () => set('badge', false) },
    f.validatedRef && { label: 'Ref. validada', clear: () => set('validatedRef', false) },
    f.onlyHidden && { label: 'Só ocultas', clear: () => set('onlyHidden', false) },
    ...f.custom.map((c, i) => ({ label: `${db.questions.find((q) => q.id === c.qid)?.label ?? ''}: ${c.value}`, clear: () => set('custom', f.custom.filter((_, idx) => idx !== i)) })),
  ].filter(Boolean) as { label: string; clear: () => void }[];

  const Row = ({ p }: { p: Professional }) => (
    <tr onClick={() => navigate(`/admin/profissionais/${p.id}`)} className={`cursor-pointer border-t bd transition hover:bg-blue/5 ${p.hidden ? 'opacity-55' : ''}`}>
      <td className="py-3 pl-4 pr-3"><div className="flex items-center gap-3"><Avatar name={pName(p)} size="sm" src={p.photo} /><div className="min-w-0"><div className="flex items-center gap-1.5 truncate text-sm font-medium">{pName(p)}{p.hasAgencyBadge && <Award size={13} className="text-pink" />}{p.hidden && <EyeOff size={13} className="text-amber" />}</div><div className="text-[11px] text-faint">{pHood(p)}</div></div></div></td>
      <td className="px-3 py-3 text-xs text-muted">{pCategories(p).slice(0, 2).join(', ')}{pCategories(p).length > 2 && ` +${pCategories(p).length - 2}`}</td>
      <td className="px-3 py-3 font-mono text-xs">{pYears(p)}a</td>
      <td className="px-3 py-3 text-xs text-muted">{pRegime(p)}</td>
      <td className="px-3 py-3"><Badge tone={stageTone[p.stage]} dot>{p.stage}</Badge></td>
      <td className="px-3 py-3"><span className={`inline-flex items-center gap-1.5 text-xs ${p.availableNow ? 'text-green' : 'text-faint'}`}><span className={`h-1.5 w-1.5 rounded-full ${p.availableNow ? 'bg-green' : 'bg-faint'}`} />{p.availableNow ? 'Sim' : 'Não'}</span></td>
      <td className="px-3 py-3"><Stars value={p.rating} size={12} /></td>
      <td className="py-3 pl-3 pr-4 text-right font-mono text-[11px] text-faint">{completeness(db, p)}%</td>
    </tr>
  );

  return (
    <div className="fade-in">
      <PageHeader eyebrow="Operação" title="Banco de talentos" description={`${base.length - hiddenCount} perfis ativos${hiddenCount ? ` · ${hiddenCount} oculto(s)` : ''}`} />

      <div className="mb-3 flex gap-2">
        <div className="relative flex-1">
          <Search size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-faint" />
          <input className="input h-11 pl-10" placeholder="Nome, bairro, função, tag…" value={search} onChange={(e) => setParams(e.target.value ? { busca: e.target.value } : {}, { replace: true })} />
        </div>
        <button onClick={() => setPanel(true)} className="btn-ghost relative shrink-0"><SlidersHorizontal size={16} /> <span className="hidden sm:inline">Filtros</span>{activeCount > 0 && <span className="rounded-full bg-blue px-1.5 font-mono text-[10px] text-fg">{activeCount}</span>}</button>
      </div>

      <div className="scroll-thin -mx-1 mb-4 flex gap-2 overflow-x-auto px-1 pb-1">
        {categories.map((c) => (
          <button key={c} onClick={() => set('category', f.category === c ? '' : c)} className={`chip shrink-0 transition ${f.category === c ? 'border-blue/50 bg-blue/12 text-blue' : 'text-muted hover:text-ink'}`}>{c}</button>
        ))}
      </div>

      {chips.length > 0 && (
        <div className="mb-4 flex flex-wrap items-center gap-2">
          {chips.map((c) => <button key={c.label} onClick={c.clear} className="chip border-blue/30 bg-blue/8 text-ink">{c.label} <X size={11} /></button>)}
          <button onClick={() => setF(empty)} className="text-xs text-blue hover:underline">Limpar tudo</button>
        </div>
      )}

      <div className="mb-3 text-xs text-muted">{list.length} {list.length === 1 ? 'profissional' : 'profissionais'}</div>

      {!list.length ? <div className="card"><Empty icon={<Users size={24} />} title="Ninguém com esses filtros" text="Tente tirar algum filtro." action={<button onClick={() => { setF(empty); setParams({}); }} className="btn-ghost">Limpar filtros</button>} /></div> : (
        <>
          <div className="card hidden overflow-hidden lg:block">
            <table className="w-full text-left">
              <thead><tr className="text-[10px] uppercase tracking-[.14em] text-faint">
                <th className="py-3 pl-4 pr-3 font-semibold">Profissional</th><th className="px-3 font-semibold">Funções</th><th className="px-3 font-semibold">Exp.</th><th className="px-3 font-semibold">Regime</th><th className="px-3 font-semibold">Etapa</th><th className="px-3 font-semibold">Disponível</th><th className="px-3 font-semibold">Avaliação</th><th className="py-3 pl-3 pr-4 text-right font-semibold">Perfil</th>
              </tr></thead>
              <tbody>{list.map((p) => <Row key={p.id} p={p} />)}</tbody>
            </table>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:hidden">
            {list.map((p) => (
              <Link key={p.id} to={`/admin/profissionais/${p.id}`} className={`card card-hover block p-4 ${p.hidden ? 'opacity-60' : ''}`}>
                <div className="flex items-start gap-3">
                  <Avatar name={pName(p)} src={p.photo} />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5 font-medium">{pName(p)}{p.hasAgencyBadge && <Award size={14} className="text-pink" />}{p.hidden && <EyeOff size={13} className="text-amber" />}</div>
                    <div className="mt-0.5 flex items-center gap-1 text-xs text-muted"><MapPin size={11} /> {pHood(p)} · {pYears(p)} anos exp.</div>
                  </div>
                  <span className={`mt-1.5 h-2 w-2 rounded-full ${p.availableNow ? 'bg-green' : 'bg-faint'}`} />
                </div>
                <div className="mt-3 flex flex-wrap gap-1.5"><Badge tone={stageTone[p.stage]} dot>{p.stage}</Badge>{pCategories(p).slice(0, 2).map((c) => <span key={c} className="chip">{c}</span>)}</div>
              </Link>
            ))}
          </div>
        </>
      )}

      <Sheet open={panel} onClose={() => setPanel(false)} title="Filtros" subtitle={`${list.length} resultado(s)`}
        footer={<><button onClick={() => setF(empty)} className="btn-ghost flex-1">Limpar</button><button onClick={() => setPanel(false)} className="btn-primary flex-1">Ver {list.length}</button></>}>
        <div className="space-y-5">
          <div className="grid gap-3 sm:grid-cols-2">
            <label><span className="label">Função</span><select className="input" value={f.category} onChange={(e) => set('category', e.target.value)}><option value="">Todas</option>{categories.map((c) => <option key={c}>{c}</option>)}</select></label>
            <label><span className="label">Etapa</span><select className="input" value={f.stage} onChange={(e) => set('stage', e.target.value)}><option value="">Todas</option>{PROFILE_STAGES.map((c) => <option key={c}>{c}</option>)}</select></label>
            <label><span className="label">Disponibilidade</span><select className="input" value={f.regime} onChange={(e) => set('regime', e.target.value)}><option value="">Todos</option>{regimes.map((c) => <option key={c}>{c}</option>)}</select></label>
            <label><span className="label">Bairro</span><select className="input" value={f.hood} onChange={(e) => set('hood', e.target.value)}><option value="">Todos</option>{hoods.map((c) => <option key={c}>{c}</option>)}</select></label>
            <label><span className="label">Tag interna</span><select className="input" value={f.tag} onChange={(e) => set('tag', e.target.value)}><option value="">Todas</option>{db.settings.tags.map((c) => <option key={c}>{c}</option>)}</select></label>
            <label><span className="label">Experiência mínima</span><select className="input" value={f.minYears} onChange={(e) => set('minYears', Number(e.target.value))}><option value={0}>Qualquer</option>{[2, 5, 10, 15].map((n) => <option key={n} value={n}>{n}+ anos</option>)}</select></label>
          </div>
          <div className="space-y-3 rounded-xl border bd p-4">
            <Toggle checked={f.available} onChange={(v) => set('available', v)} label="Disponível agora" />
            <Toggle checked={f.badge} onChange={(v) => set('badge', v)} label="Com Selo Coração de Mãe" />
            <Toggle checked={f.validatedRef} onChange={(v) => set('validatedRef', v)} label="Com referência validada" />
            <Toggle checked={f.showHidden} onChange={(v) => set('showHidden', v)} label="Incluir perfis ocultos" />
            <Toggle checked={f.onlyHidden} onChange={(v) => set('onlyHidden', v)} label="Mostrar só os ocultos" />
          </div>
          <div>
            <div className="mb-1 flex items-center gap-2 text-sm font-medium"><Filter size={14} className="text-blue" /> Filtrar por resposta do formulário</div>
            <p className="mb-3 text-xs text-muted">Qualquer pergunta de escolha que você criar vira filtro aqui.</p>
            <div className="space-y-3">
              {filterable.map((q) => {
                const cur = f.custom.find((c) => c.qid === q.id)?.value ?? '';
                const opts = q.type === 'yes_no' ? ['Sim', 'Não'] : q.options;
                return (
                  <label key={q.id} className="block"><span className="label">{q.label}</span>
                    <select className="input" value={cur} onChange={(e) => set('custom', [...f.custom.filter((c) => c.qid !== q.id), ...(e.target.value ? [{ qid: q.id, value: e.target.value }] : [])])}>
                      <option value="">Tanto faz</option>{opts.map((o) => <option key={o}>{o}</option>)}
                    </select>
                  </label>
                );
              })}
            </div>
          </div>
        </div>
      </Sheet>
    </div>
  );
}
