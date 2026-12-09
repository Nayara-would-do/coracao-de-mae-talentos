import { useMemo, useState } from 'react';
import {
  ArrowDown, ArrowUp, ChevronDown, Copy, Eye, EyeOff, GripVertical, Lock, Plus, Trash2, Users, X, ExternalLink, Layers,
} from 'lucide-react';
import { Badge, Modal, PageHeader, Sheet, Toggle, useToast } from '@/components/ui';
import { QuestionInput, questionTypeLabels } from '@/components/QuestionInput';
import { formService, settingsService, useDB } from '@/services';
import { appUrl } from '@/lib/url';
import type { AnswerValue, FormQuestion, QuestionType } from '@/types';

const simpleTypes: QuestionType[] = ['short_text', 'long_text', 'single_choice', 'multiple_choice', 'dropdown', 'yes_no', 'number', 'date', 'phone', 'email'];
const hasOptions = (t: QuestionType) => t === 'single_choice' || t === 'multiple_choice' || t === 'dropdown';

function OptionsEditor({ q }: { q: FormQuestion }) {
  const [draft, setDraft] = useState('');
  const set = (options: string[]) => formService.updateQuestion(q.id, { options });
  const add = () => { const v = draft.trim(); if (v && !q.options.includes(v)) set([...q.options, v]); setDraft(''); };
  return (
    <div>
      <span className="label">Opções de resposta</span>
      <div className="space-y-1.5">
        {q.options.map((o, i) => (
          <div key={i} className="flex items-center gap-1.5">
            <input className="input h-10" value={o} onChange={(e) => set(q.options.map((x, idx) => (idx === i ? e.target.value : x)))} />
            <button type="button" className="icon-btn h-9 w-9 shrink-0" disabled={i === 0} onClick={() => { const n = [...q.options]; [n[i - 1], n[i]] = [n[i], n[i - 1]]; set(n); }} aria-label="Subir"><ArrowUp size={15} /></button>
            <button type="button" className="icon-btn h-9 w-9 shrink-0 hover:text-red" onClick={() => set(q.options.filter((_, idx) => idx !== i))} aria-label="Remover opção"><X size={15} /></button>
          </div>
        ))}
      </div>
      <div className="mt-2 flex gap-1.5">
        <input className="input h-10" placeholder="Nova opção" value={draft} onChange={(e) => setDraft(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); add(); } }} />
        <button type="button" onClick={add} className="btn-ghost btn-sm h-10 shrink-0"><Plus size={14} /> Adicionar</button>
      </div>
    </div>
  );
}

