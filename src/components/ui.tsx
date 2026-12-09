import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { CheckCircle2, Info, Moon, Star, Sun, X, AlertTriangle } from 'lucide-react';
import { initials } from '@/lib/profile';
import { storage } from '@/services/store';

/* ---------- Tons (classes escritas por extenso para o Tailwind gerar) ---------- */
export type Tone = 'blue' | 'pink' | 'lilac' | 'green' | 'amber' | 'red' | 'neutral';
export const toneClasses: Record<Tone, string> = {
  blue: 'bg-blue/12 text-blue border-blue/25',
  pink: 'bg-pink/12 text-pink border-pink/25',
  lilac: 'bg-lilac/12 text-lilac border-lilac/25',
  green: 'bg-green/12 text-green border-green/25',
  amber: 'bg-amber/12 text-amber border-amber/25',
  red: 'bg-red/12 text-red border-red/25',
  neutral: 'bg-ink/5 text-muted border-line/10',
};
export const toneDot: Record<Tone, string> = {
  blue: 'bg-blue', pink: 'bg-pink', lilac: 'bg-lilac', green: 'bg-green', amber: 'bg-amber', red: 'bg-red', neutral: 'bg-faint',
};

export function Badge({ tone = 'neutral', children, dot, className = '' }: { tone?: Tone; children: ReactNode; dot?: boolean; className?: string }) {
  return (
    <span className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${toneClasses[tone]} ${className}`}>
      {dot && <span className={`h-1.5 w-1.5 rounded-full ${toneDot[tone]}`} />}
      {children}
    </span>
  );
}

const avatarTones = ['bg-[#3c6b81]', 'bg-[#815d79]', 'bg-[#5a6a87]', 'bg-[#4d7a6a]', 'bg-[#7a6a4d]', 'bg-[#6a4d7a]'];
const avatarSizes = { sm: 'h-8 w-8 text-[10px]', md: 'h-10 w-10 text-xs', lg: 'h-16 w-16 text-lg', xl: 'h-28 w-28 text-3xl' } as const;

/** Foto grande ao clicar */
export function PhotoViewer({ src, name, onClose }: { src: string; name: string; onClose: () => void }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);
  return (
    <div className="fade-in fixed inset-0 z-[70] flex flex-col items-center justify-center bg-black/85 p-4 backdrop-blur-sm" onClick={onClose} role="dialog" aria-label={`Foto de ${name}`}>
      <button onClick={onClose} className="absolute right-4 top-4 flex h-11 w-11 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20" aria-label="Fechar"><X size={20} /></button>
      <img src={src} alt={`Foto de ${name}`} className="max-h-[80vh] max-w-full rounded-2xl object-contain shadow-2xl" onClick={(e) => e.stopPropagation()} />
      <div className="mt-4 text-sm font-medium text-white">{name}</div>
    </div>
  );
}

export function Avatar({ name, size = 'md', src, zoom }: { name: string; size?: keyof typeof avatarSizes; src?: string; zoom?: boolean }) {
  const [open, setOpen] = useState(false);
  const idx = [...name].reduce((a, c) => a + c.charCodeAt(0), 0) % avatarTones.length;
  const s = avatarSizes[size];
  if (src) {
    const img = <img src={src} alt={`Foto de ${name}`} className={`shrink-0 rounded-full object-cover ring-2 ring-line/10 ${s}`} />;
    if (!zoom) return img;
    return (
      <>
        <button type="button" onClick={(e) => { e.preventDefault(); e.stopPropagation(); setOpen(true); }} className="shrink-0 rounded-full transition hover:opacity-90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue" title="Ver foto">{img}</button>
        {open && <PhotoViewer src={src} name={name} onClose={() => setOpen(false)} />}
      </>
    );
  }
  return <div className={`flex shrink-0 items-center justify-center rounded-full font-semibold text-white ${avatarTones[idx]} ${s}`}>{initials(name)}</div>;
}

export function PageHeader({ eyebrow, title, description, actions }: { eyebrow?: string; title: string; description?: ReactNode; actions?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-col gap-4 md:mb-8 md:flex-row md:items-end md:justify-between">
      <div className="min-w-0">
        {eyebrow && <div className="eyebrow mb-2">{eyebrow}</div>}
        <h1 className="font-display text-2xl font-semibold tracking-tight md:text-[28px]">{title}</h1>
        {description && <p className="mt-1.5 max-w-2xl text-sm text-muted">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export function Empty({ icon, title, text, action }: { icon?: ReactNode; title: string; text?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
      {icon && <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-blue/10 text-blue">{icon}</div>}
      <div className="font-display font-semibold">{title}</div>
      {text && <p className="mt-1.5 max-w-sm text-sm text-muted">{text}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function Stat({ label, value, hint, tone = 'blue', icon }: { label: string; value: ReactNode; hint?: ReactNode; tone?: Tone; icon?: ReactNode }) {
  return (
    <div className="card gradient-top p-4 md:p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="text-xs text-muted">{label}</div>
        {icon && <div className={`flex h-8 w-8 items-center justify-center rounded-lg border ${toneClasses[tone]}`}>{icon}</div>}
      </div>
      <div className="mt-2 font-mono text-2xl md:text-3xl">{value}</div>
      {hint && <div className="mt-1 text-[11px] text-faint">{hint}</div>}
    </div>
  );
}

export function Toggle({ checked, onChange, label, description, disabled }: { checked: boolean; onChange: (v: boolean) => void; label?: ReactNode; description?: ReactNode; disabled?: boolean }) {
  return (
    <label className={`flex items-start gap-3 ${disabled ? 'opacity-50' : 'cursor-pointer'}`}>
      <button type="button" role="switch" aria-checked={checked} disabled={disabled} onClick={() => onChange(!checked)}
        className={`relative mt-0.5 h-6 w-11 shrink-0 rounded-full transition ${checked ? 'bg-blue' : 'bg-ink/15'}`}>
        <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all ${checked ? 'left-[22px]' : 'left-0.5'}`} />
      </button>
      {(label || description) && (
        <span className="min-w-0">
          {label && <span className="block text-sm font-medium">{label}</span>}
          {description && <span className="mt-0.5 block text-xs text-muted">{description}</span>}
        </span>
      )}
    </label>
  );
}

