import { useMemo, useState } from 'react';
import { Link, NavLink, Navigate, Route, Routes, useNavigate } from 'react-router-dom';
import {
  AlertCircle, ArrowRight, Camera, BriefcaseBusiness, CheckCircle2, Clock, FileText, Heart, Home, LogOut, MapPin, MessageCircle, Save, Upload, UserRound, Wallet,
} from 'lucide-react';
import { Brand } from '@/components/Brand';
import { Avatar, Badge, Empty, PageHeader, Progress, ThemeButton, Toggle, useToast } from '@/components/ui';
import { QuestionInput, validate } from '@/components/QuestionInput';
import { PhotoUpload } from '@/components/PhotoUpload';
import { waLink } from '@/lib/image';
import { auth, live, pipelineService, professionalService, useDB, useSession } from '@/services';
import { remoteInvites } from '@/services/remote';
import { completeness, fmtDate, isAnswered, matchScore, pName, visibleQuestions } from '@/lib/profile';
import { docTone, pipelineForProfessional } from '@/lib/tones';
import type { Answers, Job, Professional } from '@/types';

const nav = [
  { to: '/profissional', label: 'Início', icon: Home, end: true },
  { to: '/profissional/vagas', label: 'Vagas', icon: BriefcaseBusiness },
  { to: '/profissional/perfil', label: 'Meu perfil', icon: UserRound },
  { to: '/profissional/documentos', label: 'Documentos', icon: FileText },
];

export function ProfessionalPortal() {
  const db = useDB();
  const session = useSession();
  const navigate = useNavigate();
  const p = db.professionals.find((x) => x.id === session?.userId);
  if (!p) return <Navigate to="/login" replace />;
  const first = pName(p).split(' ')[0];

  return (
    <div className="app-bg min-h-screen pb-24 md:pb-10">
      <header className="sticky top-0 z-30 border-b bd bg-canvas/80 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-5xl items-center gap-4 px-5">
          <Brand />
          <nav className="ml-6 hidden gap-1 md:flex">
            {nav.map(({ to, label, end }) => <NavLink key={to} to={to} end={end} className={({ isActive }) => `rounded-xl px-3.5 py-2 text-sm transition ${isActive ? 'bg-blue/12 font-medium text-ink' : 'text-muted hover:text-ink'}`}>{label}</NavLink>)}
          </nav>
          <div className="ml-auto flex items-center gap-1">
            <ThemeButton />
            <button onClick={() => { auth.signOut(); navigate('/login'); }} className="icon-btn" title="Sair"><LogOut size={18} /></button>
            <Avatar name={pName(p)} size="sm" src={p.photo} zoom />
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-5xl px-5 py-6 md:py-10">
        {!p.photo && <Link to="/profissional/perfil" className="mb-6 flex items-center gap-3 rounded-2xl border border-pink/30 bg-pink/8 p-4 text-sm"><Camera size={18} className="shrink-0 text-pink" /><span><b>Coloque sua foto de perfil:</b> foto de rosto, com blusa branca e fundo branco. <span className="text-muted">As famílias se sentem mais seguras quando veem quem vai cuidar da casa.</span></span><ArrowRight size={15} className="ml-auto shrink-0 text-faint" /></Link>}
        <Routes>
          <Route index element={<HomeTab p={p} first={first} />} />
          <Route path="vagas" element={<JobsTab p={p} />} />
          <Route path="perfil" element={<ProfileTab p={p} />} />
          <Route path="documentos" element={<DocsTab p={p} />} />
        </Routes>
      </main>
      <nav className="safe-bottom fixed inset-x-0 bottom-0 z-30 flex border-t bd bg-surface/95 backdrop-blur-xl md:hidden">
        {nav.map(({ to, label, icon: Icon, end }) => (
          <NavLink key={to} to={to} end={end} className={({ isActive }) => `flex min-h-[60px] flex-1 flex-col items-center justify-center gap-1 text-[11px] ${isActive ? 'text-blue' : 'text-muted'}`}><Icon size={19} />{label}</NavLink>
        ))}
      </nav>
    </div>
  );
}

