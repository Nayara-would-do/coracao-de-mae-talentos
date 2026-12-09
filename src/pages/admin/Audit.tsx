import { useMemo, useState } from 'react';
import { FileClock, Search } from 'lucide-react';
import { Empty, PageHeader } from '@/components/ui';
import { useDB } from '@/services';
import { fmtDate } from '@/lib/profile';

export function Audit() {
  const db = useDB();
  const [q, setQ] = useState('');
  const list = useMemo(() => db.audit.filter((a) => !q || `${a.actor} ${a.action} ${a.target}`.toLowerCase().includes(q.toLowerCase())), [db.audit, q]);
  const byDay = useMemo(() => {
    const m = new Map<string, typeof list>();
    list.forEach((a) => { const d = a.createdAt.slice(0, 10); m.set(d, [...(m.get(d) ?? []), a]); });
    return [...m.entries()];
  }, [list]);
  return (
    <div className="fade-in">
      <PageHeader eyebrow="Ajustes" title="Auditoria" description="Registro de quem fez o quê: aprovações, envios a famílias, mudanças no formulário e decisões das famílias." />
      <div className="relative mb-4 md:w-80"><Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-faint" /><input className="input h-10 pl-9" placeholder="Filtrar por pessoa ou ação" value={q} onChange={(e) => setQ(e.target.value)} /></div>
      {!list.length ? <div className="card"><Empty icon={<FileClock size={24} />} title="Nada registrado" /></div> : (
        <div className="space-y-5">
          {byDay.map(([day, items]) => (
            <div key={day}>
              <div className="mb-2 px-1 text-xs font-semibold uppercase tracking-[.14em] text-faint">{fmtDate(day)}</div>
              <div className="card rows">
                {items.map((a) => (
                  <div key={a.id} className="flex items-start gap-3 px-4 py-3 text-sm md:px-5">
                    <span className="mt-0.5 w-12 shrink-0 font-mono text-[11px] text-faint">{a.createdAt.slice(11, 16) || '—'}</span>
                    <div className="min-w-0"><span className="font-medium">{a.actor}</span> <span className="text-muted">{a.action}</span><div className="truncate text-xs text-faint">{a.target}</div></div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