export function Stars({ value, onChange, size = 16 }: { value: number; onChange?: (v: number) => void; size?: number }) {
  return (
    <div className="flex items-center gap-0.5">
      {[1, 2, 3, 4, 5].map((n) => (
        <button key={n} type="button" disabled={!onChange} onClick={() => onChange?.(n === value ? 0 : n)} className="p-0.5 disabled:cursor-default" aria-label={`${n} estrelas`}>
          <Star size={size} className={n <= value ? 'fill-amber text-amber' : 'text-faint'} />
        </button>
      ))}
    </div>
  );
}

export function Tabs<T extends string>({ tabs, value, onChange }: { tabs: { id: T; label: string; count?: number }[]; value: T; onChange: (v: T) => void }) {
  return (
    <div className="scroll-thin -mx-1 flex gap-1 overflow-x-auto px-1 pb-1">
      {tabs.map((t) => (
        <button key={t.id} onClick={() => onChange(t.id)}
          className={`flex min-h-[40px] shrink-0 items-center gap-2 rounded-xl px-3.5 text-sm transition ${value === t.id ? 'bg-blue/12 font-medium text-ink' : 'text-muted hover:bg-ink/5 hover:text-ink'}`}>
          {t.label}
          {t.count !== undefined && <span className={`rounded-full px-1.5 font-mono text-[10px] ${value === t.id ? 'bg-blue/20 text-blue' : 'bg-ink/8 text-faint'}`}>{t.count}</span>}
        </button>
      ))}
    </div>
  );
}

/* ---------- Painel lateral (desktop) / tela cheia (mobile) ---------- */
export function Sheet({ open, onClose, title, subtitle, children, footer, wide }: { open: boolean; onClose: () => void; title: string; subtitle?: string; children: ReactNode; footer?: ReactNode; wide?: boolean }) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = ''; };
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50">
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={onClose} />
      <div className={`slide-in absolute inset-y-0 right-0 flex w-full flex-col border-l bd bg-surface shadow-2xl ${wide ? 'md:max-w-2xl' : 'md:max-w-lg'}`}>
        <div className="flex items-start justify-between gap-4 border-b bd px-5 py-4 md:px-6">
          <div className="min-w-0"><div className="font-display text-lg font-semibold">{title}</div>{subtitle && <div className="mt-0.5 text-xs text-muted">{subtitle}</div>}</div>
          <button onClick={onClose} className="icon-btn -mr-2" aria-label="Fechar"><X size={18} /></button>
        </div>
        <div className="scroll-thin flex-1 overflow-y-auto px-5 py-5 md:px-6">{children}</div>
        {footer && <div className="safe-bottom flex gap-2 border-t bd px-5 py-4 md:px-6">{footer}</div>}
      </div>
    </div>
  );
}

