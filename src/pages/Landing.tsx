import { Link } from 'react-router-dom';
import { ArrowRight, HeartHandshake, LockKeyhole, ShieldCheck, Sparkles, UserRoundCheck } from 'lucide-react';
import { Brand } from '@/components/Brand';
import { ThemeButton } from '@/components/ui';
import { live, useDB } from '@/services';

export function Landing() {
  const db = useDB();
  const available = db.professionals.filter((p) => p.applicationStatus === 'Aprovada' && p.availableNow && !p.hidden).length;
  const total = db.professionals.filter((p) => p.applicationStatus === 'Aprovada').length;
  return (
    <div className="app-bg flex min-h-screen flex-col overflow-x-hidden">
      <header className="mx-auto flex w-full max-w-6xl items-center justify-between px-5 py-5 md:px-8">
        <Brand />
        <div className="flex items-center gap-1">
          <ThemeButton />
          <Link to="/login" className="btn-ghost btn-sm ml-1">Entrar <ArrowRight size={14} /></Link>
        </div>
      </header>

      <main className="mx-auto grid w-full max-w-6xl flex-1 items-center gap-12 px-5 pb-16 pt-8 md:px-8 md:pt-16 lg:grid-cols-[1.1fr_.9fr] lg:gap-16">
        <div className="fade-in">
          <span className="chip mb-6 text-blue"><span className="h-1.5 w-1.5 rounded-full bg-green" /> Curadoria de profissionais do lar · Rio de Janeiro</span>
          <h1 className="max-w-2xl font-display text-[34px] font-semibold leading-[1.12] tracking-tight md:text-6xl">
            Gente de confiança para cuidar do que mais importa.
          </h1>
          <p className="mt-5 max-w-xl text-base leading-7 text-muted md:text-lg md:leading-8">
            A Coração de Mãe aproxima famílias e profissionais do lar com seleção cuidadosa, referências checadas e acompanhamento depois da contratação.
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Link to="/cadastro" className="btn-primary min-h-[50px] px-6">Quero trabalhar com a agência <ArrowRight size={16} /></Link>
            <Link to="/login?perfil=familia" className="btn-ghost min-h-[50px] px-6">Sou família contratante</Link>
          </div>
          <div className="mt-8 flex flex-wrap gap-x-6 gap-y-3 text-xs text-muted">
            <span className="flex items-center gap-2"><ShieldCheck size={15} className="text-green" /> Referências verificadas</span>
            <span className="flex items-center gap-2"><LockKeyhole size={15} className="text-lilac" /> Seus dados protegidos</span>
            <span className="flex items-center gap-2"><HeartHandshake size={15} className="text-pink" /> Acompanhamento pós-contratação</span>
          </div>
        </div>

        <div className="relative fade-in">
          <div className="absolute -inset-8 rounded-full bg-blue/10 blur-3xl" />
          <div className="card relative p-2.5 shadow-2xl">
            <div className="rounded-[14px] border bd bg-elevated p-5 md:p-6">
              <div className="flex items-center justify-between border-b bd pb-4">
                <div><div className="eyebrow">Banco de talentos</div><div className="mt-1 font-display text-lg font-semibold">Curadoria viva</div></div>
                <Sparkles size={20} className="text-pink" />
              </div>
              {!live && <div className="mt-5 grid grid-cols-2 gap-3">
                <div className="rounded-xl border bd bg-surface p-4"><div className="font-mono text-2xl">{total}</div><div className="mt-1 text-[11px] text-muted">profissionais selecionadas</div></div>
                <div className="rounded-xl border bd bg-surface p-4"><div className="font-mono text-2xl text-green">{available}</div><div className="mt-1 text-[11px] text-muted">disponíveis agora</div></div>
              </div>}
              <div className="mt-3 space-y-0 rounded-xl border bd bg-surface px-4 py-1">
                {[['Babá de recém-nascido', 'Barra da Tijuca', 'Selo CM'], ['Governanta', 'Leblon', 'Ref. validadas'], ['Cuidadora de idosos', 'Botafogo', 'Enfermagem']].map(([role, hood, tag]) => (
                  <div key={role} className="flex items-center gap-3 border-b bd py-3 last:border-0">
                    <div className="flex h-8 w-8 items-center justify-center rounded-full bg-blue/12 text-blue"><UserRoundCheck size={15} /></div>
                    <div className="min-w-0 flex-1"><div className="truncate text-xs font-medium">{role}</div><div className="text-[10px] text-muted">{hood}</div></div>
                    <span className="rounded-full bg-pink/12 px-2 py-0.5 text-[10px] text-pink">{tag}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </main>

      <footer className="mx-auto flex w-full max-w-6xl flex-col gap-2 border-t bd px-5 py-6 text-xs text-faint md:flex-row md:justify-between md:px-8">
        <span>© 2026 {db.settings.agencyName}</span><span>Rio de Janeiro · Assessoria do lar</span>
      </footer>
    </div>
  );
}