function HomeTab({ p, first }: { p: Professional; first: string }) {
  const db = useDB();
  const toast = useToast();
  const pct = completeness(db, p);
  const mine = db.candidates.filter((c) => c.professionalId === p.id);
  const openJobs = db.jobs.filter((j) => j.status === 'Aberta' && j.publishedToProfessionals && !mine.some((c) => c.jobId === j.id));
  const recommended = openJobs.map((j) => ({ j, s: matchScore(db, p, j).score })).sort((a, b) => b.s - a.s).slice(0, 3);
  const missing = visibleQuestions(db).filter((q) => q.required && !isAnswered(q, p.answers[q.id]));
  const pendingDocs = p.documents.filter((d) => d.status === 'pendente' || d.status === 'recusado');

  const status = p.applicationStatus === 'Pendente'
    ? { tone: 'amber' as const, icon: Clock, title: 'Cadastro em análise', text: 'A agência está olhando suas informações. Você recebe uma mensagem no WhatsApp com o próximo passo.' }
    : p.applicationStatus === 'Recusada'
      ? { tone: 'red' as const, icon: AlertCircle, title: 'Cadastro não aprovado agora', text: p.rejectionReason ?? 'Fale com a agência para entender o motivo.' }
      : { tone: 'green' as const, icon: CheckCircle2, title: 'Seu perfil está no banco de talentos', text: 'A agência pode indicar você para famílias. Mantenha seus dados atualizados.' };
  const [agree, setAgree] = useState(false);
  const StatusIcon = status.icon;
  const statusCls = { amber: 'border-amber/30 bg-amber/8 text-amber', red: 'border-red/30 bg-red/8 text-red', green: 'border-green/30 bg-green/8 text-green' }[status.tone];

  return (
    <div className="fade-in space-y-6">
      <div className="flex items-center gap-4"><Avatar name={pName(p)} size="lg" src={p.photo} zoom /><div><div className="eyebrow mb-1">Minha área</div><h1 className="font-display text-2xl font-semibold md:text-3xl">Olá, {first}!</h1></div></div>
      {live && p.consentAt === null && (
        <div className="card gradient-top p-4 md:p-5">
          <div className="font-semibold">Bem-vinda ao sistema novo da {db.settings.agencyName}!</div>
          <p className="mt-1 text-sm leading-6 text-muted">Seu cadastro veio do nosso atendimento pelo WhatsApp. Confira seus dados em “Meu perfil” e complete o que faltar. Antes, confirme a autorização abaixo.</p>
          <label className="mt-3 flex cursor-pointer items-start gap-3 text-sm">
            <input type="checkbox" className="mt-0.5 h-5 w-5 shrink-0 accent-[rgb(var(--blue))]" checked={agree} onChange={(e) => setAgree(e.target.checked)} />
            <span className="leading-6 text-muted">Autorizo a {db.settings.agencyName} a guardar meus dados para me indicar a vagas. Meu telefone, e-mail, documentos e o contato das minhas referências <b className="text-ink">nunca</b> são mostrados às famílias.</span>
          </label>
          <button disabled={!agree} onClick={async () => { await remoteInvites.giveConsent(); toast('Obrigada! Autorização registrada'); }} className="btn-primary btn-sm mt-3">Confirmar</button>
        </div>
      )}

      <div className={`flex gap-3 rounded-2xl border p-4 md:p-5 ${statusCls}`}>
        <StatusIcon size={22} className="shrink-0" />
        <div><div className="font-semibold text-ink">{status.title}</div><p className="mt-1 text-sm leading-6 text-muted">{status.text}</p></div>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <div className="card p-5">
          <div className="flex items-center justify-between"><span className="text-sm font-semibold">Seu perfil</span><span className="font-mono text-sm">{pct}%</span></div>
          <div className="mt-3"><Progress value={pct} tone={pct === 100 ? 'green' : 'blue'} /></div>
          <p className="mt-3 text-xs text-muted">{missing.length ? `Falta responder ${missing.length} pergunta(s) obrigatória(s).` : pct < 100 ? 'Perfis completos aparecem melhor para as famílias.' : 'Perfil completo. Ótimo!'}</p>
          <Link to="/profissional/perfil" className="btn-ghost btn-sm mt-4">Atualizar perfil <ArrowRight size={13} /></Link>
        </div>
        <div className="card p-5">
          <div className="text-sm font-semibold">Disponibilidade</div>
          <div className="mt-3"><Toggle checked={p.availableNow} onChange={(v) => { professionalService.setAvailable(p.id, v); toast(v ? 'Você aparece como disponível' : 'Você aparece como indisponível', 'info'); }} label={p.availableNow ? 'Estou disponível para novas vagas' : 'Não estou procurando agora'} description="A agência vê isso na hora de indicar." /></div>
          {pendingDocs.length > 0 && <Link to="/profissional/documentos" className="mt-4 flex items-center gap-2 rounded-xl bg-amber/10 px-3 py-2.5 text-xs text-amber"><FileText size={14} /> {pendingDocs.length} documento(s) para enviar</Link>}
        </div>
      </div>

      <section>
        <div className="mb-3 flex items-center justify-between"><h2 className="font-display font-semibold">Minhas candidaturas</h2></div>
        {mine.length ? (
          <div className="card rows">
            {mine.map((c) => {
              const j = db.jobs.find((x) => x.id === c.jobId); const st = pipelineForProfessional[c.stage];
              return j ? <div key={c.id} className="flex items-center gap-3 p-4"><BriefcaseBusiness size={17} className="shrink-0 text-blue" /><div className="min-w-0 flex-1"><div className="truncate text-sm font-medium">{j.title}</div><div className="text-xs text-muted">{j.neighborhood} · atualizado {fmtDate(c.updatedAt)}</div></div><Badge tone={st.tone} dot>{st.label}</Badge></div> : null;
            })}
          </div>
        ) : <div className="card"><Empty icon={<Heart size={22} />} title="Nenhuma candidatura ainda" text="Veja as vagas abertas e mostre interesse nas que combinam com você." /></div>}
      </section>

      {recommended.length > 0 && p.applicationStatus === 'Aprovada' && (
        <section>
          <div className="mb-3 flex items-center justify-between"><h2 className="font-display font-semibold">Vagas para você</h2><Link to="/profissional/vagas" className="text-xs text-blue hover:underline">Ver todas</Link></div>
          <div className="grid gap-3 md:grid-cols-3">{recommended.map(({ j }) => <JobCard key={j.id} j={j} p={p} compact />)}</div>
        </section>
      )}

      <a href={waLink(db.settings.whatsapp, `Olá! Aqui é ${pName(p)}, tenho cadastro na agência.`)} target="_blank" rel="noreferrer" className="card card-hover flex items-center gap-3 p-4 text-sm"><MessageCircle size={18} className="text-green" /> Dúvidas? Fale com a agência pelo WhatsApp <ArrowRight size={14} className="ml-auto text-faint" /></a>
    </div>
  );
}

