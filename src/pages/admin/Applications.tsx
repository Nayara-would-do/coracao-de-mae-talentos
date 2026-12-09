import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, ChevronRight, Inbox, MapPin, X } from 'lucide-react';
import { Avatar, Badge, Empty, Modal, PageHeader, Sheet, Tabs, Toggle, useToast } from '@/components/ui';
import { ProfileAnswers } from '@/components/ProfileAnswers';
import { professionalService, settingsService, useDB } from '@/services';
import { completeness, fmtDate, pAge, pCategories, pHood, pName, pYears } from '@/lib/profile';
import { applicationTone } from '@/lib/tones';
import type { ApplicationStatus } from '@/types';

const presets = [
  'Experiência abaixo do mínimo exigido pela agência.',
  'Referências não puderam ser confirmadas.',
  'Região de atuação fora da nossa área de atendimento.',
  'Cadastro incompleto. Pode se inscrever novamente com todas as informações.',
];

export function Applications() {
  const db = useDB();
  const toast = useToast();
  const [tab, setTab] = useState<ApplicationStatus>('Pendente');
  const [openId, setOpenId] = useState<string | null>(null);
  const [rejectId, setRejectId] = useState<string | null>(null);
  const [reason, setReason] = useState('');

  const list = useMemo(() => db.professionals.filter((p) => p.applicationStatus === tab).sort((a, b) => b.createdAt.localeCompare(a.createdAt)), [db.professionals, tab]);
  const count = (s: ApplicationStatus) => db.professionals.filter((p) => p.applicationStatus === s).length;
  const open = db.professionals.find((p) => p.id === openId);

  const approve = (id: string) => { professionalService.approve(id); toast('Inscrição aprovada: a profissional entrou no banco'); setOpenId(null); };
  const reject = () => { if (!rejectId) return; professionalService.reject(rejectId, reason.trim() || presets[0]); toast('Inscrição recusada', 'info'); setRejectId(null); setOpenId(null); setReason(''); };

  return (
    <div className="fade-in">
      <PageHeader eyebrow="Operação" title="Inscrições" description="Novos cadastros que chegaram pelo formulário. Aprove para entrar no banco de talentos ou recuse com um motivo." />

      <div className="card mb-5 flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
        <Toggle checked={db.settings.applicationsOpen} onChange={(v) => { settingsService.update({ applicationsOpen: v }); toast(v ? 'Inscrições abertas' : 'Inscrições fechadas', v ? 'success' : 'warning'); }}
          label={db.settings.applicationsOpen ? 'Recebendo inscrições' : 'Inscrições fechadas'} description="Fecha o formulário público quando o banco estiver cheio." />
        <Link to="/admin/formulario" className="btn-ghost btn-sm">Editar formulário <ChevronRight size={14} /></Link>
      </div>

      <div className="mb-4"><Tabs value={tab} onChange={setTab} tabs={[{ id: 'Pendente', label: 'Aguardando', count: count('Pendente') }, { id: 'Aprovada', label: 'Aprovadas', count: count('Aprovada') }, { id: 'Recusada', label: 'Recusadas', count: count('Recusada') }]} /></div>

      {!list.length ? (
        <div className="card"><Empty icon={<Inbox size={24} />} title={tab === 'Pendente' ? 'Nenhuma inscrição esperando' : 'Nada por aqui'} text={tab === 'Pendente' ? 'Quando alguém se cadastrar pelo formulário, aparece aqui.' : undefined} /></div>
      ) : (
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {list.map((p) => (
            <div key={p.id} className="card card-hover flex flex-col p-4">
              <button onClick={() => setOpenId(p.id)} className="flex items-start gap-3 text-left">
                <Avatar name={pName(p)} src={p.photo} />
                <div className="min-w-0 flex-1">
                  <div className="truncate font-medium">{pName(p)}</div>
                  <div className="mt-0.5 flex items-center gap-1 text-xs text-muted"><MapPin size={11} /> {pHood(p)} · {pAge(p) ?? '—'} anos · {pYears(p)} anos de exp.</div>
                </div>
                <Badge tone={applicationTone[p.applicationStatus]}>{fmtDate(p.createdAt)}</Badge>
              </button>
              <div className="mt-3 flex flex-wrap gap-1.5">{pCategories(p).slice(0, 3).map((c) => <span key={c} className="chip">{c}</span>)}</div>
              <div className="mt-3 text-[11px] text-faint">Cadastro {completeness(db, p)}% completo</div>
              {p.applicationStatus === 'Recusada' && p.rejectionReason && <p className="mt-2 rounded-lg bg-red/8 px-3 py-2 text-xs text-muted">{p.rejectionReason}</p>}
              <div className="mt-4 flex gap-2 border-t bd pt-3">
                <button onClick={() => setOpenId(p.id)} className="btn-ghost btn-sm flex-1">Ver respostas</button>
                {p.applicationStatus !== 'Aprovada' && <button onClick={() => approve(p.id)} className="btn-primary btn-sm flex-1"><Check size={14} /> Aprovar</button>}
                {p.applicationStatus === 'Aprovada' && <Link to={`/admin/profissionais/${p.id}`} className="btn-primary btn-sm flex-1">Abrir ficha</Link>}
              </div>
            </div>
          ))}
        </div>
      )}

      <Sheet open={!!open} onClose={() => setOpenId(null)} title={open ? pName(open) : ''} subtitle={open ? `Inscrição de ${fmtDate(open.createdAt)} · ${completeness(db, open)}% completa` : ''} wide
        footer={open && <>
          {open.applicationStatus !== 'Recusada' && <button onClick={() => { setRejectId(open.id); setReason(''); }} className="btn-danger flex-1"><X size={16} /> Recusar</button>}
          {open.applicationStatus !== 'Aprovada' ? <button onClick={() => approve(open.id)} className="btn-primary flex-1"><Check size={16} /> Aprovar</button>
            : <Link to={`/admin/profissionais/${open.id}`} className="btn-primary flex-1">Abrir ficha completa</Link>}
        </>}>
        {open && <><div className="mb-5"><Avatar name={pName(open)} src={open.photo} size="xl" zoom /></div><ProfileAnswers db={db} p={open} showReferenceChecks={false} /></>}
      </Sheet>

      <Modal open={!!rejectId} onClose={() => setRejectId(null)} title="Recusar inscrição"
        footer={<><button className="btn-ghost" onClick={() => setRejectId(null)}>Cancelar</button><button className="btn-danger" onClick={reject}>Recusar inscrição</button></>}>
        <p className="mb-3 text-sm text-muted">O motivo fica registrado na ficha e aparece para a profissional na área dela.</p>
        <div className="mb-3 flex flex-col gap-1.5">
          {presets.map((p) => <button key={p} onClick={() => setReason(p)} className={`rounded-lg border px-3 py-2 text-left text-xs transition ${reason === p ? 'border-blue/50 bg-blue/8' : 'bd hover:border-blue/30'}`}>{p}</button>)}
        </div>
        <textarea className="input" rows={3} placeholder="Ou escreva o motivo…" value={reason} onChange={(e) => setReason(e.target.value)} />
      </Modal>
    </div>
  );
}
