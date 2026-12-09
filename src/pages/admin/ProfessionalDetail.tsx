import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft, Award, Camera, BriefcaseBusiness, Copy, Eye, EyeOff, ShieldAlert, FileCheck2, Lock, Mail, MapPin, MessageCircle, Pencil, Phone, Plus, Send, Trash2, UserRound,
} from 'lucide-react';
import { Avatar, Badge, Empty, Modal, Sheet, Stars, Tabs, Toggle, useToast } from '@/components/ui';
import { ProfileAnswers } from '@/components/ProfileAnswers';
import { QuestionInput, validate } from '@/components/QuestionInput';
import { FamilyProfileCard } from '@/components/FamilyProfileCard';
import { live, pipelineService, professionalService, useDB } from '@/services';
import { remoteInvites } from '@/services/remote';
import {
  buildSnapshot, completeness, fmtDate, pAge, pCategories, pEmail, pHood, pName, pPhone, pReferences, pSalary, pYears, visibleQuestions,
} from '@/lib/profile';
import { docTone, jobTone, pipelineTone, stageTone } from '@/lib/tones';
import { resizeImage, waLink } from '@/lib/image';
import { PROFILE_STAGES, type Answers, type DocumentStatus, type ReferenceCheck } from '@/types';

type Tab = 'perfil' | 'interno' | 'documentos' | 'vagas' | 'historico';

