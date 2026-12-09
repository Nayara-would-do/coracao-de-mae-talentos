import { useEffect, useState } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowRight, CheckCircle2, ChevronRight, HeartHandshake, Home, LockKeyhole, MailCheck, ShieldCheck } from 'lucide-react';
import { Brand } from '@/components/Brand';
import { ThemeButton } from '@/components/ui';
import { auth, live, remoteAuth, useSession, useStatus } from '@/services';
import type { Role } from '@/types';

const routes: Record<Role, string> = { agency: '/admin', professional: '/profissional', family: '/familia' };
type Mode = 'entrar' | 'primeiro' | 'esqueci';

export function Login() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const session = useSession();
  const status = useStatus();
  const [mode, setMode] = useState<Mode>('entrar');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [password2, setPassword2] = useState('');
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState(params.get('confirmado') ? 'E-mail confirmado! Agora é só entrar.' : '');
  useEffect(() => { setError(''); }, [mode]);

  if (live && status.ready && session) return <Navigate to={session.role === 'professional' && !session.userId ? '/cadastro' : routes[session.role]} replace />;

  const enterDemo = (role: Role) => { auth.enterAs(role); navigate(routes[role]); };
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!live) { enterDemo(params.get('perfil') === 'familia' ? 'family' : email.includes('suelen') ? 'agency' : 'professional'); return; }
    setBusy(true); setError(''); setInfo('');
    try {
      if (mode === 'entrar') {
        const s = await remoteAuth.signIn(email, password);
        if (s) navigate(s.role === 'professional' && !s.userId ? '/cadastro' : routes[s.role]);
      } else if (mode === 'primeiro') {
        if (password.length < 8) throw new Error('A senha precisa ter pelo menos 8 caracteres');
        if (password !== password2) throw new Error('As senhas não são iguais');
        const loggedIn = await remoteAuth.signUp(email, password, name);
        if (loggedIn) { const s = await remoteAuth.signIn(email, password); if (s) navigate(routes[s.role]); }
        else { setInfo('Enviamos um link de confirmação para o seu e-mail. Abra o link e depois entre com sua senha.'); setMode('entrar'); }
      } else {
        await remoteAuth.resetPassword(email);
        setInfo('Se esse e-mail tiver conta, você vai receber um link para criar uma nova senha.'); setMode('entrar');
      }
    } catch (err) { setError((err as Error).message); }
    setBusy(false);
  };

  const demo: { role: Role; label: string; hint: string; icon: typeof ShieldCheck; cls: string }[] = [
    { role: 'agency', label: 'Agência (Suelen)', hint: 'gestão completa', icon: ShieldCheck, cls: 'bg-blue/12 text-blue' },
    { role: 'professional', label: 'Profissional', hint: 'Ana Paula · babá', icon: HeartHandshake, cls: 'bg-pink/12 text-pink' },
    { role: 'family', label: 'Família', hint: 'Família Almeida', icon: Home, cls: 'bg-lilac/12 text-lilac' },
  ];
  const titles: Record<Mode, [string, string]> = {
    entrar: ['Entrar', 'Acesse sua área na Coração de Mãe.'],
    primeiro: ['Primeiro acesso', 'Para quem a agência já cadastrou (famílias, equipe e profissionais): use o e-mail que está com a agência e crie sua senha.'],
    esqueci: ['Esqueci minha senha', 'Informe seu e-mail para receber o link de nova senha.'],
  };

  return (
    <div className="app-bg flex min-h-screen items-center justify-center px-5 py-10">
      <div className="absolute right-4 top-4"><ThemeButton /></div>
      <div className="w-full max-w-md fade-in">
        <Link to="/" className="mb-8 flex justify-center"><Brand /></Link>
        <div className="card gradient-top p-6 md:p-8">
          <h1 className="font-display text-2xl font-semibold">{titles[mode][0]}</h1>
          <p className="mt-1.5 text-sm text-muted">{titles[mode][1]}</p>
          {info && <div className="mt-4 flex gap-2 rounded-xl bg-green/10 px-3.5 py-3 text-sm text-green">{info.startsWith('E-mail confirmado') ? <CheckCircle2 size={17} className="shrink-0" /> : <MailCheck size={17} className="shrink-0" />}<span className="text-ink">{info}</span></div>}
          {error && <div className="mt-4 rounded-xl bg-red/10 px-3.5 py-3 text-sm text-red">{error}</div>}
          <form onSubmit={submit} className="mt-6 space-y-4">
            {mode === 'primeiro' && <label className="block"><span className="label">Seu nome</span><input required value={name} onChange={(e) => setName(e.target.value)} className="input h-12" autoComplete="name" /></label>}
            <label className="block"><span className="label">E-mail</span><input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="voce@exemplo.com" className="input h-12" autoComplete="email" /></label>
            {mode !== 'esqueci' && <label className="block"><span className="label">{mode === 'primeiro' ? 'Crie uma senha' : 'Senha'}</span><input type="password" required value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" className="input h-12" autoComplete={mode === 'primeiro' ? 'new-password' : 'current-password'} /></label>}
            {mode === 'primeiro' && <label className="block"><span className="label">Repita a senha</span><input type="password" required value={password2} onChange={(e) => setPassword2(e.target.value)} className="input h-12" autoComplete="new-password" /></label>}
            <button disabled={busy} className="btn-primary h-12 w-full">{busy ? 'Aguarde…' : mode === 'entrar' ? 'Entrar' : mode === 'primeiro' ? 'Criar acesso' : 'Enviar link'} {!busy && <ArrowRight size={16} />}</button>
          </form>
          {live && (
            <div className="mt-4 flex flex-col items-center gap-2 text-xs text-muted">
              {mode !== 'entrar' && <button onClick={() => setMode('entrar')} className="text-blue hover:underline">Voltar para entrar</button>}
              {mode === 'entrar' && <>
                <button onClick={() => setMode('esqueci')} className="hover:text-ink hover:underline">Esqueci minha senha</button>
                <button onClick={() => setMode('primeiro')} className="hover:text-ink hover:underline">Primeiro acesso (já tenho cadastro na agência)</button>
              </>}
            </div>
          )}
          <p className="mt-5 text-center text-xs text-muted">É profissional e ainda não tem cadastro? <Link to="/cadastro" className="font-medium text-blue hover:underline">Inscreva-se aqui</Link></p>

          {!live && <>
            <div className="my-6 flex items-center gap-3 text-[10px] uppercase tracking-[.18em] text-faint"><span className="h-px flex-1 bg-ink/10" /> Demonstração <span className="h-px flex-1 bg-ink/10" /></div>
            <div className="grid gap-2">
              {demo.map(({ role, label, hint, icon: Icon, cls }) => (
                <button key={role} onClick={() => enterDemo(role)} className="flex min-h-[48px] items-center gap-3 rounded-xl border bd px-3.5 text-left text-sm transition hover:border-blue/40 hover:bg-blue/5">
                  <span className={`flex h-8 w-8 items-center justify-center rounded-lg ${cls}`}><Icon size={16} /></span>
                  <span className="flex-1"><span className="font-medium">{label}</span> <span className="text-xs text-muted">· {hint}</span></span>
                  <ChevronRight size={16} className="text-faint" />
                </button>
              ))}
            </div>
          </>}
        </div>
        <div className="mt-5 flex items-center justify-center gap-2 text-[11px] text-faint"><LockKeyhole size={12} /> {live ? 'Conexão segura · seus dados protegidos' : 'Ambiente de demonstração com dados fictícios'}</div>
      </div>
    </div>
  );
}
