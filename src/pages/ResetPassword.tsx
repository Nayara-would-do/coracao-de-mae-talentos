import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { Brand } from '@/components/Brand';
import { remoteAuth } from '@/services';
import type { Role } from '@/types';

const routes: Record<Role, string> = { agency: '/admin', professional: '/profissional', family: '/familia' };

/** Página aberta pelo link de "Esqueci minha senha" */
export function ResetPassword() {
  const navigate = useNavigate();
  const [pw, setPw] = useState('');
  const [pw2, setPw2] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setError('');
    if (pw.length < 8) { setError('A senha precisa ter pelo menos 8 caracteres'); return; }
    if (pw !== pw2) { setError('As senhas não são iguais'); return; }
    setBusy(true);
    try { const s = await remoteAuth.updatePassword(pw); navigate(s ? routes[s.role] : '/login'); }
    catch (err) { setError((err as Error).message.includes('session') ? 'O link expirou. Peça um novo em "Esqueci minha senha".' : (err as Error).message); }
    setBusy(false);
  };
  return (
    <div className="app-bg flex min-h-screen items-center justify-center px-5 py-10">
      <div className="w-full max-w-md fade-in">
        <Link to="/" className="mb-8 flex justify-center"><Brand /></Link>
        <div className="card gradient-top p-6 md:p-8">
          <h1 className="font-display text-2xl font-semibold">Nova senha</h1>
          <p className="mt-1.5 text-sm text-muted">Crie uma senha com pelo menos 8 caracteres.</p>
          {error && <div className="mt-4 rounded-xl bg-red/10 px-3.5 py-3 text-sm text-red">{error}</div>}
          <form onSubmit={submit} className="mt-6 space-y-4">
            <label className="block"><span className="label">Nova senha</span><input type="password" required value={pw} onChange={(e) => setPw(e.target.value)} className="input h-12" autoComplete="new-password" /></label>
            <label className="block"><span className="label">Repita a senha</span><input type="password" required value={pw2} onChange={(e) => setPw2(e.target.value)} className="input h-12" autoComplete="new-password" /></label>
            <button disabled={busy} className="btn-primary h-12 w-full">{busy ? 'Salvando…' : 'Salvar e entrar'} <ArrowRight size={16} /></button>
          </form>
        </div>
      </div>
    </div>
  );
}
