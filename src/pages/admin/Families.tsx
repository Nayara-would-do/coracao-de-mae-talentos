import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { BriefcaseBusiness, Home, KeyRound, Lock, Mail, MapPin, MessageCircle, Phone, Plus, Search } from 'lucide-react';
import { Avatar, Badge, Empty, Field, PageHeader, Sheet, Tabs, useToast } from '@/components/ui';
import { JobForm } from '@/components/JobForm';
import { familyService, useDB } from '@/services';
import { fmtDate } from '@/lib/profile';
import { waLink } from '@/lib/image';
import { jobTone } from '@/lib/tones';
import type { Family } from '@/types';

const emptyFam: Omit<Family, 'id' | 'createdAt'> = { name: '', contactName: '', email: '', phone: '', neighborhood: '', notes: '' };

export function Families() {
  const db = useDB();
  const toast = useToast();
  const [params, setParams] = useSearchParams();
  const sel = params.get('f');
  const [q, setQ] = useState('');
  const [tab, setTab] = useState<'dados' | 'vagas'>('dados');
  const [creating, setCreating] = useState(false);
  const [newFam, setNewFam] = useState(emptyFam);
  const [jobFor, setJobFor] = useState<string | null>(null);
  const fam = db.families.find((f) => f.id === sel);
  const [draft, setDraft] = useState<Family | null>(null);

  useEffect(() => { setDraft(fam ? { ...fam } : null); }, [sel]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { setTab('dados'); }, [sel]);

  const list = useMemo(() => db.families.filter((f) => !q || `${f.name} ${f.contactName} ${f.neighborhood}`.toLowerCase().includes(q.toLowerCase())), [db.families, q]);

  return (
    <div className="fade-in">
      <PageHeader eyebrow="Operação" title="Famílias" description="Contratantes e suas vagas. O atendimento das famílias é pelo WhatsApp da agência." actions={<button onClick={() => { setNewFam(emptyFam); setCreating(true); }} className="btn-primary"><Plus size={16} /> Nova família</button>} />
      <div className="relative mb-4 md:w-80"><Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-faint" /><input className="input h-10 pl-9" placeholder="Buscar família" value={q} onChange={(e) => setQ(e.target.value)} /></div>

      {!list.length ? <div className="card"><Empty icon={<Home size={24} />} title="Nenhuma família" /></div> : (
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {list.map((f) => {
            const jobs = db.jobs.filter((j) => j.familyId === f.id);
            return (
              <button key={f.id} onClick={() => setParams({ f: f.id })} className="card card-hover p-5 text-left">
                <div className="flex items-start gap-3">
                  <Avatar name={f.name.replace('Família ', '')} />
                  <div className="min-w-0 flex-1"><div className="font-medium">{f.name}</div><div className="text-xs text-muted">{f.contactName} · {f.neighborhood}</div></div>
                </div>
                <div className="mt-4 flex flex-wrap gap-1.5">{jobs.map((j) => <Badge key={j.id} tone={jobTone[j.status]}>{j.title}</Badge>)}{!jobs.length && <span className="text-xs text-faint">Sem vagas</span>}</div>
              </button>
            );
          })}
        </div>
      )}

      <Sheet open={!!fam} onClose={() => setParams({})} title={fam?.name ?? ''} subtitle={fam ? `Cliente desde ${fmtDate(fam.createdAt)}` : ''} wide>
        {fam && draft && (
          <div className="flex h-full flex-col">
            <div className="mb-4"><Tabs value={tab} onChange={setTab} tabs={[{ id: 'dados', label: 'Dados' }, { id: 'vagas', label: 'Vagas', count: db.jobs.filter((j) => j.familyId === fam.id).length }]} /></div>
            {tab === 'dados' && (
              <div className="space-y-4">
                <div className="grid gap-3 sm:grid-cols-2">
                  <Field label="Nome da família"><input className="input" value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} /></Field>
                  <Field label="Responsável"><input className="input" value={draft.contactName} onChange={(e) => setDraft({ ...draft, contactName: e.target.value })} /></Field>
                  <Field label="E-mail de acesso"><input className="input" type="email" value={draft.email} onChange={(e) => setDraft({ ...draft, email: e.target.value })} /></Field>
                  <Field label="Telefone"><input className="input" value={draft.phone} onChange={(e) => setDraft({ ...draft, phone: e.target.value })} /></Field>
                  <Field label="Bairro" className="sm:col-span-2"><input className="input" value={draft.neighborhood} onChange={(e) => setDraft({ ...draft, neighborhood: e.target.value })} /></Field>
                </div>
                <div className="internal p-4"><div className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-lilac"><Lock size={12} /> Notas internas</div><textarea className="input" rows={3} value={draft.notes} onChange={(e) => setDraft({ ...draft, notes: e.target.value })} /></div>
                <button onClick={() => { familyService.update(fam.id, draft); toast('Família atualizada'); }} className="btn-primary w-full">Salvar</button>
                <div className="card flex items-start gap-3 p-4 text-sm">
                  <KeyRound size={17} className="mt-0.5 shrink-0 text-blue" />
                  <div><div className="font-medium">Acesso da família</div><p className="mt-0.5 text-xs text-muted">{fam.email ? <>A família entra em <b className="text-ink">Primeiro acesso</b>, na tela de login, com o e-mail <b className="text-ink">{fam.email}</b> e cria a senha. Ela vê só as profissionais que você enviar para as vagas dela.</> : 'Cadastre o e-mail da família para ela poder acessar a área dela.'}</p>
                    <div className="mt-3 flex flex-wrap gap-2">
                      {fam.phone && <a href={waLink(fam.phone, fam.email ? `Olá, ${fam.contactName || ''}! Já pode acessar a área da sua família na Coração de Mãe: entre em ${window.location.origin}/login, toque em "Primeiro acesso" e use o e-mail ${fam.email} para criar sua senha.` : undefined)} target="_blank" rel="noreferrer" className="btn-ghost btn-sm"><MessageCircle size={13} /> {fam.email ? 'Enviar acesso no WhatsApp' : 'WhatsApp'}</a>}
                      {fam.email && <a href={`mailto:${fam.email}`} className="btn-ghost btn-sm"><Mail size={13} /> E-mail</a>}
                      {fam.phone && <a href={`tel:${fam.phone}`} className="btn-ghost btn-sm"><Phone size={13} /> Ligar</a>}
                    </div>
                  </div>
                </div>
              </div>
            )}
            {tab === 'vagas' && (
              <div className="space-y-2">
                {db.jobs.filter((j) => j.familyId === fam.id).map((j) => (
                  <Link key={j.id} to={`/admin/vagas/${j.id}`} className="flex items-center gap-3 rounded-xl border bd p-3.5 transition hover:border-blue/40">
                    <BriefcaseBusiness size={16} className="text-blue" /><div className="min-w-0 flex-1"><div className="text-sm font-medium">{j.title}</div><div className="flex items-center gap-1 text-xs text-muted"><MapPin size={11} /> {j.neighborhood} · {db.candidates.filter((c) => c.jobId === j.id && c.snapshot).length} perfil(is) enviado(s)</div></div><Badge tone={jobTone[j.status]}>{j.status}</Badge>
                  </Link>
                ))}
                <button onClick={() => setJobFor(fam.id)} className="btn-ghost w-full border-dashed"><Plus size={15} /> Nova vaga para esta família</button>
              </div>
            )}
          </div>
        )}
      </Sheet>

      <Sheet open={creating} onClose={() => setCreating(false)} title="Nova família"
        footer={<><button onClick={() => setCreating(false)} className="btn-ghost flex-1">Cancelar</button><button onClick={() => {
          if (!newFam.name.trim()) { toast('Informe o nome da família', 'warning'); return; }
          const id = familyService.create(newFam); setCreating(false); setParams({ f: id }); toast('Família cadastrada');
        }} className="btn-primary flex-1">Cadastrar</button></>}>
        <div className="grid gap-3">
          <Field label="Nome da família *"><input className="input" value={newFam.name} onChange={(e) => setNewFam({ ...newFam, name: e.target.value })} placeholder="Família Souza" /></Field>
          <Field label="Responsável"><input className="input" value={newFam.contactName} onChange={(e) => setNewFam({ ...newFam, contactName: e.target.value })} /></Field>
          <Field label="E-mail de acesso"><input className="input" type="email" value={newFam.email} onChange={(e) => setNewFam({ ...newFam, email: e.target.value })} /></Field>
          <Field label="Telefone"><input className="input" value={newFam.phone} onChange={(e) => setNewFam({ ...newFam, phone: e.target.value })} /></Field>
          <Field label="Bairro"><input className="input" value={newFam.neighborhood} onChange={(e) => setNewFam({ ...newFam, neighborhood: e.target.value })} /></Field>
          <Field label="Notas internas"><textarea className="input" rows={3} value={newFam.notes} onChange={(e) => setNewFam({ ...newFam, notes: e.target.value })} /></Field>
        </div>
      </Sheet>

      {jobFor && <JobForm open presetFamily={jobFor} onClose={() => setJobFor(null)} />}
    </div>
  );
}
