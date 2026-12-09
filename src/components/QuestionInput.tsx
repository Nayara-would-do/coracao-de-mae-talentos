import { Check, Plus, Trash2 } from 'lucide-react';
import type { AnswerValue, Course, Experience, FormQuestion, Reference } from '@/types';
import { isAnswered } from '@/lib/profile';

type Props = { question: FormQuestion; value: AnswerValue | undefined; onChange: (v: AnswerValue) => void; error?: string };

const optionBase = 'flex min-h-[44px] items-center gap-3 rounded-xl border px-3.5 py-2 text-left text-sm transition';
const optionOn = 'border-blue/60 bg-blue/10 text-ink';
const optionOff = 'bd hover:border-blue/35';

function Repeater<T extends object>({ items, empty, fields, onChange, addLabel, min, max }: {
  items: T[]; empty: T; addLabel: string; min?: number; max?: number;
  fields: { key: keyof T; label: string; placeholder?: string; long?: boolean; half?: boolean }[];
  onChange: (v: T[]) => void;
}) {
  const set = (i: number, key: keyof T, val: string) => onChange(items.map((it, idx) => (idx === i ? { ...it, [key]: val } : it)));
  return (
    <div className="space-y-3">
      {items.map((it, i) => (
        <div key={i} className="rounded-xl border bd bg-canvas/40 p-3.5">
          <div className="mb-3 flex items-center justify-between"><span className="text-xs font-semibold text-muted">#{i + 1}</span>
            <button type="button" onClick={() => onChange(items.filter((_, idx) => idx !== i))} className="icon-btn h-8 w-8 hover:text-red" aria-label="Remover"><Trash2 size={15} /></button>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            {fields.map((f) => (
              <label key={String(f.key)} className={f.long || !f.half ? 'sm:col-span-2' : ''}>
                <span className="label">{f.label}</span>
                {f.long
                  ? <textarea className="input" value={String(it[f.key] ?? '')} placeholder={f.placeholder} onChange={(e) => set(i, f.key, e.target.value)} />
                  : <input className="input" value={String(it[f.key] ?? '')} placeholder={f.placeholder} onChange={(e) => set(i, f.key, e.target.value)} />}
              </label>
            ))}
          </div>
        </div>
      ))}
      {(!max || items.length < max) && <button type="button" onClick={() => onChange([...items, { ...empty }])} className="btn-ghost w-full border-dashed"><Plus size={16} /> {addLabel}</button>}
      {min && items.length < min && <p className="text-[11px] text-faint">Adicione pelo menos {min}.</p>}
    </div>
  );
}