function JobCard({ j, p, compact }: { j: Job; p: Professional; compact?: boolean }) {
  const db = useDB();
  const toast = useToast();
  const c = db.candidates.find((x) => x.jobId === j.id && x.professionalId === p.id);
  const canApply = p.applicationStatus === 'Aprovada';
  return (
    <div className="card flex flex-col p-5">
      <div className="flex items-start justify-between gap-2"><div className="font-display font-semibold">{j.title}</div>{c && <Badge tone={pipelineForProfessional[c.stage].tone}>{pipelineForProfessional[c.stage].label}</Badge>}</div>
      <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-xs text-muted">
        <span className="flex items-center gap-1"><MapPin size={12} /> {j.neighborhood}</span><span className="flex items-center gap-1"><Clock size={12} /> {j.regime}</span>{!compact && <span className="flex items-center gap-1"><Wallet size={12} /> {j.salaryRange}</span>}
      </div>
      {!compact && <>
        {j.schedule && <p className="mt-3 text-sm text-muted">{j.schedule}</p>}
        {j.description && <p className="mt-2 text-sm leading-6">{j.description}</p>}
        {j.requirements.length > 0 && <div className="mt-3 flex flex-wrap gap-1.5">{j.requirements.map((r) => <span key={r} className="chip">{r}</span>)}</div>}
      </>}
      <div className="mt-auto pt-4">
        {!c ? <button disabled={!canApply} onClick={() => { pipelineService.expressInterest(j.id, p.id); toast('Interesse enviado à agência'); }} className="btn-primary btn-sm w-full"><Heart size={14} /> Tenho interesse</button>
          : c.stage === 'Interessada' ? <button onClick={() => { pipelineService.withdrawInterest(j.id, p.id); toast('Interesse retirado', 'info'); }} className="btn-ghost btn-sm w-full">Retirar interesse</button>
            : <div className="text-center text-xs text-muted">A agência está cuidando do processo</div>}
        {!canApply && !c && <p className="mt-2 text-center text-[11px] text-faint">Disponível depois que seu cadastro for aprovado</p>}
      </div>
    </div>
  );
}

function JobsTab({ p }: { p: Professional }) {
  const db = useDB();
  const jobs = useMemo(() => db.jobs.filter((j) => j.status === 'Aberta' && j.publishedToProfessionals).map((j) => ({ j, s: matchScore(db, p, j).score })).sort((a, b) => b.s - a.s), [db, p]);
  return (
    <div className="fade-in">
      <PageHeader eyebrow="Oportunidades" title="Vagas abertas" description="Mostre interesse e a agência avalia se o seu perfil combina. O nome da família só é passado na hora certa." />
      {jobs.length ? <div className="grid gap-4 md:grid-cols-2">{jobs.map(({ j }) => <JobCard key={j.id} j={j} p={p} />)}</div> : <div className="card"><Empty icon={<BriefcaseBusiness size={22} />} title="Nenhuma vaga aberta agora" text="Assim que surgir, aparece aqui." /></div>}
    </div>
  );
}

