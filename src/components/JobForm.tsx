import { useState } from 'react';
import { Lock, Plus, X } from 'lucide-react';
import { Field, Sheet, Toggle, useToast } from '@/components/ui';
import { familyService, jobService, type JobInput, useDB } from '@/services';
import type { ContractType, Job, JobStatus } from '@/types';

function ListEditor({ label, items, onChange, placeholder }: { label: string; items: string[]; onChange: (v: string[]) => void; placeholder: string }) {
  const [draft, setDraft] = useState('');
  const add = () => { const v = draft.trim(); if (v) onChange([...items, v]); setDraft(''); };
  return (
    <div>
      <span className="label">{label}</span>
      <div className="mb-2 flex flex-wrap gap-1.5">{items.map((it, i) => <span key={i} className="chip">{it}<button type="button" onClick={() => onChange(items.filter((_, idx) => idx !== i))} className="text-faint hover:text-red"><X size={11} /></button></span>)}</div>
      <div className="flex gap-1.5"><input className="input h-10" placeholder={placeholder} value={draft} onChange={(e) => setDraft(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); add(); } }} /><button type="button" onClick={add} className="btn-ghost btn-sm h-10 shrink-0"><Plus size={14} /></button></div>
    </div>
  );
}

const blank = (familyId = ''): JobInput => ({
  familyId, title: '', category: '', neighborhood: '', regime: '', schedule: '', contractType: 'CLT doméstica', salaryRange: '', description: '',
  requirements: [], niceToHave: [], internalNotes: '', status: 'Aberta', publishedToProfessionals: true,
});

export function JobForm({ open, onClose, job, onSaved, presetFamily }: { open: boolean; onClose: () => void; job?: Job; onSaved?: (id: string) => void; presetFamily?: string }) {
  const db = useDB();
  const toast = useToast();
  const [f, setF] = useState<JobInput>(() => (job ? { ...job } : blank(presetFamily)));
  const [newFam, setNewFam] = useState('');
  const [err, setErr] = useState('');
  const set = <K extends keyof JobInput>(k: K, v: JobInput[K]) => setF((x) => ({ ...x, [k]: v }));
  const categories = db.questions.find((q) => q.core === 'categories')?.options ?? [];
  const regimes = db.questions.find((q) => q.core === 'regime')?.options ?? [];

  const save = () => {
    let familyId = f.familyId;
    if (familyId === '__new') {
      if (!newFam.trim()) { setErr('Informe o nome da família'); return; }
      familyId = familyService.create({ name: newFam.trim(), contactName: '', email: '', phone: '', neighborhood: f.neighborhood, notes: '' });
    }
    if (!familyId || !f.title.trim() || !f.category) { setErr('Preencha família, título e função.'); return; }
    if (job) { jobService.update(job.id, { ...f, familyId }); toast('Vaga atualizada'); onSaved?.(job.id); }
    else { const id = jobService.create({ ...f, familyId }); toast('Vaga criada'); onSaved?.(id); }
    onClose();
  };

  return (
    <Sheet open={open} onClose={onClose} title={job ? 'Editar vaga' : 'Nova vaga'} wide
      footer={<><button onClick={onClose} className="btn-ghost flex-1">Cancelar</button><button onClick={save} className="btn-primary flex-1">{job ? 'Salvar' : 'Criar vaga'}</button></>}>
      <div className="space-y-5">
        {err && <div className="rounded-xl bg-red/10 px-3.5 py-2.5 text-sm text-red">{err}</div>}
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Família *">
            <select className="input" value={f.familyId} onChange={(e) => set('familyId', e.target.value)}>
              <option value="">Selecione…</option>{db.families.map((fm) => <option key={fm.id} value={fm.id}>{fm.name}</option>)}<option value="__new">+ Nova família</option>
            </select>
          </Field>
          {f.familyId === '__new' ? <Field label="Nome da nova família *"><input className="input" value={newFam} onChange={(e) => setNewFam(e.target.value)} placeholder="Família Souza" /></Field> : <div className="hidden sm:block" />}
          <Field label="Título da vaga *" className="sm:col-span-2"><input className="input" value={f.title} onChange={(e) => set('title', e.target.value)} placeholder="Ex.: Babá para bebê de 6 meses" /></Field>
          <Field label="Função *"><select className="input" value={f.category} onChange={(e) => set('category', e.target.value)}><option value="">Selecione…</option>{categories.map((c) => <option key={c}>{c}</option>)}</select></Field>
          <Field label="Regime"><select className="input" value={f.regime} onChange={(e) => set('regime', e.target.value)}><option value="">Selecione…</option>{regimes.map((c) => <option key={c}>{c}</option>)}</select></Field>
          <Field label="Bairro"><input className="input" value={f.neighborhood} onChange={(e) => set('neighborhood', e.target.value)} /></Field>
          <Field label="Escala e horário"><input className="input" value={f.schedule} onChange={(e) => set('schedule', e.target.value)} placeholder="Seg a sex, 8h às 18h" /></Field>
          <Field label="Tipo de contratação"><select className="input" value={f.contractType} onChange={(e) => set('contractType', e.target.value as ContractType)}>{(['CLT doméstica', 'Diarista', 'Temporário'] as ContractType[]).map((c) => <option key={c}>{c}</option>)}</select></Field>
          <Field label="Remuneração"><input className="input" value={f.salaryRange} onChange={(e) => set('salaryRange', e.target.value)} placeholder="R$ 4.000 a R$ 5.000" /></Field>
          <Field label="Descrição" className="sm:col-span-2"><textarea className="input" rows={3} value={f.description} onChange={(e) => set('description', e.target.value)} /></Field>
        </div>
        <ListEditor label="Requisitos obrigatórios" items={f.requirements} onChange={(v) => set('requirements', v)} placeholder="Ex.: Experiência com recém-nascido" />
        <ListEditor label="Diferenciais" items={f.niceToHave} onChange={(v) => set('niceToHave', v)} placeholder="Ex.: Disponível para viagens" />
        <div className="internal p-4">
          <div className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-lilac"><Lock size={12} /> Observações internas · só a agência vê</div>
          <textarea className="input" rows={3} value={f.internalNotes} onChange={(e) => set('internalNotes', e.target.value)} />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Status"><select className="input" value={f.status} onChange={(e) => set('status', e.target.value as JobStatus)}>{(['Rascunho', 'Aberta', 'Pausada', 'Preenchida', 'Encerrada'] as JobStatus[]).map((s) => <option key={s}>{s}</option>)}</select></Field>
          <div className="pt-5"><Toggle checked={f.publishedToProfessionals} onChange={(v) => set('publishedToProfessionals', v)} label="Divulgar para as profissionais" description="Aparece na área delas, sem o nome da família" /></div>
        </div>
      </div>
    </Sheet>
  );
}