function QuestionCard({ q, index, total, open, onToggle, sections }: { q: FormQuestion; index: number; total: number; open: boolean; onToggle: () => void; sections: { id: string; title: string }[] }) {
  const toast = useToast();
  const [confirm, setConfirm] = useState(false);
  const del = () => { const err = formService.deleteQuestion(q.id); if (err) toast(err, 'warning'); else toast('Pergunta excluída'); setConfirm(false); };
  const composite = ['experiences', 'references', 'courses'].includes(q.type);

  return (
    <div className={`card transition ${open ? 'border-blue/45 shadow-lg' : 'card-hover'} ${q.hidden ? 'opacity-60' : ''}`}>
      <div className="flex items-start gap-2 p-3 md:p-4">
        <div className="flex flex-col pt-0.5">
          <button className="icon-btn h-7 w-7" disabled={index === 0} onClick={() => formService.moveQuestion(q.id, -1)} aria-label="Subir"><ArrowUp size={14} /></button>
          <button className="icon-btn h-7 w-7" disabled={index === total - 1} onClick={() => formService.moveQuestion(q.id, 1)} aria-label="Descer"><ArrowDown size={14} /></button>
        </div>
        <button className="min-w-0 flex-1 text-left" onClick={onToggle}>
          <div className="flex items-start gap-2">
            <span className="mt-0.5 font-mono text-[11px] text-faint">{String(index + 1).padStart(2, '0')}</span>
            <span className="text-sm font-medium leading-5">{q.label}{q.required && <span className="text-pink"> *</span>}</span>
          </div>
          <div className="mt-2 flex flex-wrap gap-1.5 pl-6">
            <Badge>{questionTypeLabels[q.type]}</Badge>
            {q.core && <Badge tone="blue"><Lock size={10} /> Essencial</Badge>}
            {q.showToFamily && <Badge tone="lilac"><Users size={10} /> Família vê</Badge>}
            {q.hidden && <Badge tone="amber"><EyeOff size={10} /> Oculta</Badge>}
          </div>
        </button>
        <button onClick={onToggle} className="icon-btn h-8 w-8" aria-label="Editar"><ChevronDown size={16} className={`transition ${open ? 'rotate-180' : ''}`} /></button>
      </div>

      {open && (
        <div className="fade-in space-y-4 border-t bd p-4 md:p-5">
          {q.core && <div className="rounded-xl bg-blue/8 px-3.5 py-2.5 text-xs text-muted"><Lock size={12} className="mr-1 inline text-blue" /> Pergunta essencial: o sistema usa esta resposta em filtros, cards e na privacidade. Dá para mudar o texto, a ajuda, se é obrigatória e se a família vê, mas não o tipo nem excluir.</div>}
          <div className="grid gap-3 md:grid-cols-[1fr_240px]">
            <label><span className="label">Pergunta</span><input className="input" value={q.label} onChange={(e) => formService.updateQuestion(q.id, { label: e.target.value })} /></label>
            <label><span className="label">Tipo de resposta</span>
              <select className="input" value={q.type} disabled={!!q.core || composite} onChange={(e) => {
                const type = e.target.value as QuestionType;
                formService.updateQuestion(q.id, { type, options: hasOptions(type) ? (q.options.length ? q.options : ['Opção 1', 'Opção 2']) : [] });
              }}>
                {(composite ? [q.type] : simpleTypes).map((t) => <option key={t} value={t}>{questionTypeLabels[t]}</option>)}
              </select>
            </label>
          </div>
          <label className="block"><span className="label">Texto de ajuda (opcional)</span><input className="input" value={q.help} placeholder="Aparece embaixo da pergunta" onChange={(e) => formService.updateQuestion(q.id, { help: e.target.value })} /></label>
          {hasOptions(q.type) && <OptionsEditor q={q} />}
          <div className="grid gap-4 rounded-xl border bd bg-canvas/40 p-4 sm:grid-cols-3">
            <Toggle checked={q.required} onChange={(v) => formService.updateQuestion(q.id, { required: v })} label="Obrigatória" description="Não deixa avançar sem responder" />
            <Toggle checked={q.showToFamily} disabled={q.core === 'phone' || q.core === 'email' || q.core === 'references' || q.core === 'salaryExpectation'} onChange={(v) => formService.updateQuestion(q.id, { showToFamily: v })} label="Família vê" description="Entra no perfil enviado à família" />
            <Toggle checked={q.hidden} disabled={q.core === 'fullName' || q.core === 'phone'} onChange={(v) => formService.updateQuestion(q.id, { hidden: v, required: v ? false : q.required })} label="Ocultar" description="Some do formulário, mantém respostas antigas" />
          </div>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <label className="sm:w-72"><span className="label">Etapa</span>
              <select className="input" value={q.sectionId} onChange={(e) => formService.moveQuestionToSection(q.id, e.target.value)}>
                {sections.map((s) => <option key={s.id} value={s.id}>{s.title}</option>)}
              </select>
            </label>
            <div className="flex gap-2">
              {!composite && !q.core && <button onClick={() => { formService.duplicateQuestion(q.id); toast('Pergunta duplicada'); }} className="btn-ghost btn-sm"><Copy size={14} /> Duplicar</button>}
              {!q.core && <button onClick={() => setConfirm(true)} className="btn-danger btn-sm"><Trash2 size={14} /> Excluir</button>}
            </div>
          </div>
        </div>
      )}
      <Modal open={confirm} onClose={() => setConfirm(false)} title="Excluir pergunta?"
        footer={<><button className="btn-ghost" onClick={() => setConfirm(false)}>Cancelar</button><button className="btn-danger" onClick={del}>Excluir</button></>}>
        <p className="text-sm text-muted">"{q.label}" sai do formulário. As respostas que as profissionais já deram deixam de aparecer na ficha. Se quiser só tirar do formulário e manter o histórico, use <b className="text-ink">Ocultar</b>.</p>
      </Modal>
    </div>
  );
}