export function ProfessionalDetail() {
  const { id } = useParams();
  const db = useDB();
  const toast = useToast();
  const navigate = useNavigate();
  const p = db.professionals.find((x) => x.id === id);
  const [tab, setTab] = useState<Tab>('perfil');
  const [note, setNote] = useState('');
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState<Answers>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [addJob, setAddJob] = useState(false);
  const [famPreview, setFamPreview] = useState(false);
  const [tagDraft, setTagDraft] = useState('');

  const participations = useMemo(() => db.candidates.filter((c) => c.professionalId === id), [db.candidates, id]);
  const history = useMemo(() => (p ? db.audit.filter((a) => a.target.includes(pName(p)) || a.actor === pName(p)) : []), [db.audit, p]);

  if (!p) return <div className="card"><Empty title="Profissional não encontrada" action={<Link to="/admin/profissionais" className="btn-ghost">Voltar ao banco</Link>} /></div>;

  const name = pName(p);
  const openJobs = db.jobs.filter((j) => (j.status === 'Aberta' || j.status === 'Pausada') && !participations.some((c) => c.jobId === j.id));
  const startEdit = () => { setDraft(structuredClone(p.answers)); setErrors({}); setEditing(true); };
  const saveEdit = () => {
    const errs = validate(visibleQuestions(db), draft);
    setErrors(errs);
    if (Object.keys(errs).length) { toast('Confira os campos destacados', 'warning'); return; }
    professionalService.updateAnswers(p.id, draft); setEditing(false); toast('Dados atualizados');
  };
  const invite = async (mode: 'wa' | 'copy') => {
    // Abre a aba antes de esperar o banco, senão o navegador bloqueia
    const w = mode === 'wa' ? window.open('', '_blank') : null;
    const token = await remoteInvites.create(p.id);
    if (!token) { w?.close(); return; }
    const link = `${window.location.origin}/convite/${token}`;
    if (w) {
      w.location.href = waLink(pPhone(p), `Olá, ${name.split(' ')[0]}! Aqui é da ${db.settings.agencyName}. Seu cadastro já está no nosso sistema novo. Crie sua senha por este link para conferir seus dados e completar o que faltar: ${link}`);
      toast('Convite aberto no WhatsApp');
    } else {
      try { await navigator.clipboard.writeText(link); toast('Link do convite copiado'); } catch { window.prompt('Copie o link do convite:', link); }
    }
  };
  const addNote = () => { if (!note.trim()) return; professionalService.addNote(p.id, note.trim()); setNote(''); toast('Nota salva (só a agência vê)'); };

  return (
    <div className="fade-in">
      <button onClick={() => navigate(-1)} className="mb-4 inline-flex items-center gap-1.5 text-sm text-muted hover:text-ink"><ArrowLeft size={15} /> Voltar</button>

      {/* Cabeçalho */}
      <div className={`card gradient-top mb-6 p-5 md:p-6 ${p.hidden ? 'border-amber/40' : ''}`}>
        {p.hidden && <div className="mb-4 flex items-center gap-2 rounded-xl bg-amber/10 px-3.5 py-2.5 text-sm text-amber"><EyeOff size={15} /> Perfil oculto: não aparece nas sugestões de vaga e não pode ser enviado a famílias.</div>}
        {live && p.consentAt === null && <div className="mb-4 flex items-center gap-2 rounded-xl bg-amber/10 px-3.5 py-2.5 text-sm text-amber"><ShieldAlert size={15} className="shrink-0" /> Ainda não autorizou o uso dos dados (cadastro importado). Evite enviar a famílias até ela entrar e aceitar.</div>}
        {p.applicationStatus !== 'Aprovada' && <div className="mb-4 rounded-xl bg-amber/10 px-3.5 py-2.5 text-sm text-amber">Inscrição {p.applicationStatus.toLowerCase()}. <Link to="/admin/inscricoes" className="underline">Ir para inscrições</Link></div>}
        <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
          <div className="flex items-start gap-4">
            <div className="relative shrink-0">
              <Avatar name={name} size="lg" src={p.photo} zoom />
              <label className="absolute -bottom-1 -right-1 flex h-7 w-7 cursor-pointer items-center justify-center rounded-full border-2 border-surface bg-blue text-fg shadow" title={p.photo ? 'Trocar foto' : 'Adicionar foto'}>
                <Camera size={13} />
                <input type="file" accept="image/*" className="hidden" onChange={async (e) => { const f = e.target.files?.[0]; if (!f) return; try { professionalService.setPhoto(p.id, await resizeImage(f)); toast('Foto atualizada'); } catch (err) { toast((err as Error).message, 'warning'); } e.target.value = ''; }} />
              </label>
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="font-display text-2xl font-semibold">{name}</h1>
                {p.hasAgencyBadge && <Badge tone="pink"><Award size={11} /> Selo CM</Badge>}
              </div>
              <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted">
                <span className="flex items-center gap-1"><MapPin size={13} /> {pHood(p)}</span><span>{pAge(p) ?? '—'} anos</span><span>{pYears(p)} anos de experiência</span>
              </div>
              <div className="mt-2.5 flex flex-wrap gap-1.5">{pCategories(p).map((c) => <span key={c} className="chip">{c}</span>)}</div>
              <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5 text-sm">
                <a href={`https://wa.me/55${pPhone(p).replace(/\D/g, '')}`} target="_blank" rel="noreferrer" className="flex items-center gap-1.5 text-green hover:underline"><MessageCircle size={14} /> {pPhone(p)}</a>
                {pEmail(p) && <a href={`mailto:${pEmail(p)}`} className="flex items-center gap-1.5 text-blue hover:underline"><Mail size={14} /> {pEmail(p)}</a>}
              </div>
            </div>
          </div>
          <div className="flex flex-wrap gap-2 lg:max-w-[340px] lg:justify-end">
            <button onClick={() => setAddJob(true)} className="btn-primary btn-sm"><BriefcaseBusiness size={14} /> Adicionar a vaga</button>
            <button onClick={() => setFamPreview(true)} className="btn-ghost btn-sm"><Eye size={14} /> Ver como família</button>
            <button onClick={startEdit} className="btn-ghost btn-sm"><Pencil size={14} /> Editar dados</button>
            <button onClick={() => { professionalService.setHidden(p.id, !p.hidden); toast(p.hidden ? 'Perfil visível de novo' : 'Perfil ocultado', 'info'); }} className="btn-ghost btn-sm">{p.hidden ? <><Eye size={14} /> Mostrar perfil</> : <><EyeOff size={14} /> Ocultar perfil</>}</button>
          </div>
        </div>
      </div>

      <div className="grid gap-6 xl:grid-cols-[1fr_340px]">
        <div className="min-w-0">
          <div className="mb-4"><Tabs value={tab} onChange={setTab} tabs={[
            { id: 'perfil', label: 'Perfil' }, { id: 'interno', label: 'Avaliação interna', count: p.internalNotes.length },
            { id: 'documentos', label: 'Documentos', count: p.documents.length }, { id: 'vagas', label: 'Vagas', count: participations.length }, { id: 'historico', label: 'Histórico' },
          ]} /></div>

          {tab === 'perfil' && <ProfileAnswers db={db} p={p} />}

          {tab === 'interno' && (
            <div className="space-y-5">
              <div className="internal p-4 md:p-5">
                <div className="mb-3 flex items-center gap-2 text-xs font-semibold text-lilac"><Lock size={13} /> Notas internas · só a agência vê</div>
                <div className="flex flex-col gap-2 sm:flex-row">
                  <textarea className="input min-h-[72px]" rows={2} placeholder="Impressões da entrevista, pontos de atenção, perfil de família ideal…" value={note} onChange={(e) => setNote(e.target.value)} />
                  <button onClick={addNote} disabled={!note.trim()} className="btn-primary shrink-0 sm:self-start"><Send size={15} /> Salvar</button>
                </div>
                <div className="mt-4 space-y-2">
                  {p.internalNotes.map((n) => (
                    <div key={n.id} className="group rounded-xl border bd bg-surface p-3.5">
                      <div className="mb-1 flex items-center justify-between text-[11px] text-faint"><span>{n.author} · {fmtDate(n.createdAt, { time: n.createdAt.length > 10 })}</span>
                        <button onClick={() => professionalService.deleteNote(p.id, n.id)} className="opacity-0 transition hover:text-red group-hover:opacity-100" aria-label="Apagar nota"><Trash2 size={13} /></button></div>
                      <p className="text-sm leading-6">{n.text}</p>
                    </div>
                  ))}
                  {!p.internalNotes.length && <p className="text-sm text-muted">Nenhuma nota ainda.</p>}
                </div>
              </div>

              <div className="card p-4 md:p-5">
                <div className="mb-3 text-sm font-semibold">Checagem de referências</div>
                <div className="space-y-3">
                  {pReferences(p).map((r, i) => (
                    <div key={i} className="rounded-xl border bd p-3.5">
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1"><span className="text-sm font-medium">{r.name}</span><span className="text-xs text-muted">{r.relationship}</span><a href={`tel:${r.phone}`} className="flex items-center gap-1 text-xs text-blue"><Phone size={11} /> {r.phone}</a>
                        <select className="input ml-auto h-9 w-auto text-xs" value={p.referenceChecks[i] ?? 'pendente'} onChange={(e) => professionalService.setReferenceCheck(p.id, i, e.target.value as ReferenceCheck)}>
                          {(['pendente', 'validada', 'sem resposta', 'negativa'] as ReferenceCheck[]).map((s) => <option key={s} value={s}>{s}</option>)}
                        </select>
                      </div>
                      <textarea className="input mt-2 min-h-[56px] text-sm" rows={2} placeholder="Resumo da conversa com a referência (interno)" defaultValue={p.referenceSummaries[i] ?? ''} onBlur={(e) => e.target.value !== (p.referenceSummaries[i] ?? '') && professionalService.setReferenceCheck(p.id, i, p.referenceChecks[i] ?? 'pendente', e.target.value)} />
                    </div>
                  ))}
                  {!pReferences(p).length && <p className="text-sm text-muted">Nenhuma referência informada.</p>}
                </div>
              </div>
            </div>
          )}

          {tab === 'documentos' && (
            <div className="card rows">
              {p.documents.map((d) => (
                <div key={d.id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
                  <FileCheck2 size={18} className="hidden shrink-0 text-blue sm:block" />
                  <div className="min-w-0 flex-1"><div className="text-sm font-medium">{d.type}</div><div className="text-xs text-faint">{d.fileName ?? 'Ainda não enviado'}{d.expiresAt && ` · validade ${fmtDate(d.expiresAt)}`}</div>
                    {d.filePath && <button onClick={async () => { const url = await professionalService.documentUrl(d.filePath); if (url) window.open(url, '_blank', 'noopener'); }} className="mt-1 text-xs font-medium text-blue hover:underline">Abrir arquivo</button>}
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge tone={docTone[d.status]}>{d.status}</Badge>
                    {d.type.toLowerCase().includes('antecedentes') && <input type="date" className="input h-9 w-auto text-xs" value={d.expiresAt ?? ''} onChange={(e) => professionalService.setDocumentStatus(p.id, d.id, d.status, e.target.value)} title="Validade" />}
                    <select className="input h-9 w-auto text-xs" value={d.status} onChange={(e) => professionalService.setDocumentStatus(p.id, d.id, e.target.value as DocumentStatus)}>
                      {(['pendente', 'enviado', 'aprovado', 'recusado'] as DocumentStatus[]).map((s) => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </div>
                </div>
              ))}
              <div className="flex flex-wrap items-center gap-2 p-4">
                <span className="text-xs text-muted">Pedir documento:</span>
                {db.settings.documentTypes.filter((t) => !p.documents.some((d) => d.type === t)).map((t) => (
                  <button key={t} onClick={() => { professionalService.requestDocument(p.id, t); toast('Documento solicitado'); }} className="chip text-muted hover:border-blue/40 hover:text-ink"><Plus size={11} /> {t}</button>
                ))}
              </div>
            </div>
          )}

          {tab === 'vagas' && (
            <div className="card rows">
              {participations.map((c) => {
                const j = db.jobs.find((x) => x.id === c.jobId); const fam = db.families.find((x) => x.id === j?.familyId);
                return j ? (
                  <Link key={c.id} to={`/admin/vagas/${j.id}`} className="flex flex-wrap items-center gap-3 p-4 transition hover:bg-blue/5">
                    <BriefcaseBusiness size={17} className="text-blue" />
                    <div className="min-w-0 flex-1"><div className="text-sm font-medium">{j.title}</div><div className="text-xs text-muted">{fam?.name} · {j.neighborhood}</div></div>
                    <Badge tone={jobTone[j.status]}>{j.status}</Badge><Badge tone={pipelineTone[c.stage]} dot>{c.stage}</Badge>
                  </Link>
                ) : null;
              })}
              {!participations.length && <Empty icon={<BriefcaseBusiness size={22} />} title="Ainda não participou de vagas" action={<button onClick={() => setAddJob(true)} className="btn-ghost">Adicionar a uma vaga</button>} />}
            </div>
          )}

          {tab === 'historico' && (
            <div className="card rows">
              {history.map((a) => <div key={a.id} className="flex gap-3 p-4 text-sm"><span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-blue" /><div><span className="font-medium">{a.actor}</span> <span className="text-muted">{a.action}</span><div className="text-[11px] text-faint">{fmtDate(a.createdAt, { time: true })}</div></div></div>)}
              <div className="flex gap-3 p-4 text-sm"><span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-faint" /><div><span className="text-muted">Cadastro criado</span><div className="text-[11px] text-faint">{fmtDate(p.createdAt)}</div></div></div>
            </div>
          )}
        </div>

        {/* Lateral interna */}
        <aside className="space-y-4">
          <div className="internal space-y-4 p-4 md:p-5">
            <div className="flex items-center gap-2 text-xs font-semibold text-lilac"><Lock size={13} /> Gestão interna</div>
            <label className="block"><span className="label">Etapa no banco</span>
              <select className="input" value={p.stage} onChange={(e) => { professionalService.setStage(p.id, e.target.value as typeof p.stage); toast('Etapa atualizada'); }}>
                {PROFILE_STAGES.map((s) => <option key={s}>{s}</option>)}
              </select>
            </label>
            <div className="flex items-center justify-between"><Badge tone={stageTone[p.stage]} dot>{p.stage}</Badge><span className="text-[11px] text-faint">Perfil {completeness(db, p)}% completo</span></div>
            <div><span className="label">Avaliação da agência</span><Stars value={p.rating} onChange={(v) => professionalService.setRating(p.id, v)} size={20} /></div>
            <Toggle checked={p.availableNow} onChange={(v) => professionalService.setAvailable(p.id, v)} label="Disponível agora" />
            <Toggle checked={p.hasAgencyBadge} onChange={(v) => professionalService.setBadge(p.id, v)} label="Selo Coração de Mãe" description="Fez curso ou treinamento da agência" />
            <div>
              <span className="label">Tags internas</span>
              <div className="flex flex-wrap gap-1.5">
                {db.settings.tags.map((t) => {
                  const on = p.tags.includes(t);
                  return <button key={t} onClick={() => professionalService.setTags(p.id, on ? p.tags.filter((x) => x !== t) : [...p.tags, t])} className={`chip transition ${on ? 'border-lilac/50 bg-lilac/15 text-ink' : 'text-faint hover:text-ink'}`}>{on ? '✓ ' : ''}{t}</button>;
                })}
              </div>
              <form className="mt-2 flex gap-1.5" onSubmit={(e) => { e.preventDefault(); const t = tagDraft.trim(); if (t && !p.tags.includes(t)) professionalService.setTags(p.id, [...p.tags, t]); setTagDraft(''); }}>
                <input className="input h-9 text-xs" placeholder="Tag só para ela…" value={tagDraft} onChange={(e) => setTagDraft(e.target.value)} />
                <button className="btn-ghost btn-sm h-9 shrink-0"><Plus size={13} /></button>
              </form>
              {p.tags.filter((t) => !db.settings.tags.includes(t)).length > 0 && <div className="mt-2 flex flex-wrap gap-1.5">{p.tags.filter((t) => !db.settings.tags.includes(t)).map((t) => <button key={t} onClick={() => professionalService.setTags(p.id, p.tags.filter((x) => x !== t))} className="chip border-lilac/50 bg-lilac/15">✓ {t}</button>)}</div>}
            </div>
            {p.photo && <button onClick={() => { professionalService.setPhoto(p.id, undefined); toast('Foto removida', 'info'); }} className="text-xs text-muted underline hover:text-red">Remover foto de perfil</button>}
            <div className="border-t bd pt-3 text-xs text-muted">Pretensão: <span className="text-ink">{pSalary(p) || '—'}</span></div>
          </div>
          <div className="card p-4 text-xs text-muted">
            <div className="mb-2 flex items-center gap-2 font-semibold text-ink"><UserRound size={14} className="text-blue" /> Acesso da profissional</div>
            Cadastrada em {fmtDate(p.createdAt)} · última atualização {fmtDate(p.updatedAt)}.
            {p.hasAccount === false && (
              <div className="mt-3 border-t bd pt-3">
                <p className="leading-5"><b className="text-ink">Ainda não tem acesso.</b> Mande o convite: ela cria a senha pelo link e já encontra este cadastro para completar.{pEmail(p) && <> Ou ela pode entrar em “Primeiro acesso” com o e-mail <b className="text-ink">{pEmail(p)}</b>.</>}</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <button onClick={() => invite('wa')} disabled={!pPhone(p)} className="btn-primary btn-sm" title={pPhone(p) ? '' : 'Cadastre o WhatsApp dela primeiro'}><MessageCircle size={13} /> Enviar convite no WhatsApp</button>
                  <button onClick={() => invite('copy')} className="btn-ghost btn-sm"><Copy size={13} /> Copiar link</button>
                </div>
              </div>
            )}
          </div>
        </aside>
      </div>

      {/* Editar dados */}
      <Sheet open={editing} onClose={() => setEditing(false)} title="Editar dados" subtitle={name} wide
        footer={<><button onClick={() => setEditing(false)} className="btn-ghost flex-1">Cancelar</button><button onClick={saveEdit} className="btn-primary flex-1">Salvar alterações</button></>}>
        <div className="space-y-8">
          {[...db.sections].filter((s) => !s.hidden).sort((a, b) => a.order - b.order).map((s) => {
            const qs = visibleQuestions(db).filter((q) => q.sectionId === s.id).sort((a, b) => a.order - b.order);
            if (!qs.length) return null;
            return <div key={s.id}><div className="mb-4 font-display text-sm font-semibold text-blue">{s.title}</div><div className="space-y-5">{qs.map((q) => <QuestionInput key={q.id} question={q} value={draft[q.id]} error={errors[q.id]} onChange={(v) => setDraft((d) => ({ ...d, [q.id]: v }))} />)}</div></div>;
          })}
        </div>
      </Sheet>

      <Modal open={addJob} onClose={() => setAddJob(false)} title="Adicionar a uma vaga">
        {p.hidden ? <p className="text-sm text-amber">Este perfil está oculto. Mostre o perfil antes de colocá-lo em uma vaga.</p> : openJobs.length ? (
          <div className="space-y-2">{openJobs.map((j) => (
            <button key={j.id} onClick={() => { pipelineService.add(j.id, p.id, 'Triagem'); setAddJob(false); toast(`Adicionada à vaga ${j.title}`); }} className="flex w-full items-center gap-3 rounded-xl border bd p-3 text-left transition hover:border-blue/40 hover:bg-blue/5">
              <BriefcaseBusiness size={16} className="text-blue" /><div className="min-w-0 flex-1"><div className="text-sm font-medium">{j.title}</div><div className="text-xs text-muted">{db.families.find((f) => f.id === j.familyId)?.name} · {j.neighborhood}</div></div><Badge tone={jobTone[j.status]}>{j.status}</Badge>
            </button>))}</div>
        ) : <p className="text-sm text-muted">Nenhuma vaga aberta disponível para ela.</p>}
      </Modal>

      <Sheet open={famPreview} onClose={() => setFamPreview(false)} title="Como a família vê" subtitle="Só as perguntas marcadas com “Família vê” no formulário">
        <FamilyProfileCard s={buildSnapshot(db, p)} reason="(Aqui aparece o motivo da indicação que você escreve na vaga.)" />
        <p className="mt-5 text-xs text-faint">Telefone, e-mail, documentos, contato das referências, pretensão e notas internas nunca aparecem para a família.</p>
      </Sheet>
    </div>
  );
}