export function QuestionInput({ question: q, value, onChange, error }: Props) {
  const str = typeof value === 'string' || typeof value === 'number' ? String(value) : '';
  const arr = Array.isArray(value) ? (value as string[]) : [];

  let control: React.ReactNode = null;
  switch (q.type) {
    case 'short_text':
      control = <input className="input" value={str} onChange={(e) => onChange(e.target.value)} />; break;
    case 'long_text':
      control = <textarea className="input" rows={4} value={str} onChange={(e) => onChange(e.target.value)} />; break;
    case 'number':
      control = <input className="input max-w-[200px]" type="number" inputMode="numeric" min={0} value={str} onChange={(e) => onChange(e.target.value === '' ? '' : Number(e.target.value))} />; break;
    case 'date':
      control = <input className="input max-w-[220px]" type="date" value={str} onChange={(e) => onChange(e.target.value)} />; break;
    case 'phone':
      control = <input className="input max-w-[260px]" type="tel" inputMode="tel" placeholder="(21) 99999-9999" value={str} onChange={(e) => onChange(e.target.value)} />; break;
    case 'email':
      control = <input className="input" type="email" inputMode="email" placeholder="voce@exemplo.com" value={str} onChange={(e) => onChange(e.target.value)} />; break;
    case 'dropdown':
      control = (
        <select className="input max-w-sm" value={str} onChange={(e) => onChange(e.target.value)}>
          <option value="">Selecione…</option>
          {q.options.map((o) => <option key={o} value={o}>{o}</option>)}
        </select>
      ); break;
    case 'single_choice':
      control = (
        <div className="grid gap-2 sm:grid-cols-2">
          {q.options.map((o) => (
            <button type="button" key={o} onClick={() => onChange(o)} className={`${optionBase} ${str === o ? optionOn : optionOff}`}>
              <span className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full border-2 ${str === o ? 'border-blue' : 'border-faint'}`}>{str === o && <span className="h-1.5 w-1.5 rounded-full bg-blue" />}</span>{o}
            </button>
          ))}
        </div>
      ); break;
    case 'multiple_choice':
      control = (
        <div className="grid gap-2 sm:grid-cols-2">
          {q.options.map((o) => {
            const on = arr.includes(o);
            return (
              <button type="button" key={o} onClick={() => onChange(on ? arr.filter((x) => x !== o) : [...arr, o])} className={`${optionBase} ${on ? optionOn : optionOff}`}>
                <span className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border-2 ${on ? 'border-blue bg-blue text-fg' : 'border-faint'}`}>{on && <Check size={11} strokeWidth={3} />}</span>{o}
              </button>
            );
          })}
        </div>
      ); break;
    case 'yes_no':
      control = (
        <div className="flex gap-2">
          {[true, false].map((b) => (
            <button type="button" key={String(b)} onClick={() => onChange(b)} className={`${optionBase} min-w-[96px] justify-center ${value === b ? optionOn : optionOff}`}>{b ? 'Sim' : 'Não'}</button>
          ))}
        </div>
      ); break;
    case 'experiences':
      control = <Repeater<Experience> items={(value as Experience[]) ?? []} onChange={onChange} addLabel="Adicionar experiência" min={q.required ? 1 : undefined}
        empty={{ employer: '', role: '', period: '', childrenAges: '', description: '' }}
        fields={[
          { key: 'employer', label: 'Onde trabalhou', placeholder: 'Ex.: Família no Leblon', half: true },
          { key: 'role', label: 'Função', placeholder: 'Ex.: Babá', half: true },
          { key: 'period', label: 'Período', placeholder: 'Ex.: 2021 a 2024', half: true },
          { key: 'childrenAges', label: 'Idade das crianças (se houver)', placeholder: 'Ex.: 2 e 5 anos', half: true },
          { key: 'description', label: 'O que fazia', long: true },
        ]} />; break;
    case 'references':
      control = <Repeater<Reference> items={(value as Reference[]) ?? []} onChange={onChange} addLabel="Adicionar referência" min={q.required ? 2 : undefined} max={MAX_REFERENCES}
        empty={{ name: '', role: '', period: '', childAge: '', leaveReason: '', phone: '' }}
        fields={[
          { key: 'name', label: 'Nome', placeholder: 'Quem pode dar a referência', half: true },
          { key: 'role', label: 'Função', placeholder: 'Ex.: Babá', half: true },
          { key: 'period', label: 'Período', placeholder: 'Ex.: 2021 a 2024', half: true },
          { key: 'childAge', label: 'Idade da criança (ou do idoso)', placeholder: 'Ex.: 2 e 5 anos', half: true },
          { key: 'leaveReason', label: 'Motivo da saída', half: true },
          { key: 'phone', label: 'Telefone', placeholder: '(21) 99999-9999', half: true },
        ]} />; break;
    case 'courses':
      control = <Repeater<Course> items={(value as Course[]) ?? []} onChange={onChange} addLabel="Adicionar curso"
        empty={{ name: '', institution: '', year: '' }}
        fields={[
          { key: 'name', label: 'Curso' },
          { key: 'institution', label: 'Instituição', half: true },
          { key: 'year', label: 'Ano', half: true },
        ]} />; break;
  }

  return (
    <div>
      <div className="mb-2">
        <div className="text-sm font-medium">{q.label}{q.required && <span className="ml-0.5 text-pink">*</span>}</div>
        {q.help && <div className="mt-0.5 text-xs text-muted">{q.help}</div>}
      </div>
      {control}
      {error && <div className="mt-1.5 text-xs text-red">{error}</div>}
    </div>
  );
}

export const MAX_REFERENCES = 4;

/** Valida as respostas de um conjunto de perguntas; retorna mapa id → mensagem */
export function validate(questions: FormQuestion[], answers: Record<string, AnswerValue>): Record<string, string> {
  const errors: Record<string, string> = {};
  questions.forEach((q) => {
    const v = answers[q.id];
    if (q.required && !isAnswered(q, v)) { errors[q.id] = 'Resposta obrigatória'; return; }
    if (q.type === 'references' && q.required && Array.isArray(v) && v.length < 2) errors[q.id] = 'Informe pelo menos 2 referências';
    if (q.type === 'email' && typeof v === 'string' && v && !/^\S+@\S+\.\S+$/.test(v)) errors[q.id] = 'E-mail inválido';
    if (q.type === 'phone' && typeof v === 'string' && v && v.replace(/\D/g, '').length < 10) errors[q.id] = 'Telefone incompleto';
    if (['experiences', 'references', 'courses'].includes(q.type) && Array.isArray(v)) {
      const firstKey = q.type === 'experiences' ? 'role' : 'name';
      if ((v as unknown as Record<string, string>[]).some((it) => !String(it[firstKey] ?? '').trim())) errors[q.id] = 'Preencha os itens ou remova os vazios';
      else if (q.type === 'references' && (v as Reference[]).some((r) => String(r.phone ?? '').replace(/\D/g, '').length < 10)) errors[q.id] = 'Informe o telefone de cada referência';
    }
  });
  return errors;
}

export const questionTypeLabels: Record<FormQuestion['type'], string> = {
  short_text: 'Resposta curta', long_text: 'Parágrafo', single_choice: 'Múltipla escolha (uma)', multiple_choice: 'Caixas de seleção (várias)',
  dropdown: 'Lista suspensa', yes_no: 'Sim ou não', number: 'Número', date: 'Data', phone: 'Telefone', email: 'E-mail',
  experiences: 'Bloco de experiências', references: 'Bloco de referências', courses: 'Bloco de cursos',
};
