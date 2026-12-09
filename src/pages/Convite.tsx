import { useEffect, useState } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom';
import { AlertCircle, ArrowRight, HeartHandshake, MailCheck } from 'lucide-react';
import { Brand } from '@/components/Brand';
import { Loading } from '@/components/Loading';
import { ThemeButton } from '@/components/ui';
import { live, remoteAuth, useDB, useSession, useStatus } from '@/services';
import { reload, remoteInvites } from '@/services/remote';

/** Link individual que a agência manda pelo WhatsApp para quem já tem cadastro importado */
export function Convite() {
  const { token = '' } = useParams();
  const db = useDB();
  const navigate = useNavigate();
  const session = useSession();
  const status = useStatus();
  const [info, setInfo] = useState<{ firstName: string; valid: boolean } | null | undefined>(undefined);
  const [form, setForm] = useState({ email: '', password: '', password2: '' });
  const [consent, setConsent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [sent, setSent] = useState(false);

  useEffect(() => {
    if (!live) { setInfo(null); return; }
    remoteInvites.info(token).then(setInfo).catch(() => setInfo(null));
  }, [token]);

  if (!live || (live && (!status.ready || info === undefined))) return live ? <Loading /> : <Shell><Box title="Convite indisponível" text="Os convites funcionam só na versão com banco de dados." /></Shell>;
  if (session?.role === 'professional' && session.userId) return <Navigate to="/profissional" replace />;
  if (session && session.role !== 'professional') return <Shell><Box icon={<AlertCircle size={28} />} title="Você está com outra conta aberta" text="Este link é para a profissional criar o acesso dela. Saia da sua conta ou abra o link em outro aparelho." /></Shell>;
  if (!info || !info.valid) {
    return <Shell><Box icon={<AlertCircle size={28} />} title="Este convite não vale mais" text={`Ele já foi usado ou foi trocado por um novo. Se você já criou sua senha, é só entrar. Se não, peça um novo link para a ${db.settings.agencyName} pelo WhatsApp.`} action={<Link to="/login" className="btn-primary mt-6 w-full">Entrar <ArrowRight size={16} /></Link>} /></Shell>;
  }

  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setError('');
    if (!consent) { setError('Marque a autorização para continuar'); return; }
    setBusy(true);
    try {
      if (session) {
        // Já está logada (ex.: criou a conta antes): só liga a ficha
        const s = await remoteInvites.claim(token, true);
        if (s?.userId) navigate('/profissional', { replace: true });
        else setError('Não foi possível ligar seu cadastro. Fale com a agência.');
      } else {
        if (form.password.length < 8) throw new Error('A senha precisa ter pelo menos 8 caracteres');
        if (form.password !== form.password2) throw new Error('As senhas não são iguais');
        const loggedIn = await remoteAuth.signUp(form.email, form.password, info.firstName, { invite_token: token, invite_consent: true });
        if (loggedIn) { await reload(); navigate('/profissional', { replace: true }); }
        else setSent(true);
      }
    } catch (err) { setError((err as Error).message); }
    setBusy(false);
  };

  if (sent) {
    return <Shell><Box icon={<MailCheck size={28} />} title="Falta só confirmar seu e-mail" text={`Enviamos um link para ${form.email}. Abra o link e entre com a senha que você criou: seu cadastro já vai estar lá, é só completar o que faltar.`} action={<Link to="/login" className="btn-primary mt-6 w-full">Já confirmei, quero entrar</Link>} /></Shell>;
  }

  return (
    <Shell>
      <div className="card gradient-top fade-in mx-auto max-w-md p-6 md:p-8">
        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-pink/12 text-pink"><HeartHandshake size={26} /></div>
        <h1 className="text-center font-display text-2xl font-semibold">Olá{info.firstName ? `, ${info.firstName}` : ''}!</h1>
        <p className="mt-2 text-center text-sm leading-6 text-muted">Seu cadastro já está na {db.settings.agencyName}. {session ? 'Confirme abaixo para ligar o cadastro à sua conta.' : 'Crie sua senha para conferir seus dados e completar o que faltar.'}</p>
        {error && <div className="mt-4 rounded-xl bg-red/10 px-3.5 py-3 text-sm text-red">{error}</div>}
        <form onSubmit={submit} className="mt-6 space-y-4">
          {!session && <>
            <label className="block"><span className="label">Seu e-mail</span><input type="email" required className="input h-12" autoComplete="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></label>
            <label className="block"><span className="label">Crie uma senha (mín. 8)</span><input type="password" required className="input h-12" autoComplete="new-password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} /></label>
            <label className="block"><span className="label">Repita a senha</span><input type="password" required className="input h-12" autoComplete="new-password" value={form.password2} onChange={(e) => setForm({ ...form, password2: e.target.value })} /></label>
          </>}
          <label className="flex cursor-pointer items-start gap-3 rounded-xl border bd p-3.5 text-sm">
            <input type="checkbox" className="mt-0.5 h-5 w-5 shrink-0 accent-[rgb(var(--blue))]" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
            <span className="leading-6 text-muted">Autorizo a {db.settings.agencyName} a guardar meus dados para me indicar a vagas. Meu telefone, e-mail, documentos e o contato das minhas referências <b className="text-ink">nunca</b> são mostrados às famílias.</span>
          </label>
          <button disabled={busy} className="btn-pink h-12 w-full">{busy ? 'Aguarde…' : session ? 'Ligar meu cadastro' : 'Criar meu acesso'} {!busy && <ArrowRight size={16} />}</button>
        </form>
        {!session && <p className="mt-4 text-center text-xs text-muted">Já tem senha? <Link to="/login" className="text-blue hover:underline">Entrar</Link></p>}
      </div>
    </Shell>
  );
}

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <div className="app-bg flex min-h-screen flex-col items-center justify-center px-5 py-10">
      <div className="absolute right-4 top-4"><ThemeButton /></div>
      <Link to="/" className="mb-8"><Brand /></Link>
      <div className="w-full">{children}</div>
    </div>
  );
}

function Box({ icon, title, text, action }: { icon?: React.ReactNode; title: string; text: string; action?: React.ReactNode }) {
  return (
    <div className="card fade-in mx-auto max-w-md p-8 text-center">
      {icon && <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-blue/12 text-blue">{icon}</div>}
      <h1 className="font-display text-xl font-semibold">{title}</h1>
      <p className="mt-2 text-sm leading-6 text-muted">{text}</p>
      {action}
    </div>
  );
}
