import { useEffect, useMemo, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  BriefcaseBusiness, ClipboardCheck, FileClock, Handshake, Home, Inbox, LayoutDashboard, ListChecks, LogOut, Menu,
  PanelLeftClose, PanelLeftOpen, Search, Settings, Users, X,
} from 'lucide-react';
import { Brand } from '@/components/Brand';
import { Avatar, ThemeButton } from '@/components/ui';
import { auth, useDB, useSession } from '@/services';
import { storage } from '@/services/store';

export function AdminShell() {
  const db = useDB();
  const session = useSession();
  const navigate = useNavigate();
  const location = useLocation();
  const [collapsed, setCollapsed] = useState(() => storage.get('cdm-sidebar') === '1');
  const [drawer, setDrawer] = useState(false);
  const [q, setQ] = useState('');

  useEffect(() => setDrawer(false), [location.pathname]);
  useEffect(() => { storage.set('cdm-sidebar', collapsed ? '1' : '0'); }, [collapsed]);

  const pending = db.professionals.filter((p) => p.applicationStatus === 'Pendente').length;
  const familyNews = db.candidates.filter((c) => c.stage === 'Enviada à família' && ['Favorito', 'Escolhida', 'Recusado'].includes(c.familyDecision)).length;
  const interested = db.candidates.filter((c) => c.stage === 'Interessada').length;

  const groups = useMemo(() => [
    { title: 'Operação', items: [
      { label: 'Visão geral', to: '/admin', icon: LayoutDashboard, end: true },
      { label: 'Inscrições', to: '/admin/inscricoes', icon: Inbox, count: pending, tone: 'amber' },
      { label: 'Banco de talentos', to: '/admin/profissionais', icon: Users },
      { label: 'Vagas', to: '/admin/vagas', icon: BriefcaseBusiness, count: interested + familyNews, tone: 'blue' },
      { label: 'Famílias', to: '/admin/familias', icon: Home },
      { label: 'Contratações', to: '/admin/contratacoes', icon: Handshake },
    ] },
    { title: 'Ajustes', items: [
      { label: 'Formulário', to: '/admin/formulario', icon: ListChecks },
      { label: 'Configurações', to: '/admin/configuracoes', icon: Settings },
      { label: 'Auditoria', to: '/admin/auditoria', icon: FileClock },
    ] },
  ], [pending, familyNews, interested]);

  const countClass: Record<string, string> = { amber: 'bg-amber/15 text-amber', blue: 'bg-blue/15 text-blue', pink: 'bg-pink/15 text-pink' };

  const Nav = ({ mini }: { mini: boolean }) => (
    <nav className="space-y-6">
      {groups.map((g) => (
        <div key={g.title}>
          <div className={`mb-2 px-3 text-[10px] font-semibold uppercase tracking-[.2em] text-faint ${mini ? 'text-center' : ''}`}>{mini ? '•' : g.title}</div>
          <div className="space-y-0.5">
            {g.items.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink key={item.to} to={item.to} end={'end' in item && item.end} title={mini ? item.label : undefined}
                  className={({ isActive }) => `group relative flex min-h-[42px] items-center gap-3 rounded-xl px-3 text-sm transition ${mini ? 'justify-center' : ''} ${isActive ? 'bg-blue/12 font-medium text-ink' : 'text-muted hover:bg-ink/5 hover:text-ink'}`}>
                  {({ isActive }) => (
                    <>
                      {isActive && <span className="absolute left-0 top-1/2 h-5 w-[3px] -translate-y-1/2 rounded-r-full bg-gradient-to-b from-pink to-blue" />}
                      <Icon size={18} strokeWidth={1.8} className={isActive ? 'text-blue' : ''} />
                      {!mini && <span className="flex-1 truncate">{item.label}</span>}
                      {!!('count' in item && item.count) && (mini
                        ? <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-pink" />
                        : <span className={`rounded-full px-1.5 py-0.5 font-mono text-[10px] ${countClass[item.tone ?? 'blue']}`}>{item.count}</span>)}
                    </>
                  )}
                </NavLink>
              );
            })}
          </div>
        </div>
      ))}
    </nav>
  );

  const signOut = () => { auth.signOut(); navigate('/login'); };
  const search = (e: React.FormEvent) => { e.preventDefault(); navigate(`/admin/profissionais?busca=${encodeURIComponent(q)}`); setQ(''); };

  return (
    <div className="app-bg min-h-screen">
      {/* Sidebar desktop */}
      <aside className={`fixed inset-y-0 left-0 z-40 hidden flex-col border-r bd bg-canvas/85 px-3 py-5 backdrop-blur-xl lg:flex ${collapsed ? 'w-[76px]' : 'w-[248px]'}`}>
        <div className={`mb-8 flex items-center px-1.5 ${collapsed ? 'justify-center' : 'justify-between'}`}>
          <Brand compact={collapsed} />
          {!collapsed && <button onClick={() => setCollapsed(true)} className="icon-btn h-8 w-8" title="Recolher menu"><PanelLeftClose size={16} /></button>}
        </div>
        {collapsed && <button onClick={() => setCollapsed(false)} className="icon-btn mx-auto mb-4 h-8 w-8" title="Expandir menu"><PanelLeftOpen size={16} /></button>}
        <div className="scroll-thin flex-1 overflow-y-auto"><Nav mini={collapsed} /></div>
        <div className={`mt-4 flex items-center gap-3 border-t bd px-1.5 pt-4 ${collapsed ? 'flex-col' : ''}`}>
          <Avatar name={session?.name ?? 'Agência'} size="sm" />
          {!collapsed && <div className="min-w-0 flex-1"><div className="truncate text-sm font-medium">{session?.name}</div><div className="text-[11px] text-faint">Administradora</div></div>}
          <button onClick={signOut} className="icon-btn h-9 w-9" title="Sair"><LogOut size={16} /></button>
        </div>
      </aside>

      {/* Drawer mobile */}
      {drawer && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={() => setDrawer(false)} />
          <div className="slide-left absolute inset-y-0 left-0 flex w-[280px] flex-col border-r bd bg-surface px-3 py-5">
            <div className="mb-6 flex items-center justify-between px-1.5"><Brand /><button onClick={() => setDrawer(false)} className="icon-btn"><X size={18} /></button></div>
            <div className="scroll-thin flex-1 overflow-y-auto"><Nav mini={false} /></div>
            <button onClick={signOut} className="btn-ghost mt-4 w-full"><LogOut size={16} /> Sair</button>
          </div>
        </div>
      )}

      <div className={collapsed ? 'lg:pl-[76px]' : 'lg:pl-[248px]'}>
        <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b bd bg-canvas/80 px-4 backdrop-blur-xl md:px-8">
          <button onClick={() => setDrawer(true)} className="icon-btn -ml-2 lg:hidden" aria-label="Menu"><Menu size={20} /></button>
          <div className="lg:hidden"><Brand compact /></div>
          <form onSubmit={search} className="relative ml-auto w-full max-w-xs md:ml-0 md:max-w-sm">
            <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-faint" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar profissional…" className="input h-10 pl-9" />
          </form>
          <div className="ml-auto hidden items-center gap-1 md:flex">
            <button onClick={() => navigate('/admin/inscricoes')} className="icon-btn relative" title="Inscrições pendentes">
              <ClipboardCheck size={18} />{pending > 0 && <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-amber" />}
            </button>
            <ThemeButton />
          </div>
          <div className="md:hidden"><ThemeButton /></div>
        </header>
        <main className="mx-auto w-full max-w-[1400px] px-4 py-6 pb-24 md:px-8 md:py-8"><Outlet /></main>
      </div>
    </div>
  );
}
