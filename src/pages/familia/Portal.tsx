import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { Award, Check, Heart, HeartHandshake, LogOut, MapPin, MessageCircle, ShieldCheck, Sparkles, ThumbsDown, UserRound, Users } from 'lucide-react';
import { Brand } from '@/components/Brand';
import { Avatar, Badge, Empty, Modal, Sheet, Tabs, ThemeButton, useToast } from '@/components/ui';
import { FamilyProfileCard } from '@/components/FamilyProfileCard';
import { auth, familyService, live, pipelineService, useDB, useSession } from '@/services';
import { remoteFiles } from '@/services/remote';
import { sb } from '@/services/supabase';
import { PhotoUpload } from '@/components/PhotoUpload';
import { waLink } from '@/lib/image';
import { familyTone } from '@/lib/tones';
import type { JobCandidate } from '@/types';

// Atendimento da família é pelo WhatsApp da agência (mensagem já vem preenchida com a vaga ou o perfil).
export function FamilyPortal() {
  const db = useDB();
  const session = useSession();
  const navigate = useNavigate();
  const toast = useToast();
  const [profile, setProfile] = useState(false);
  const [nameDraft, setNameDraft] = useState<string | null>(null);
  const fam = db.families.find((f) => f.id === session?.userId);
  if (!fam) return <Navigate to="/login" replace />;
  const saveName = async () => {
    const v = (nameDraft ?? '').trim(); if (!v) return;
    if (live) { const { error } = await sb.from('families').update({ contact_name: v }).eq('id', fam.id); if (error) { toast('Não foi possível salvar o nome', 'warning'); return; } }
    familyService.update(fam.id, { contactName: v }); setNameDraft(null); toast('Nome atualizado');
  };
  const wa = waLink(db.settings.whatsapp, `Olá! Aqui é ${fam.contactName || fam.name}, da ${fam.name}.`);

  return (
    <div className="app-bg min-h-screen pb-24 md:pb-10">
      <header className="sticky top-0 z-30 border-b bd bg-canvas/80 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-5xl items-center gap-3 px-5">
          <Brand />
          <a href={wa} target="_blank" rel="noreferrer" className="btn-ghost btn-sm ml-auto hidden md:inline-flex"><MessageCircle size={14} className="text-green" /> Falar com a agência</a>
          <div className="ml-auto flex items-center gap-1 md:ml-0">
            <ThemeButton />
            <button onClick={() => { auth.signOut(); navigate('/login'); }} className="icon-btn" title="Sair"><LogOut size={18} /></button>
            <button onClick={() => setProfile(true)} className="rounded-full" title="Meu perfil"><Avatar name={fam.contactName || fam.name} size="sm" src={fam.photo} /></button>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-5xl px-5 py-6 md:py-10">
        <Selection familyId={fam.id} contact={fam.contactName.split(' ')[0] || fam.name} />
      </main>
      <nav className="safe-bottom fixed inset-x-0 bottom-0 z-30 flex border-t bd bg-surface/95 backdrop-blur-xl md:hidden">
        <span className="flex min-h-[60px] flex-1 flex-col items-center justify-center gap-1 text-[11px] text-blue"><Users size={19} />Minha seleção</span>
        <button onClick={() => setProfile(true)} className="flex min-h-[60px] flex-1 flex-col items-center justify-center gap-1 text-[11px] text-muted"><UserRound size={19} />Meu perfil</button>
        <a href={wa} target="_blank" rel="noreferrer" className="flex min-h-[60px] flex-1 flex-col items-center justify-center gap-1 text-[11px] text-muted"><MessageCircle size={19} className="text-green" />Falar com a agência</a>
      </nav>

      <Sheet open={profile} onClose={() => setProfile(false)} title="Meu perfil" subtitle={fam.name}>
        <div className="space-y-6">
          <PhotoUpload name={fam.contactName || fam.name} src={fam.photo} hint="Opcional. Ajuda a agência a reconhecer você."
            onChange={(v) => { if (live) void remoteFiles.setFamilyPhoto(fam.id, v); else familyService.update(fam.id, { photo: v }); toast(v ? 'Foto atualizada' : 'Foto removida'); }} />
          <div className="card rows text-sm">
            <div className="px-4 py-3">
              <span className="label">Seu nome</span>
              <div className="flex gap-2"><input className="input h-10" value={nameDraft ?? fam.contactName} onChange={(e) => setNameDraft(e.target.value)} />
                {nameDraft !== null && nameDraft.trim() !== fam.contactName && <button onClick={saveName} className="btn-primary btn-sm h-10 shrink-0">Salvar</button>}</div>
            </div>
            {[['Família', fam.name], ['E-mail', fam.email], ['Telefone', fam.phone], ['Bairro', fam.neighborhood]].map(([k, v]) => (
              <div key={k} className="flex justify-between gap-3 px-4 py-3"><span className="text-muted">{k}</span><span className="text-right">{v || '—'}</span></div>
            ))}
          </div>
          <p className="text-xs text-muted">Para mudar os outros dados, <a href={wa} target="_blank" rel="noreferrer" className="text-blue hover:underline">fale com a agência</a>.</p>
        </div>
      </Sheet>
    </div>
  );
}

