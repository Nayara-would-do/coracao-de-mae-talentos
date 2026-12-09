import { useId } from 'react';

export function BrandMark({ size = 32 }: { size?: number }) {
  const gid = useId().replace(/:/g, '');
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden className="shrink-0">
      <defs><linearGradient id={gid} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="rgb(var(--pink))" /><stop offset="1" stopColor="rgb(var(--blue))" /></linearGradient></defs>
      <rect width="64" height="64" rx="16" className="fill-elevated" />
      <path d="M32 47s-13-8.2-13-17.4A7.6 7.6 0 0 1 32 25a7.6 7.6 0 0 1 13 4.6C45 38.8 32 47 32 47z" fill="none" stroke={`url(#${gid})`} strokeWidth="4" strokeLinejoin="round" />
    </svg>
  );
}

export function Brand({ compact = false }: { compact?: boolean }) {
  return (
    <div className="flex items-center gap-2.5">
      <BrandMark />
      {!compact && (
        <div className="leading-tight">
          <div className="font-display text-[15px] font-semibold tracking-tight">Coração de Mãe</div>
          <div className="text-[10px] font-medium uppercase tracking-[.22em] text-muted">Talentos</div>
        </div>
      )}
    </div>
  );
}
