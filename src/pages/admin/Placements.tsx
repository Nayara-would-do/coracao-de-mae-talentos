import { useState } from 'react';
import { Link } from 'react-router-dom';
import { CalendarCheck, Check, Handshake, RotateCcw, ShieldCheck } from 'lucide-react';
import { Avatar, Badge, Empty, Modal, PageHeader, Progress, Tabs, useToast } from '@/components/ui';
import { placementDates, placementService, useDB } from '@/services';
import { addDays, daysBetween, fmtDate, pName, todayISO } from '@/lib/profile';
import type { Placement } from '@/types';

export function Placements() {
  const db = useDB();
  const toast = useToast();
  const today = todayISO();
  const [tab, setTab] = useState<Placement['status']>('Ativa');
  const [ck, setCk] = useState<{ pl: Placement; day: 7 | 30 | 90 } | null>(null);
  const [note, setNote] = useState('');
  const [confirm, setConfirm] = useState<{ pl: Placement; to: Placement['status'] } | null>(null);
  const list = db.placements.filter((p) => p.status === tab);
  const count = (s: Placement['status']) => db.placements.filter((p) => p.status === s).length;

  return (
    <div className="fade-in">
      <PageHeader eyebrow="Operação" title="Contratações" description="Acompanhamento depois da contratação: experiência, garantia de reposição e check-ins de 7, 30 e 90 dias." />
      <div className="mb-4"><Tabs value={tab} onChange={setTab} tabs={[{ id: 'Ativa', label: 'Ativas', count: count('Ativa') }, { id: 'Reposição', label: 'Em reposição', count: count('Reposição') }, { id: 'Encerrada', label: 'Encerradas', count: count('Encerrada') }]} /></div>

      {!list.length ? <div className="card"><Empty icon={<Handshake size={24} />} title="Nenhuma contratação aqui" text="Quando você move alguém para “Contratada” numa vaga, a contratação aparece aqui." /></div> : (
        <div className="grid gap-4 lg:grid-cols-2">
          {list.map((pl) => {
            const p = db.professionals.find((x) => x.id === pl.professionalId); const fam = db.families.find((x) => x.id === pl.familyId); const job = db.jobs.find((x) => x.id === pl.jobId);
            const { trialEnds, guaranteeEnds } = placementDates(pl);
            const elapsed = daysBetween(pl.startDate, today);
            const inGuarantee = today <= guaranteeEnds;
            return (
              <div key={pl.id} className="card p-5">
                <div className="flex items-start gap-3">
                  {p && <Avatar name={pName(p)} src={p.photo} zoom />}
                  <div className="min-w-0 flex-1">
                    <Link to={`/admin/profissionais/${p?.id}`} className="font-medium hover:text-blue">{p ? pName(p) : '—'}</Link>
                    <div className="text-xs text-muted">{fam?.name} · <Link to={`/admin/vagas/${job?.id}`} className="hover:underline">{job?.title}</Link></div>
                  </div>
                  <Badge tone={pl.status === 'Ativa' ? 'green' : pl.status === 'Reposição' ? 'amber' : 'neutral'}>{pl.status}</Badge>
                </div>
                <div className="mt-4 grid grid-cols-3 gap-2 text-center text-xs">
                  <div className="rounded-xl border bd p-2.5"><div className="text-faint">Início</div><div className="mt-0.5 font-medium">{fmtDate(pl.startDate)}</div></div>
                  <div className="rounded-xl border bd p-2.5"><div className="text-faint">Experiência até</div><div className={`mt-0.5 font-medium ${today <= trialEnds ? 'text-amber' : ''}`}>{fmtDate(trialEnds)}</div></div>
                  <div className="rounded-xl border bd p-2.5"><div className="text-faint">Garantia até</div><div className={`mt-0.5 font-medium ${inGuarantee ? 'text-green' : ''}`}>{fmtDate(guaranteeEnds)}</div></div>
                </div>
                {pl.status === 'Ativa' && <div className="mt-3"><div className="mb-1 flex justify-between text-[11px] text-faint"><span>{Math.max(0, elapsed)} dias</span><span>{pl.guaranteeDays} dias de garantia</span></div><Progress value={(elapsed / pl.guaranteeDays) * 100} tone={inGuarantee ? 'blue' : 'green'} /></div>}
                <div className="mt-4 space-y-2">
                  {pl.checkins.map((c) => {
                    const due = addDays(pl.startDate, c.day);
                    const late = !c.done && due < today; const soon = !c.done && !late && daysBetween(today, due) <= 3;
                    return (
                      <button key={c.day} disabled={pl.status !== 'Ativa' && !c.done} onClick={() => { setCk({ pl, day: c.day }); setNote(c.note); }}
                        className={`flex w-full items-center gap-3 rounded-xl border px-3.5 py-2.5 text-left transition hover:border-blue/40 ${c.done ? 'border-green/25 bg-green/5' : late ? 'border-red/35 bg-red/5' : soon ? 'border-amber/35 bg-amber/5' : 'bd'}`}>
                        <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full ${c.done ? 'bg-green text-fg' : 'bg-ink/8 text-muted'}`}>{c.done ? <Check size={14} /> : <CalendarCheck size={14} />}</span>
                        <div className="min-w-0 flex-1"><div className="text-sm font-medium">Check-in de {c.day} dias</div><div className="truncate text-xs text-muted">{c.done ? c.note || 'Feito' : `${late ? 'Atrasado · ' : soon ? 'Em breve · ' : ''}${fmtDate(due)}`}</div></div>
                      </button>
                    );
                  })}
                </div>
                {pl.status === 'Ativa' && (
                  <div className="mt-4 flex gap-2 border-t bd pt-4">
                    <button onClick={() => setConfirm({ pl, to: 'Reposição' })} disabled={!inGuarantee} className="btn-ghost btn-sm flex-1" title={inGuarantee ? '' : 'Fora do período de garantia'}><RotateCcw size={13} /> Abrir reposição</button>
                    <button onClick={() => setConfirm({ pl, to: 'Encerrada' })} className="btn-ghost btn-sm flex-1">Encerrar</button>
                  </div>
                )}
                {pl.status === 'Reposição' && <Link to={`/admin/vagas/${pl.jobId}`} className="btn-primary btn-sm mt-4 w-full">Buscar substituta na vaga</Link>}
              </div>
            );
          })}
        </div>
      )}

      <Modal open={!!ck} onClose={() => setCk(null)} title={`Check-in de ${ck?.day} dias`}
        footer={<>{ck && ck.pl.checkins.find((c) => c.day === ck.day)?.done && <button onClick={() => { placementService.toggleCheckin(ck.pl.id, ck.day, false); setCk(null); }} className="btn-ghost">Desmarcar</button>}
          <button onClick={() => { if (ck) { placementService.toggleCheckin(ck.pl.id, ck.day, true, note); toast('Check-in registrado'); setCk(null); } }} className="btn-primary"><Check size={15} /> Registrar</button></>}>
        <p className="mb-3 text-sm text-muted">Como está a adaptação? Converse com a família e com a profissional e anote aqui.</p>
        <textarea className="input" rows={4} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Ex.: Família satisfeita, só pediu mais atenção à rotina de sono." />
      </Modal>

      <Modal open={!!confirm} onClose={() => setConfirm(null)} title={confirm?.to === 'Reposição' ? 'Abrir reposição?' : 'Encerrar contratação?'}
        footer={<><button onClick={() => setConfirm(null)} className="btn-ghost">Cancelar</button><button onClick={() => { if (confirm) { placementService.setStatus(confirm.pl.id, confirm.to); toast(confirm.to === 'Reposição' ? 'Reposição aberta: a vaga voltou a ficar aberta' : 'Contratação encerrada', 'info'); setConfirm(null); } }} className="btn-primary">Confirmar</button></>}>
        <p className="text-sm text-muted">{confirm?.to === 'Reposição'
          ? 'A vaga volta para “Aberta” e a profissional volta a ficar disponível no banco. A família continua no período de garantia.'
          : 'A profissional volta a ficar disponível no banco. O histórico continua guardado.'}</p>
        <div className="mt-3 flex items-center gap-2 text-xs text-faint"><ShieldCheck size={13} /> Fica registrado na auditoria.</div>
      </Modal>
    </div>
  );
}