export function FormBuilder() {
  const db = useDB();
  const toast = useToast();
  const sections = useMemo(() => [...db.sections].sort((a, b) => a.order - b.order), [db.sections]);
  const [sel, setSel] = useState(sections[0]?.id ?? '');
  const [openQ, setOpenQ] = useState<string | null>(null);
  const [addOpen, setAddOpen] = useState(false);
  const [preview, setPreview] = useState(false);
  const [previewAnswers, setPreviewAnswers] = useState<Record<string, AnswerValue>>({});
  const [confirmSection, setConfirmSection] = useState(false);

  const section = sections.find((s) => s.id === sel) ?? sections[0];
  const qs = db.questions.filter((q) => q.sectionId === section?.id).sort((a, b) => a.order - b.order);
  const countFor = (id: string) => db.questions.filter((q) => q.sectionId === id && !q.hidden).length;
  const secIndex = sections.findIndex((s) => s.id === section?.id);

  const addQuestion = (type: QuestionType) => { const id = formService.addQuestion(section.id, type); setOpenQ(id); setAddOpen(false); toast('Pergunta criada: edite o texto'); };
  const addSection = () => { const id = formService.addSection(); setSel(id); toast('Etapa criada'); };

  return (
    <div className="fade-in">
      <PageHeader eyebrow="Ajustes" title="Formulário de cadastro"
        description="Monte as perguntas que as profissionais respondem. As mudanças valem na hora para novas inscrições e para quem atualizar o perfil."
        actions={<>
          <button onClick={() => { setPreviewAnswers({}); setPreview(true); }} className="btn-ghost"><Eye size={16} /> Pré-visualizar etapa</button>
          <a href={appUrl('/cadastro')} target="_blank" rel="noreferrer" className="btn-ghost"><ExternalLink size={16} /> Abrir formulário</a>
        </>} />

      <div className={`card mb-6 flex flex-col gap-4 p-4 md:flex-row md:items-center md:justify-between md:p-5 ${db.settings.applicationsOpen ? '' : 'border-amber/40'}`}>
        <Toggle checked={db.settings.applicationsOpen} onChange={(v) => { settingsService.update({ applicationsOpen: v }); toast(v ? 'Inscrições abertas' : 'Inscrições fechadas', v ? 'success' : 'warning'); }}
          label={db.settings.applicationsOpen ? 'Inscrições abertas' : 'Inscrições fechadas'}
          description={db.settings.applicationsOpen ? 'Qualquer pessoa com o link consegue se cadastrar.' : `Quem abrir o link vê: "${db.settings.closedMessage}"`} />
        <Toggle checked={db.settings.autoApprove} onChange={(v) => settingsService.update({ autoApprove: v })} label="Aprovar automaticamente"
          description={db.settings.autoApprove ? 'Novas inscrições entram direto no banco.' : 'Novas inscrições aguardam sua aprovação.'} />
      </div>

      <div className="grid gap-6 lg:grid-cols-[280px_1fr]">
        {/* Etapas */}
        <div>
          <div className="mb-2 flex items-center justify-between px-1"><span className="text-xs font-semibold uppercase tracking-[.16em] text-faint">Etapas</span><span className="text-[11px] text-faint">{sections.length}</span></div>
          <div className="scroll-thin -mx-1 flex gap-2 overflow-x-auto px-1 pb-2 lg:mx-0 lg:flex-col lg:gap-1 lg:overflow-visible lg:px-0">
            {sections.map((s, i) => (
              <button key={s.id} onClick={() => { setSel(s.id); setOpenQ(null); }}
                className={`flex min-h-[44px] shrink-0 items-center gap-3 rounded-xl border px-3 text-left text-sm transition lg:w-full ${s.id === section?.id ? 'border-blue/50 bg-blue/10' : 'bd hover:border-blue/30'} ${s.hidden ? 'opacity-55' : ''}`}>
                <span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full font-mono text-[11px] ${s.id === section?.id ? 'bg-blue text-fg' : 'bg-ink/8 text-muted'}`}>{i + 1}</span>
                <span className="max-w-[160px] truncate lg:max-w-none lg:flex-1">{s.title}</span>
                {s.hidden ? <EyeOff size={13} className="text-amber" /> : <span className="font-mono text-[10px] text-faint">{countFor(s.id)}</span>}
              </button>
            ))}
            <button onClick={addSection} className="flex min-h-[44px] shrink-0 items-center gap-2 rounded-xl border border-dashed bd px-3 text-sm text-muted hover:border-blue/40 hover:text-ink lg:w-full"><Plus size={15} /> Nova etapa</button>
          </div>
        </div>

        {/* Perguntas da etapa */}
        {section && (
          <div className="min-w-0">
            <div className="card mb-4 p-4 md:p-5">
              <div className="flex items-start gap-3">
                <Layers size={18} className="mt-2.5 shrink-0 text-blue" />
                <div className="grid flex-1 gap-3">
                  <input className="input h-11 font-display text-base font-semibold" value={section.title} onChange={(e) => formService.updateSection(section.id, { title: e.target.value })} />
                  <input className="input h-10" placeholder="Descrição da etapa (opcional)" value={section.description} onChange={(e) => formService.updateSection(section.id, { description: e.target.value })} />
                </div>
              </div>
              <div className="mt-4 flex flex-wrap items-center gap-2 border-t bd pt-4">
                <button className="btn-ghost btn-sm" disabled={secIndex === 0} onClick={() => formService.moveSection(section.id, -1)}><ArrowUp size={14} /> Antes</button>
                <button className="btn-ghost btn-sm" disabled={secIndex === sections.length - 1} onClick={() => formService.moveSection(section.id, 1)}><ArrowDown size={14} /> Depois</button>
                <button className="btn-ghost btn-sm" onClick={() => formService.updateSection(section.id, { hidden: !section.hidden })}>{section.hidden ? <><Eye size={14} /> Mostrar etapa</> : <><EyeOff size={14} /> Ocultar etapa</>}</button>
                <button className="btn-danger btn-sm ml-auto" onClick={() => setConfirmSection(true)}><Trash2 size={14} /> Excluir etapa</button>
              </div>
            </div>

            <div className="space-y-3">
              {qs.map((q, i) => (
                <QuestionCard key={q.id} q={q} index={i} total={qs.length} open={openQ === q.id} onToggle={() => setOpenQ(openQ === q.id ? null : q.id)} sections={sections} />
              ))}
              {!qs.length && <div className="card flex flex-col items-center gap-2 p-10 text-center text-sm text-muted"><GripVertical className="text-faint" /> Nenhuma pergunta nesta etapa ainda.</div>}
              <button onClick={() => setAddOpen(true)} className="flex min-h-[56px] w-full items-center justify-center gap-2 rounded-2xl border border-dashed border-blue/40 text-sm font-medium text-blue transition hover:bg-blue/5"><Plus size={18} /> Adicionar pergunta</button>
            </div>
          </div>
        )}
      </div>

      <Modal open={addOpen} onClose={() => setAddOpen(false)} title="Que tipo de pergunta?">
        <div className="grid grid-cols-2 gap-2">
          {simpleTypes.map((t) => (
            <button key={t} onClick={() => addQuestion(t)} className="min-h-[48px] rounded-xl border bd px-3 text-left text-sm transition hover:border-blue/50 hover:bg-blue/5">{questionTypeLabels[t]}</button>
          ))}
        </div>
      </Modal>

      <Modal open={confirmSection} onClose={() => setConfirmSection(false)} title="Excluir etapa?"
        footer={<><button className="btn-ghost" onClick={() => setConfirmSection(false)}>Cancelar</button><button className="btn-danger" onClick={() => {
          const err = formService.deleteSection(section.id); setConfirmSection(false);
          if (err) toast(err, 'warning'); else { toast('Etapa excluída'); setSel(sections[0]?.id ?? ''); }
        }}>Excluir</button></>}>
        <p className="text-sm text-muted">A etapa "{section?.title}" e as {qs.length} perguntas dela saem do formulário. Para tirar só temporariamente, use <b className="text-ink">Ocultar etapa</b>.</p>
      </Modal>

      <Sheet open={preview} onClose={() => setPreview(false)} title={section?.title ?? ''} subtitle="Pré-visualização: é assim que a profissional vê esta etapa" wide>
        {section?.description && <p className="mb-5 text-sm text-muted">{section.description}</p>}
        <div className="space-y-6">
          {qs.filter((q) => !q.hidden).map((q) => <QuestionInput key={q.id} question={q} value={previewAnswers[q.id]} onChange={(v) => setPreviewAnswers((a) => ({ ...a, [q.id]: v }))} />)}
        </div>
      </Sheet>
    </div>
  );
}