export function Modal({ open, onClose, title, children, footer }: { open: boolean; onClose: () => void; title: string; children: ReactNode; footer?: ReactNode }) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center md:items-center md:p-6">
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={onClose} />
      <div className="slide-up md:fade-in relative w-full max-w-md rounded-t-3xl border bd bg-surface p-5 shadow-2xl md:rounded-2xl md:p-6">
        <div className="mb-4 flex items-start justify-between gap-3"><div className="font-display text-lg font-semibold">{title}</div><button onClick={onClose} className="icon-btn -mr-2 -mt-1"><X size={18} /></button></div>
        {children}
        {footer && <div className="safe-bottom mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">{footer}</div>}
      </div>
    </div>
  );
}

/* ---------- Toasts ---------- */
type ToastItem = { id: number; text: string; tone: 'success' | 'info' | 'warning' };
const ToastCtx = createContext<(text: string, tone?: ToastItem['tone']) => void>(() => {});
export const useToast = () => useContext(ToastCtx);
export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);
  const push = useCallback((text: string, tone: ToastItem['tone'] = 'success') => {
    const id = Date.now() + Math.random();
    setItems((x) => [...x, { id, text, tone }]);
    setTimeout(() => setItems((x) => x.filter((t) => t.id !== id)), 3200);
  }, []);
  return (
    <ToastCtx.Provider value={push}>
      {children}
      <div className="pointer-events-none fixed inset-x-0 bottom-20 z-[60] flex flex-col items-center gap-2 px-4 md:bottom-6 md:items-end md:px-6">
        {items.map((t) => (
          <div key={t.id} className="fade-in pointer-events-auto flex max-w-sm items-center gap-2.5 rounded-xl border bd bg-elevated px-4 py-3 text-sm shadow-2xl">
            {t.tone === 'success' ? <CheckCircle2 size={17} className="shrink-0 text-green" /> : t.tone === 'warning' ? <AlertTriangle size={17} className="shrink-0 text-amber" /> : <Info size={17} className="shrink-0 text-blue" />}
            {t.text}
          </div>
        ))}
      </div>
    </ToastCtx.Provider>
  );
}

/* ---------- Tema ---------- */
export function useTheme() {
  const [theme, setTheme] = useState<'dark' | 'light'>(() => (document.documentElement.classList.contains('light') ? 'light' : 'dark'));
  const toggle = () => {
    const next = theme === 'dark' ? 'light' : 'dark';
    document.documentElement.classList.toggle('light', next === 'light');
    storage.set('cdm-theme', next);
    setTheme(next);
  };
  return { theme, toggle };
}
export function ThemeButton() {
  const { theme, toggle } = useTheme();
  return <button onClick={toggle} className="icon-btn" title={theme === 'dark' ? 'Tema claro' : 'Tema escuro'} aria-label="Trocar tema">{theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}</button>;
}

export function Field({ label, children, hint, className = '' }: { label: string; children: ReactNode; hint?: string; className?: string }) {
  return <label className={`block ${className}`}><span className="label">{label}</span>{children}{hint && <span className="mt-1 block text-[11px] text-faint">{hint}</span>}</label>;
}

export function Progress({ value, tone = 'blue' }: { value: number; tone?: 'blue' | 'green' | 'amber' }) {
  const bar = tone === 'green' ? 'bg-green' : tone === 'amber' ? 'bg-amber' : 'bg-gradient-to-r from-pink to-blue';
  return <div className="h-1.5 w-full overflow-hidden rounded-full bg-ink/10"><div className={`h-full rounded-full transition-all ${bar}`} style={{ width: `${Math.max(0, Math.min(100, value))}%` }} /></div>;
}
