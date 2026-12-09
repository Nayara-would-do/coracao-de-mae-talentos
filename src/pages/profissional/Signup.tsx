import { useEffect, useMemo, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Check, CheckCircle2, Cloud, Lock, MailCheck, Pencil, X } from 'lucide-react';
import { Brand } from '@/components/Brand';
import { Progress, ThemeButton } from '@/components/ui';
import { QuestionInput, validate } from '@/components/QuestionInput';
import { PhotoUpload } from '@/components/PhotoUpload';
import { auth, live, professionalService, remoteAuth, useDB, useSession, useStatus } from '@/services';
import { Loading } from '@/components/Loading';
import { storage } from '@/services/store';
import { formatAnswer, isAnswered, visibleQuestions } from '@/lib/profile';
import type { AnswerValue, Answers, Experience } from '@/types';

const DRAFT_KEY = 'cdm-signup-draft';

export function Signup() {
  const db = useDB();
  const navigate = useNavigate();
  const session = useSession();
  const status = useStatus();
  const [account, setAccount] = useState({ email: '', password: '', password2: '' });
  const [busy, setBusy] = useState(false);
  const [needsConfirm, setNeedsConfirm] = useState(false);
  const steps = useMemo(() => {
    const qs = visibleQuestions(db);
    return [...db.sections].filter((s) => !s.hidden).sort((a, b) => a.order - b.order)
      .map((s) => ({ section: s, questions: qs.filter((q) => q.sectionId === s.id).sort((a, b) => a.order - b.order) }))
      .filter((s) => s.questions.length);
  }, [db.sections, db.questions]);

  const saved = (() => { try { return JSON.parse(storage.get(DRAFT_KEY) ?? 'null') as { answers: Answers; step: number } | null; } catch { return null; } })();
  const [answers, setAnswers] = useState<Answers>(saved?.answers ?? {});
  const [step, setStep] = useState(Math.min(saved?.step ?? 0, steps.length));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [consent, setConsent] = useState(false);
  const [done, setDone] = useState<string | null>(null);
  const [savedAt, setSavedAt] = useState<number | null>(null);
  const [submitError, setSubmitError] = useState('');
  const [photo, setPhoto] = useState<string | undefined>(() => storage.get('cdm-signup-photo') ?? undefined);
  useEffect(() => { storage.set('cdm-signup-photo', photo ?? null); }, [photo]);

  useEffect(() => {
    if (done) return;
    const t = setTimeout(() => { storage.set(DRAFT_KEY, JSON.stringify({ answers, step })); if (Object.keys(answers).length) setSavedAt(Date.now()); }, 400);
    return () => clearTimeout(t);
  }, [answers, step, done]);
  useEffect(() => { window.scrollTo({ top: 0 }); }, [step]);

  const isReview = step === steps.length;
  const total = steps.length + 1;
  const allQs = steps.flatMap((s) => s.questions);
  const pct = Math.round((allQs.filter((q) => isAnswered(q, answers[q.id])).length / Math.max(1, allQs.length)) * 100);

  const set = (id: string, v: AnswerValue) => { setAnswers((a) => ({ ...a, [id]: v })); if (errors[id]) setErrors((e) => { const n = { ...e }; delete n[id]; return n; }); };
  const next = () => {
    const errs = validate(steps[step].questions, answers);
    setErrors(errs);
    if (Object.keys(errs).length) { document.getElementById(`q-${Object.keys(errs)[0]}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' }); return; }
    setStep(step + 1);
  };
  const submit = async () => {
    const errs = validate(allQs, answers);
    if (Object.keys(errs).length) { const idx = steps.findIndex((s) => s.questions.some((q) => errs[q.id])); setErrors(errs); setStep(idx); return; }
    setSubmitError('');
    if (live) {
      const needAccount = !session;
      const email = account.email || String(answers.core_email ?? '');
      if (needAccount) {
        if (!/^\S+@\S+\.\S+$/.test(email)) { setSubmitError('Informe um e-mail válido para criar seu acesso'); return; }
        if (account.password.length < 8) { setSubmitError('A senha precisa ter pelo menos 8 caracteres'); return; }
        if (account.password !== account.password2) { setSubmitError('As senhas não são iguais'); return; }
      }
      setBusy(true);
      try {
        const final = { ...answers, core_email: answers.core_email || email };
        const res = await remoteAuth.submitApplication(final, photo, needAccount ? { email, password: account.password } : undefined);
        storage.set(DRAFT_KEY, null); storage.set('cdm-signup-photo', null);
        if (res.needsConfirmation) setNeedsConfirm(true); else setDone('ok');
      } catch (e) { setSubmitError((e as Error).message); }
      setBusy(false);
      return;
    }
    const res = professionalService.submitApplication(answers, photo);
    if (res.error) { setSubmitError(res.error); return; }
    storage.set(DRAFT_KEY, null); storage.set('cdm-signup-photo', null);
    setDone(res.id!);
  };

  if (live && !status.ready) return <Loading />;
  if (live && session && session.role !== 'professional') return <Navigate to={session.role === 'agency' ? '/admin' : '/familia'} replace />;
  if (live && session?.userId && !done) return <Navigate to="/profissional" replace />;

  if (needsConfirm) {
    return (
      <Shell>
        <div className="card gradient-top fade-in mx-auto max-w-lg p-8 text-center">
          <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-full bg-blue/12 text-blue"><MailCheck size={30} /></div>
          <h1 className="font-display text-2xl font-semibold">Falta só confirmar seu e-mail</h1>
          <p className="mt-3 text-sm leading-6 text-muted">Enviamos um link para <b className="text-ink">{account.email || String(answers.core_email ?? '')}</b>. Abra o link e entre com a senha que você criou: seu cadastro é enviado para a agência nesse momento.</p>
          <p className="mt-3 text-xs text-faint">Não chegou? Veja a caixa de spam. Use o mesmo aparelho para entrar, assim suas respostas não se perdem.</p>
          <Link to="/login" className="btn-primary mt-6 w-full">Já confirmei, quero entrar</Link>
        </div>
      </Shell>
    );
  }

  if (!db.settings.applicationsOpen && !done) {
    return (
      <Shell>
        <div className="card mx-auto max-w-lg p-8 text-center">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-amber/12 text-amber"><Lock size={24} /></div>
          <h1 className="font-display text-xl font-semibold">Inscrições fechadas</h1>
          <p className="mt-2 text-sm leading-6 text-muted">{db.settings.closedMessage}</p>
          <Link to="/" className="btn-ghost mt-6">Voltar ao início</Link>
        </div>
      </Shell>
    );
  }

  if (done) {
    const name = String(answers.core_fullName ?? '').split(' ')[0];
    return (
      <Shell>
        <div className="card gradient-top fade-in mx-auto max-w-lg p-8 text-center">
          <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-full bg-green/12 text-green"><CheckCircle2 size={32} /></div>
          <h1 className="font-display text-2xl font-semibold">Cadastro enviado{name ? `, ${name}` : ''}!</h1>
          <p className="mt-3 text-sm leading-6 text-muted">A equipe da {db.settings.agencyName} vai analisar suas informações e entrar em contato pelo WhatsApp. Enquanto isso, você já pode acessar sua área para acompanhar o status e ver as vagas.</p>
          <div className="mt-6 space-y-2 text-left text-sm">
            {['Análise do cadastro', 'Conversa com a agência', 'Checagem de referências', 'Seu perfil entra no banco e pode ser indicado a famílias'].map((t, i) => (
              <div key={t} className="flex items-center gap-3 rounded-xl border bd px-3.5 py-2.5"><span className={`flex h-6 w-6 items-center justify-center rounded-full font-mono text-[11px] ${i === 0 ? 'bg-blue text-fg' : 'bg-ink/8 text-muted'}`}>{i + 1}</span>{t}</div>
            ))}
          </div>
          <button onClick={() => { if (!live) auth.enterAsProfessional(done); navigate('/profissional'); }} className="btn-primary mt-6 w-full">Acessar minha área <ArrowRight size={16} /></button>
        </div>
      </Shell>
    );
  }

  const cur = steps[step];
  return (
    <Shell onClose={() => navigate('/')}>
      <div className="mx-auto max-w-2xl">
        <div className="mb-6">
          <div className="mb-2 flex items-center justify-between text-xs text-muted">
            <span>Etapa {step + 1} de {total}</span>
            <span className="flex items-center gap-1.5">{savedAt && <><Cloud size={12} className="text-green" /> Rascunho salvo ·</>} {pct}% preenchido</span>
          </div>
          <Progress value={((step + (isReview ? 1 : 0)) / total) * 100} />
          <div className="scroll-thin mt-3 hidden gap-1 overflow-x-auto md:flex">
            {steps.map((s, i) => (
              <button key={s.section.id} onClick={() => i < step && setStep(i)} disabled={i > step}
                className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] transition ${i === step ? 'bg-blue/15 font-medium text-blue' : i < step ? 'text-muted hover:text-ink' : 'text-faint'}`}>{i < step && <Check size={10} className="mr-1 inline" />}{s.section.title}</button>
            ))}
            <span className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] ${isReview ? 'bg-blue/15 font-medium text-blue' : 'text-faint'}`}>Revisão</span>
          </div>
        </div>

        <div key={step} className="card fade-in p-5 md:p-8">
          {isReview ? (
            <>
              <h1 className="font-display text-xl font-semibold md:text-2xl">Revise e envie</h1>
              <p className="mt-1.5 text-sm text-muted">Confira suas respostas. Você pode voltar e corrigir qualquer etapa.</p>
              <div className="mt-6 space-y-4">
                {steps.map((s, i) => (
                  <div key={s.section.id} className="rounded-xl border bd p-4">
                    <div className="mb-3 flex items-center justify-between"><span className="text-sm font-semibold">{s.section.title}</span><button onClick={() => setStep(i)} className="flex items-center gap-1 text-xs text-blue"><Pencil size={12} /> Editar</button></div>
                    <div className="space-y-1.5">
                      {s.questions.map((q) => (
                        <div key={q.id} className="grid gap-0.5 text-sm sm:grid-cols-[200px_1fr] sm:gap-3">
                          <span className="text-xs text-muted">{q.label}</span>
                          <span className={isAnswered(q, answers[q.id]) ? '' : 'text-faint'}>{q.type === 'experiences' ? ((answers[q.id] as Experience[] | undefined) ?? []).map((e) => e.role).join(', ') || '—' : formatAnswer(q, answers[q.id])}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
              <label className="mt-6 flex cursor-pointer items-start gap-3 rounded-xl border bd p-4 text-sm">
                <input type="checkbox" className="mt-0.5 h-5 w-5 shrink-0 accent-[rgb(var(--blue))]" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
                <span className="leading-6 text-muted">Autorizo a {db.settings.agencyName} a guardar meus dados para me indicar a vagas. Meu telefone, e-mail, documentos e o contato das minhas referências <b className="text-ink">nunca</b> são mostrados às famílias. Posso pedir a correção ou exclusão dos meus dados a qualquer momento.</span>
              </label>
              {live && !session && (
                <div className="mt-6 rounded-xl border bd p-4">
                  <div className="text-sm font-semibold">Crie seu acesso</div>
                  <p className="mt-0.5 text-xs text-muted">Com ele você acompanha seu cadastro, atualiza seus dados e vê as vagas.</p>
                  <div className="mt-4 grid gap-3 sm:grid-cols-2">
                    <label className="sm:col-span-2"><span className="label">E-mail</span><input type="email" className="input" autoComplete="email" value={account.email || String(answers.core_email ?? '')} onChange={(e) => setAccount({ ...account, email: e.target.value })} /></label>
                    <label><span className="label">Senha (mín. 8)</span><input type="password" className="input" autoComplete="new-password" value={account.password} onChange={(e) => setAccount({ ...account, password: e.target.value })} /></label>
                    <label><span className="label">Repita a senha</span><input type="password" className="input" autoComplete="new-password" value={account.password2} onChange={(e) => setAccount({ ...account, password2: e.target.value })} /></label>
                  </div>
                  <p className="mt-3 text-xs text-faint">Já tem acesso? <Link to="/login" className="text-blue hover:underline">Entre primeiro</Link> e volte aqui.</p>
                </div>
              )}
              {submitError && <p className="mt-3 text-sm text-red">{submitError}</p>}
            </>
          ) : (
            <>
              <h1 className="font-display text-xl font-semibold md:text-2xl">{cur.section.title}</h1>
              {cur.section.description && <p className="mt-1.5 text-sm text-muted">{cur.section.description}</p>}
              <div className="mt-6 space-y-7">
                {step === 0 && <PhotoUpload name={String(answers.core_fullName ?? '')} src={photo} onChange={setPhoto} hint="Opcional, mas ajuda muito: foto de rosto, com boa luz." />}
                {cur.questions.map((q) => <div key={q.id} id={`q-${q.id}`}><QuestionInput question={q} value={answers[q.id]} error={errors[q.id]} onChange={(v) => set(q.id, v)} /></div>)}
              </div>
            </>
          )}
        </div>

        <div className="safe-bottom sticky bottom-0 z-10 -mx-5 mt-6 flex gap-3 border-t bd bg-canvas/90 px-5 py-3 backdrop-blur-xl md:static md:mx-0 md:border-0 md:bg-transparent md:p-0 md:backdrop-blur-none">
          {step > 0 && <button onClick={() => setStep(step - 1)} className="btn-ghost"><ArrowLeft size={16} /> <span className="hidden sm:inline">Voltar</span></button>}
          {isReview
            ? <button onClick={submit} disabled={!consent || busy} className="btn-pink flex-1 md:ml-auto md:flex-none md:px-8"><Check size={16} /> {busy ? 'Enviando…' : 'Enviar cadastro'}</button>
            : <button onClick={next} className="btn-primary flex-1 md:ml-auto md:flex-none md:px-8">Continuar <ArrowRight size={16} /></button>}
        </div>
      </div>
    </Shell>
  );
}

function Shell({ children, onClose }: { children: React.ReactNode; onClose?: () => void }) {
  return (
    <div className="app-bg min-h-screen">
      <header className="mx-auto flex max-w-3xl items-center justify-between px-5 py-4">
        <Link to="/"><Brand /></Link>
        <div className="flex items-center gap-1"><ThemeButton />{onClose && <button onClick={onClose} className="icon-btn" aria-label="Sair"><X size={18} /></button>}</div>
      </header>
      <main className="px-5 pb-10 pt-2 md:pt-6">{children}</main>
    </div>
  );
}
