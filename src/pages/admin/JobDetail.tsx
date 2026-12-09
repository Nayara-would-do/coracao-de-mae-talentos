import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft, Award, CalendarClock, Check, Clock, Eye, Globe, Lock, MapPin, MessageSquareQuote, Pencil, Search, Send, Sparkles, UserPlus, Wallet, X,
} from 'lucide-react';
import { Avatar, Badge, Empty, Sheet, Tabs, Toggle, useToast } from '@/components/ui';
import { JobForm } from '@/components/JobForm';
import { FamilyProfileCard } from '@/components/FamilyProfileCard';
import { jobService, pipelineService, useDB } from '@/services';
import { buildSnapshot, fmtDate, matchScore, pCategories, pHood, pName, pRegime, pYears } from '@/lib/profile';
import { familyTone, jobTone, pipelineTone } from '@/lib/tones';
import { PIPELINE, type JobCandidate, type JobStatus, type PipelineStage } from '@/types';

const BOARD: PipelineStage[] = ['Sugerida', 'Interessada', 'Triagem', 'Enviada à família', 'Entrevista', 'Diária-teste', 'Aprovada', 'Contratada'];

export function JobDetail() {
  const { id } = useParams();
  const db = useDB();
  const toast = useToast();
  const navigate = useNavigate();
  const job = db.jobs.find((j) => j.id === id);
  const [editing, setEditing] = useState(false);
  const [suggest, setSuggest] = useState(false);
  const [sq, setSq] = useState('');
  const [sendId, setSendId] = useState<string | null>(null);
  const [reason, setReason] = useState('');
  const [viewSnap, setViewSnap] = useState<JobCandidate | null>(null);
  const [mobileStage, setMobileStage] = useState<PipelineStage | 'Todas'>('Todas');
  const [showDiscarded, setShowDiscarded] = useState(false);

  const cands = useMemo(() => db.candidates.filter((c) => c.jobId === id), [db.candidates, id]);
  const suggestions = useMemo(() => {
    if (!job) return [];
    return db.professionals
      .filter((p) => p.applicationStatus === 'Aprovada' && !p.hidden && !cands.some((c) => c.professionalId === p.id))
      .filter((p) => !sq || `${pName(p)} ${pHood(p)} ${pCategories(p).join(' ')}`.toLowerCase().includes(sq.toLowerCase()))
      .map((p) => ({ p, ...matchScore(db, p, job) }))
      .sort((a, b) => b.score - a.score);
  }, [db, job, cands, sq]);

  if (!job) return <div className="card"><Empty title="Vaga não encontrada" action={<Link to="/admin/vagas" className="btn-ghost">Voltar</Link>} /></div>;
  const fam = db.families.find((f) => f.id === job.familyId);
  const sendC = cands.find((c) => c.id === sendId);
  const sendP = sendC ? db.professionals.find((p) => p.id === sendC.professionalId) : undefined;

  const openSend = (c: JobCandidate) => { setSendId(c.id); setReason(c.agencyReason); };
  const confirmSend = () => {
    if (!sendC) return;
    if (!reason.trim()) { toast('Escreva por que você indica esta profissional', 'warning'); return; }
    pipelineService.setReason(sendC.id, reason.trim()); pipelineService.sendToFamily(sendC.id);
    toast(`Perfil enviado para ${fam?.name}`); setSendId(null);
  };

  const Card = ({ c }: { c: JobCandidate }) => {
    const p = db.professionals.find((x) => x.id === c.professionalId); if (!p) return null;
    const m = matchScore(db, p, job);
    const sent = !!c.snapshot;
    return (
      <div className="rounded-xl border bd bg-surface p-3 shadow-sm transition hover:border-blue/35">
        <div className="flex items-start gap-2.5">
          <Avatar name={pName(p)} size="sm" src={p.photo} zoom />
          <div className="min-w-0 flex-1">
            <Link to={`/admin/profissionais/${p.id}`} className="flex items-center gap-1 truncate text-sm font-medium hover:text-blue">{pName(p)}{p.hasAgencyBadge && <Award size={12} className="shrink-0 text-pink" />}</Link>
            <div className="truncate text-[11px] text-muted">{pHood(p)} · {pYears(p)}a · {pRegime(p)}</div>
          </div>
          <span className={`font-mono text-[11px] ${m.score >= 70 ? 'text-green' : m.score >= 45 ? 'text-amber' : 'text-faint'}`} title={m.reasons.join(', ')}>{m.score}%</span>
        </div>
        {sent && (
          <div className="mt-2.5 rounded-lg bg-canvas/50 px-2.5 py-2">
            <div className="flex items-center justify-between gap-2"><span className="text-[10px] uppercase tracking-wider text-faint">Família</span><Badge tone={familyTone[c.familyDecision]}>{c.familyDecision}</Badge></div>
            {c.familyComment && <p className="mt-1.5 flex gap-1.5 text-xs text-muted"><MessageSquareQuote size={12} className="mt-0.5 shrink-0 text-lilac" />{c.familyComment}</p>}
            {c.interviewAt && <p className="mt-1 flex items-center gap-1.5 text-xs text-lilac"><CalendarClock size={12} /> {fmtDate(c.interviewAt, { time: true })}</p>}
          </div>
        )}
        <div className="mt-2.5 flex items-center gap-1.5">
          <select className="input h-8 flex-1 rounded-lg px-2 text-[11px]" value={c.stage} onChange={(e) => { pipelineService.move(c.id, e.target.value as PipelineStage); toast(`Movida para ${e.target.value}`); }}>
            {PIPELINE.map((s) => <option key={s}>{s}</option>)}
          </select>
          {!sent && c.stage !== 'Descartada' && c.stage !== 'Contratada' && <button onClick={() => openSend(c)} className="btn-primary h-8 min-h-0 rounded-lg px-2.5 text-[11px]" title="Enviar à família"><Send size={12} /> Enviar</button>}
          {sent && <button onClick={() => setViewSnap(c)} className="icon-btn h-8 w-8" title="Ver o que a família recebeu"><Eye size={14} /></button>}
        </div>
      </div>
    );
  };

  const active = cands.filter((c) => c.stage !== 'Descartada');
  const discarded = cands.filter((c) => c.stage === 'Descartada');
  const mobileList = mobileStage === 'Todas' ? active : cands.filter((c) => c.stage === mobileStage);

  return (
    <div className="fade-in">
      <button onClick={() => navigate('/admin/vagas')} className="mb-4 inline-flex items-center gap-1.5 text-sm text-muted hover:text-ink"><ArrowLeft size={15} /> Vagas</button>

      <div className="card gradient-top mb-6 p-5 md:p-6">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2"><h1 className="font-display text-2xl font-semibold">{job.title}</h1><Badge tone={jobTone[job.status]}>{job.status}</Badge></div>
            <Link to={`/admin/familias?f=${fam?.id}`} className="mt-1 inline-block text-sm text-blue hover:underline">{fam?.name}</Link>
            <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5 text-sm text-muted">
              <span className="flex items-center gap-1.5"><MapPin size={14} /> {job.neighborhood}</span><span className="flex items-center gap-1.5"><Clock size={14} /> {job.regime} · {job.schedule}</span>
              <span className="flex items-center gap-1.5"><Wallet size={14} /> {job.salaryRange} · {job.contractType}</span>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <select className="input h-10 w-auto" value={job.status} onChange={(e) => { jobService.setStatus(job.id, e.target.value as JobStatus); toast('Status atualizado'); }}>
              {(['Rascunho', 'Aberta', 'Pausada', 'Preenchida', 'Encerrada'] as JobStatus[]).map((s) => <option key={s}>{s}</option>)}
            </select>
            <button onClick={() => setEditing(true)} className="btn-ghost btn-sm h-10"><Pencil size={14} /> Editar</button>
            <button onClick={() => setSuggest(true)} className="btn-primary btn-sm h-10"><UserPlus size={14} /> Adicionar profissionais</button>
          </div>
        </div>
        <div className="mt-5 grid gap-4 border-t bd pt-5 lg:grid-cols-3">
          <div className="lg:col-span-2">
            {job.description && <p className="text-sm leading-6 text-muted">{job.description}</p>}
            <div className="mt-3 flex flex-wrap gap-1.5">
              {job.requirements.map((r) => <span key={r} className="chip border-blue/30 text-ink"><Check size={11} className="text-blue" /> {r}</span>)}
              {job.niceToHave.map((r) => <span key={r} className="chip text-muted"><Sparkles size={11} className="text-pink" /> {r}</span>)}
            </div>
            <div className="mt-4"><Toggle checked={job.publishedToProfessionals} onChange={(v) => jobService.update(job.id, { publishedToProfessionals: v })} label={<span className="flex items-center gap-1.5"><Globe size={14} className="text-blue" /> Divulgada para as profissionais</span>} description="Aparece na área delas, sem o nome da família" /></div>
          </div>
          {job.internalNotes && <div className="internal p-3.5 text-sm"><div className="mb-1 flex items-center gap-1.5 text-[11px] font-semibold text-lilac"><Lock size={11} /> Interno</div>{job.internalNotes}</div>}
        </div>
      </div>

      <div className="mb-3 flex items-center justify-between"><h2 className="font-display font-semibold">Processo seletivo</h2><span className="text-xs text-muted">{active.length} no processo · {cands.filter((c) => c.snapshot).length} com a família</span></div>

      {!cands.length ? (
        <div className="card"><Empty icon={<UserPlus size={24} />} title="Ninguém nesta vaga ainda" text="Veja as sugestões do banco ordenadas por aderência à vaga." action={<button onClick={() => setSuggest(true)} className="btn-primary"><Sparkles size={16} /> Ver sugestões</button>} /></div>
      ) : (
        <>
          {/* Desktop: quadro */}
          <div className="scroll-thin -mx-4 hidden overflow-x-auto px-4 pb-3 lg:block md:-mx-8 md:px-8">
            <div className="flex gap-3" style={{ minWidth: BOARD.length * 236 }}>
              {BOARD.map((s) => {
                const list = cands.filter((c) => c.stage === s);
                return (
                  <div key={s} className="w-[232px] shrink-0">
                    <div className="mb-2 flex items-center justify-between px-1"><Badge tone={pipelineTone[s]} dot>{s}</Badge><span className="font-mono text-[11px] text-faint">{list.length}</span></div>
                    <div className="min-h-[120px] space-y-2 rounded-2xl border border-dashed bd bg-canvas/30 p-2">{list.map((c) => <Card key={c.id} c={c} />)}</div>
                  </div>
                );
              })}
            </div>
          </div>
          {/* Mobile: lista por etapa */}
          <div className="lg:hidden">
            <div className="mb-3"><Tabs value={mobileStage} onChange={setMobileStage} tabs={[{ id: 'Todas' as const, label: 'Todas', count: active.length }, ...BOARD.filter((s) => cands.some((c) => c.stage === s)).map((s) => ({ id: s, label: s, count: cands.filter((c) => c.stage === s).length }))]} /></div>
            <div className="grid gap-2 sm:grid-cols-2">{mobileList.map((c) => <div key={c.id}><div className="mb-1 px-1"><Badge tone={pipelineTone[c.stage]} dot>{c.stage}</Badge></div><Card c={c} /></div>)}</div>
          </div>
          {discarded.length > 0 && (
            <div className="mt-4">
              <button onClick={() => setShowDiscarded(!showDiscarded)} className="text-xs text-muted hover:text-ink">{showDiscarded ? 'Esconder' : 'Ver'} descartadas ({discarded.length})</button>
              {showDiscarded && <div className="mt-2 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">{discarded.map((c) => <Card key={c.id} c={c} />)}</div>}
            </div>
          )}
        </>
      )}

      {editing && <JobForm open job={job} onClose={() => setEditing(false)} />}

      <Sheet open={suggest} onClose={() => setSuggest(false)} title="Adicionar profissionais" subtitle="Ordenadas por aderência à vaga (função, regime, bairro, disponibilidade)" wide>
        <div className="relative mb-4"><Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-faint" /><input className="input pl-9" placeholder="Buscar no banco" value={sq} onChange={(e) => setSq(e.target.value)} /></div>
        <div className="space-y-2">
          {suggestions.map(({ p, score, reasons }) => (
            <div key={p.id} className="flex items-center gap-3 rounded-xl border bd p-3">
              <Avatar name={pName(p)} size="sm" src={p.photo} zoom />
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5 text-sm font-medium">{pName(p)}{p.hasAgencyBadge && <Award size={12} className="text-pink" />}{!p.availableNow && <Badge>indisponível</Badge>}</div>
                <div className="truncate text-xs text-muted">{pCategories(p).join(', ')} · {pHood(p)}</div>
                <div className="mt-1 flex flex-wrap gap-1">{reasons.map((r) => <span key={r} className="rounded bg-green/10 px-1.5 py-0.5 text-[10px] text-green">{r}</span>)}</div>
              </div>
              <span className={`font-mono text-sm ${score >= 70 ? 'text-green' : score >= 45 ? 'text-amber' : 'text-faint'}`}>{score}%</span>
              <button onClick={() => { pipelineService.add(job.id, p.id); toast(`${pName(p)} adicionada`); }} className="btn-ghost btn-sm shrink-0"><UserPlus size={14} /></button>
            </div>
          ))}
          {!suggestions.length && <p className="py-8 text-center text-sm text-muted">Ninguém disponível para sugerir.</p>}
        </div>
      </Sheet>

      <Sheet open={!!sendC} onClose={() => setSendId(null)} title="Enviar perfil à família" subtitle={`${fam?.name} vai ver só o que está abaixo`} wide
        footer={<><button onClick={() => setSendId(null)} className="btn-ghost flex-1"><X size={15} /> Cancelar</button><button onClick={confirmSend} className="btn-primary flex-1"><Send size={15} /> Enviar à família</button></>}>
        {sendP && (
          <div className="space-y-5">
            <label className="block"><span className="label">Por que você indica esta profissional? *</span>
              <textarea className="input" rows={3} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Ex.: Doze anos de experiência, quatro com recém-nascidos, referências excelentes…" />
              <span className="mt-1 block text-[11px] text-faint">Aparece em destaque para a família.</span>
            </label>
            {sendP.consentAt === null && <div className="rounded-xl bg-amber/10 px-3.5 py-2.5 text-sm text-amber">Esta profissional ainda não autorizou o uso dos dados (cadastro importado). O ideal é enviar só depois que ela entrar e aceitar.</div>}
            <div className="rounded-2xl border bd p-4"><FamilyProfileCard s={buildSnapshot(db, sendP)} reason={reason || undefined} /></div>
            <p className="text-xs text-faint">O perfil é congelado no momento do envio. Se ela atualizar o cadastro depois, a família continua vendo esta versão até você reenviar.</p>
          </div>
        )}
      </Sheet>

      <Sheet open={!!viewSnap} onClose={() => setViewSnap(null)} title="O que a família recebeu" subtitle={viewSnap?.snapshot ? `Enviado em ${fmtDate(viewSnap.snapshot.sentAt)}` : ''}
        footer={viewSnap && <button onClick={() => { pipelineService.withdrawFromFamily(viewSnap.id); setViewSnap(null); toast('Perfil retirado da família', 'info'); }} className="btn-danger flex-1">Retirar da família</button>}>
        {viewSnap?.snapshot && <FamilyProfileCard s={viewSnap.snapshot} reason={viewSnap.agencyReason} />}
      </Sheet>
    </div>
  );
}