function ProfileTab({ p }: { p: Professional }) {
  const db = useDB();
  const toast = useToast();
  const [draft, setDraft] = useState<Answers>(() => structuredClone(p.answers));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const dirty = JSON.stringify(draft) !== JSON.stringify(p.answers);
  const sections = [...db.sections].filter((s) => !s.hidden).sort((a, b) => a.order - b.order);
  const qs = visibleQuestions(db);
  const save = () => {
    const errs = validate(qs, draft); setErrors(errs);
    if (Object.keys(errs).length) { toast('Confira os campos destacados', 'warning'); document.getElementById(`q-${Object.keys(errs)[0]}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' }); return; }
    professionalService.updateAnswers(p.id, draft); toast('Perfil atualizado');
  };
  return (
    <div className="fade-in">
      <PageHeader eyebrow="Meu perfil" title="Minhas informações" description="Mantenha tudo atualizado. Telefone, e-mail e o contato das referências ficam só com a agência." />
      <div className="space-y-5">
        <section className="card p-5 md:p-7"><PhotoUpload name={pName(p)} src={p.photo} onChange={(v) => { professionalService.setPhoto(p.id, v); toast(v ? 'Foto atualizada' : 'Foto removida'); }} hint="Foto de rosto, com blusa branca e fundo branco. É a primeira coisa que a família vê." /></section>
        {sections.map((s) => {
          const list = qs.filter((q) => q.sectionId === s.id).sort((a, b) => a.order - b.order);
          if (!list.length) return null;
          return (
            <section key={s.id} className="card p-5 md:p-7">
              <h2 className="font-display text-lg font-semibold">{s.title}</h2>
              {s.description && <p className="mt-1 text-sm text-muted">{s.description}</p>}
              <div className="mt-5 space-y-6">{list.map((q) => <div key={q.id} id={`q-${q.id}`}><QuestionInput question={q} value={draft[q.id]} error={errors[q.id]} onChange={(v) => setDraft((d) => ({ ...d, [q.id]: v }))} /></div>)}</div>
            </section>
          );
        })}
      </div>
      {dirty && (
        <div className="fade-in fixed inset-x-0 bottom-[60px] z-30 border-t bd bg-surface/95 px-5 py-3 backdrop-blur-xl md:bottom-0">
          <div className="mx-auto flex max-w-5xl items-center gap-3"><span className="hidden text-sm text-muted sm:inline">Você tem alterações não salvas</span>
            <button onClick={() => setDraft(structuredClone(p.answers))} className="btn-ghost ml-auto">Descartar</button><button onClick={save} className="btn-primary"><Save size={15} /> Salvar</button></div>
        </div>
      )}
    </div>
  );
}

function DocsTab({ p }: { p: Professional }) {
  const toast = useToast();
  const statusText: Record<string, string> = { pendente: 'Falta enviar', enviado: 'Em análise', aprovado: 'Aprovado', recusado: 'Envie novamente' };
  return (
    <div className="fade-in">
      <PageHeader eyebrow="Documentos" title="Meus documentos" description="Envie foto ou PDF. Os documentos ficam guardados com segurança e só a agência vê." />
      <div className="card rows">
        {p.documents.map((d) => (
          <div key={d.id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center md:p-5">
            <div className="flex min-w-0 flex-1 items-center gap-3"><FileText size={18} className="shrink-0 text-blue" /><div className="min-w-0"><div className="text-sm font-medium">{d.type}</div><div className="truncate text-xs text-muted">{d.fileName ?? 'Nenhum arquivo'}{d.expiresAt && ` · válido até ${fmtDate(d.expiresAt)}`}</div></div></div>
            <Badge tone={docTone[d.status]}>{statusText[d.status]}</Badge>
            {d.status !== 'aprovado' && (
              <label className="btn-ghost btn-sm cursor-pointer"><Upload size={14} /> Enviar arquivo
                <input type="file" accept="image/*,application/pdf" className="hidden" onChange={async (e) => { const f = e.target.files?.[0]; if (!f) return; if (f.size > 10 * 1024 * 1024) { toast('Arquivo muito grande (máximo 10 MB)', 'warning'); return; } const ok = await professionalService.uploadDocument(p.id, d.id, f); if (ok) toast('Arquivo enviado para análise'); e.target.value = ''; }} />
              </label>
            )}
          </div>
        ))}
        {!p.documents.length && <Empty title="Nenhum documento pedido" />}
      </div>
      {!live && <p className="mt-3 text-xs text-faint">Nesta demonstração o arquivo não sai do seu aparelho; só o nome é registrado.</p>}
    </div>
  );
}
