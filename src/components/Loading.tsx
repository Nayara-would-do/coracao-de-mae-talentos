import { BrandMark } from '@/components/Brand';

export function Loading() {
  return <div className="app-bg flex min-h-screen items-center justify-center"><div className="flex flex-col items-center gap-4 text-sm text-muted"><BrandMark size={44} /><span className="h-1 w-24 overflow-hidden rounded-full bg-ink/10"><span className="block h-full w-1/2 animate-pulse rounded-full bg-gradient-to-r from-pink to-blue" /></span>Carregando…</div></div>;
}