function Selection({ familyId, contact }: { familyId: string; contact: string }) {
  const db = useDB();
  const toast = useToast();
  const fam = db.families.find((f) => f.id === familyId)!;
  const jobs = db.jobs.filter((j) => j.familyId === familyId && j.status !== 'Rascunho');
  const [jobId, setJobId] = useState(jobs.find((j) => j.status === 'Aberta')?.id ?? jobs[0]?.id ?? '');
  const [open, setOpen] = useState<JobCandidate | null>(null);
  const [action, setAction] = useState<{ c: JobCandidate; kind: 'recusar' | 'escolher' } | null>(null);
  const [comment, setComment] = useState('');

  const job = jobs.find((j) => j.id === jobId);
  // A família só vê quem a agência enviou (snapshot). Interessadas e sugeridas nunca aparecem aqui.
  const cands = db.candidates.filter((c) => c.jobId === jobId && c.snapshot && c.stage !== 'Descartada');
  const chosen = cands.find((c) => c.familyDecision === 'Escolhida');
  const askWa = (c: JobCandidate) => waLink(db.settings.whatsapp, `Olá! Aqui é ${fam.contactName || fam.name}, da ${fam.name}. Tenho uma dúvida sobre ${c.snapshot?.displayName} para a vaga "${job?.title}".`);

  const view = (c: JobCandidate) => { if (c.familyDecision === 'Novo') pipelineService.familyDecide(c.id, 'Visualizado'); setOpen(c); };
  const fav = (c: JobCandidate) => { const on = c.familyDecision === 'Favorito'; pipelineService.familyDecide(c.id, on ? 'Visualizado' : 'Favorito'); toast(on ? 'Removida dos favoritos' : 'Adicionada aos favoritos', 'info'); };
  const confirm = () => {
    if (!action) return;
    if (action.kind === 'recusar') { pipelineService.familyDecide(action.c.id, 'Recusado', comment); toast('Obrigado pelo retorno. A agência vai buscar outros perfis.', 'info'); }
    if (action.kind === 'escolher') { pipelineService.familyDecide(action.c.id, 'Escolhida', comment); toast('A agência vai entrar em contato para os próximos passos'); }
    setAction(null); setOpen(null); setComment('');
  };

  return (
    <div className="fade-in space-y-6">
      <div><div className="eyebrow mb-2">Minha seleção</div><h1 className="font-display text-2xl font-semibold md:text-3xl">Olá, {contact}</h1><p className="mt-1.5 text-sm text-muted">Aqui estão as profissionais que a Coração de Mãe selecionou para a sua família.</p></div>

      {jobs.length > 1 && <Tabs value={jobId} onChange={setJobId} tabs={jobs.map((j) => ({ id: j.id, label: j.title, count: db.candidates.filter((c) => c.jobId === j.id && c.snapshot && c.stage !== 'Descartada').length }))} />}

      {job ? (
        <div className="card flex flex-col gap-3 p-4 md:flex-row md:items-center md:p-5">
          <div className="min-w-0 flex-1"><div className="font-display font-semibold">{job.title}</div><div className="mt-0.5 flex flex-wrap gap-x-3 text-xs text-muted"><span className="flex items-center gap-1"><MapPin size={12} /> {job.neighborhood}</span><span>{job.regime} · {job.schedule}</span></div></div>
          <Badge tone={job.status === 'Aberta' ? 'green' : job.status === 'Preenchida' ? 'pink' : 'amber'} dot>{job.status === 'Aberta' ? 'Seleção em andamento' : job.status}</Badge>
        </div>
      ) : <div className="card"><Empty icon={<HeartHandshake size={24} />} title="Nenhuma vaga ainda" text="Converse com a agência para abrir a sua vaga." /></div>}

      {chosen && <div className="flex gap-3 rounded-2xl border border-green/30 bg-green/8 p-4 text-sm"><Check size={20} className="shrink-0 text-green" /><div><b>Escolha registrada: {chosen.snapshot?.displayName}</b> <span className="text-muted">A agência vai entrar em contato para combinar os próximos passos.</span></div></div>}

      {job && !cands.length && <div className="card"><Empty icon={<Sparkles size={24} />} title="Estamos selecionando as profissionais" text="Assim que tivermos perfis com a cara da sua família, eles aparecem aqui." /></div>}

      <div className="grid gap-4 md:grid-cols-2">
        {cands.map((c) => {
          const s = c.snapshot!;
          return (
            <div key={c.id} className={`card flex flex-col p-5 ${c.familyDecision === 'Recusado' ? 'opacity-60' : ''} ${c.familyDecision === 'Escolhida' ? 'border-green/50' : ''}`}>
              <div className="flex items-start gap-4">
                <Avatar name={s.displayName} size="lg" src={s.photo} zoom />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5"><span className="font-display text-lg font-semibold">{s.displayName}</span>{s.hasAgencyBadge && <Award size={15} className="text-pink" />}</div>
                  <div className="text-sm text-muted">{[s.age !== undefined && `${s.age} anos`, s.neighborhood, s.yearsExperience !== undefined && `${s.yearsExperience} anos de exp.`].filter(Boolean).join(' · ')}</div>
                  <div className="mt-2"><Badge tone={familyTone[c.familyDecision]} dot>{c.familyDecision === 'Novo' ? 'Novo perfil' : c.familyDecision}</Badge></div>
                </div>
                <button onClick={() => fav(c)} disabled={c.familyDecision === 'Escolhida' || c.familyDecision === 'Recusado'} className={`icon-btn ${c.familyDecision === 'Favorito' ? 'text-pink' : ''}`} aria-label="Favoritar"><Heart size={20} className={c.familyDecision === 'Favorito' ? 'fill-pink' : ''} /></button>
              </div>
              {c.agencyReason && <div className="mt-4 rounded-xl bg-blue/8 px-3.5 py-3 text-sm leading-6"><p className="line-clamp-3"><Sparkles size={13} className="mr-1.5 inline text-blue" />{c.agencyReason}</p></div>}
              <div className="mt-3 flex items-center gap-2 text-xs text-muted"><ShieldCheck size={14} className="text-green" /> {s.validatedReferences}/{s.totalReferences} referências confirmadas</div>
              <div className="mt-auto pt-5"><button onClick={() => view(c)} className="btn-primary btn-sm w-full">Ver perfil completo</button></div>
            </div>
          );
        })}
      </div>

      <Sheet open={!!open} onClose={() => setOpen(null)} title="Perfil da profissional" subtitle={job?.title}
        footer={open && <>
          <a href={askWa(open)} target="_blank" rel="noreferrer" className="btn-ghost flex-1"><MessageCircle size={15} className="text-green" /> Tirar dúvida</a>
          {!['Escolhida', 'Recusado'].includes(open.familyDecision) && <>
            <button onClick={() => { setAction({ c: open, kind: 'recusar' }); setComment(''); }} className="btn-ghost flex-1"><ThumbsDown size={15} /> Não combina</button>
            <button onClick={() => { setAction({ c: open, kind: 'escolher' }); setComment(''); }} className="btn-pink flex-1"><Check size={15} /> Quero esta</button>
          </>}
        </>}>
        {open?.snapshot && <FamilyProfileCard s={open.snapshot} reason={open.agencyReason} />}
        <p className="mt-5 text-xs text-faint">Toque na foto para ampliar. Por segurança, o contato com a profissional é feito pela agência.</p>
      </Sheet>

      <Modal open={!!action} onClose={() => setAction(null)}
        title={action?.kind === 'recusar' ? 'O que não combinou?' : `Escolher ${action?.c.snapshot?.displayName}?`}
        footer={<><button onClick={() => setAction(null)} className="btn-ghost">Cancelar</button><button onClick={confirm} className={action?.kind === 'escolher' ? 'btn-pink' : 'btn-primary'}>{action?.kind === 'recusar' ? 'Enviar retorno' : 'Confirmar escolha'}</button></>}>
        {action?.kind === 'escolher' && <p className="mb-3 text-sm text-muted">A agência recebe sua escolha e entra em contato para combinar os próximos passos.</p>}
        <label className="block"><span className="label">{action?.kind === 'recusar' ? 'Conte para a agência (ajuda a acertar nos próximos perfis)' : 'Comentário (opcional)'}</span><textarea className="input" rows={3} value={comment} onChange={(e) => setComment(e.target.value)} /></label>
      </Modal>
    </div>
  );
}
