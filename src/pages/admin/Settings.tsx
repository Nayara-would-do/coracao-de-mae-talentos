import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight, Plus, RotateCcw, Tag, Trash2, UserPlus, X } from 'lucide-react';
import { Badge, Field, Modal, PageHeader, Toggle, useToast } from '@/components/ui';
import { demo, live, settingsService, useDB } from '@/services';
import { uid } from '@/lib/profile';
import type { Settings } from '@/types';

function ChipList({ items, onChange, placeholder }: { items: string[]; onChange: (v: string[]) => void; placeholder: string }) {
  const [draft, setDraft] = useState('');
  const add = () => { const v = draft.trim(); if (v && !items.includes(v)) onChange([...items, v]); setDraft(''); };
  return (
    <div>
      <div className="mb-3 flex flex-wrap gap-1.5">{items.map((t) => <span key={t} className="chip">{t}<button onClick={() => onChange(items.filter((x) => x !== t))} className="text-faint hover:text-red" aria-label={`Remover ${t}`}><X size={11} /></button></span>)}</div>
      <div className="flex gap-1.5"><input className="input h-10" placeholder={placeholder} value={draft} onChange={(e) => setDraft(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); add(); } }} /><button onClick={add} className="btn-ghost btn-sm h-10 shrink-0"><Plus size={14} /> Adicionar</button></div>
    </div>
  );
}

function Section({ title, description, children }: { title: string; description?: string; children: React.ReactNode }) {
  return (
    <section className="card grid gap-5 p-5 md:grid-cols-[260px_1fr] md:p-6">
      <div><h2 className="font-display font-semibold">{title}</h2>{description && <p className="mt-1 text-xs leading-5 text-muted">{description}</p>}</div>
      <div className="min-w-0">{children}</div>
    </section>
  );
}

export function SettingsPage() {
  const db = useDB();
  const toast = useToast();
  const s = db.settings;
  const set = (patch: Partial<Settings>) => settingsService.update(patch);
  const [member, setMember] = useState({ name: '', email: '' });
  const [reset, setReset] = useState(false);
  const categoriesQ = db.questions.find((q) => q.core === 'categories');

  return (
    <div className="fade-in space-y-4">
      <PageHeader eyebrow="Ajustes" title="Configurações" description="Tudo o que muda a operação sem precisar mexer no código." />

      <Section title="Agência" description="Aparece para profissionais e famílias.">
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Nome"><input className="input" value={s.agencyName} onChange={(e) => set({ agencyName: e.target.value })} /></Field>
          <Field label="WhatsApp de atendimento"><input className="input" value={s.whatsapp} onChange={(e) => set({ whatsapp: e.target.value })} /></Field>
        </div>
      </Section>

      <Section title="Inscrições" description="Controle quem pode se cadastrar pelo formulário público.">
        <div className="space-y-4">
          <Toggle checked={s.applicationsOpen} onChange={(v) => { set({ applicationsOpen: v }); toast(v ? 'Inscrições abertas' : 'Inscrições fechadas', v ? 'success' : 'warning'); }} label="Aceitar novas inscrições" />
          <Field label="Mensagem quando estiver fechado"><textarea className="input" rows={2} value={s.closedMessage} onChange={(e) => set({ closedMessage: e.target.value })} /></Field>
          <Toggle checked={s.autoApprove} onChange={(v) => set({ autoApprove: v })} label="Aprovar automaticamente" description="Se ligado, a inscrição entra direto no banco, sem passar pela sua aprovação." />
          <Link to="/admin/formulario" className="flex items-center justify-between rounded-xl border bd px-4 py-3 text-sm transition hover:border-blue/40">Editar perguntas do formulário <ChevronRight size={16} className="text-faint" /></Link>
        </div>
      </Section>

      <Section title="Funções" description="As funções (babá, governanta…) são as opções da pergunta “Em quais funções você trabalha?”. Mude lá que vale para filtros e vagas.">
        <div className="mb-3 flex flex-wrap gap-1.5">{categoriesQ?.options.map((c) => <span key={c} className="chip">{c}</span>)}</div>
        <Link to="/admin/formulario" className="btn-ghost btn-sm">Editar funções no formulário <ChevronRight size={14} /></Link>
      </Section>

      <Section title="Tags internas" description="Etiquetas que só a agência vê, para organizar o banco (ex.: Top, Casa grande). Viram filtro no banco de talentos.">
        <ChipList items={s.tags} onChange={(tags) => set({ tags })} placeholder="Nova tag" />
      </Section>

      <Section title="Documentos" description="Tipos de documento que você pode pedir às profissionais.">
        <ChipList items={s.documentTypes} onChange={(documentTypes) => set({ documentTypes })} placeholder="Novo tipo de documento" />
      </Section>

      <Section title="Equipe" description="Quem tem acesso à área da agência. Depois de adicionar o e-mail, a pessoa entra em “Primeiro acesso” na tela de login e cria a senha.">
        <div className="space-y-2">
          {s.team.map((m) => (
            <div key={m.id} className="flex items-center gap-3 rounded-xl border bd px-4 py-3">
              <div className="min-w-0 flex-1"><div className="text-sm font-medium">{m.name}</div><div className="truncate text-xs text-muted">{m.email}</div></div>
              <Badge tone={m.role === 'Administradora' ? 'blue' : 'neutral'}>{m.role}</Badge>
              {m.role !== 'Administradora' && <button onClick={() => set({ team: s.team.filter((x) => x.id !== m.id) })} className="icon-btn h-8 w-8 hover:text-red"><Trash2 size={14} /></button>}
            </div>
          ))}
          <form className="grid gap-2 sm:grid-cols-[1fr_1fr_auto]" onSubmit={(e) => { e.preventDefault(); if (!member.name || !member.email) return; set({ team: [...s.team, { id: uid('u'), ...member, role: 'Equipe' }] }); setMember({ name: '', email: '' }); toast('Pessoa adicionada à equipe'); }}>
            <input className="input h-10" placeholder="Nome" value={member.name} onChange={(e) => setMember({ ...member, name: e.target.value })} />
            <input className="input h-10" type="email" placeholder="E-mail" value={member.email} onChange={(e) => setMember({ ...member, email: e.target.value })} />
            <button className="btn-ghost btn-sm h-10"><UserPlus size={14} /> Convidar</button>
          </form>
        </div>
      </Section>

      {!live && <Section title="Demonstração" description="Esta versão guarda os dados no seu navegador. Na versão com banco, esta opção some.">
        <button onClick={() => setReset(true)} className="btn-ghost"><RotateCcw size={15} /> Restaurar dados de exemplo</button>
        <p className="mt-2 flex items-center gap-1.5 text-xs text-faint"><Tag size={12} /> Útil para mostrar o sistema do zero para a cliente.</p>
      </Section>}

      <Modal open={reset} onClose={() => setReset(false)} title="Restaurar dados de exemplo?"
        footer={<><button onClick={() => setReset(false)} className="btn-ghost">Cancelar</button><button onClick={() => { demo.reset(); setReset(false); toast('Dados de exemplo restaurados'); }} className="btn-danger">Restaurar</button></>}>
        <p className="text-sm text-muted">Tudo o que foi criado ou alterado nesta demonstração (perguntas, vagas, inscrições) volta ao estado inicial.</p>
      </Modal>
    </div>
  );
}
