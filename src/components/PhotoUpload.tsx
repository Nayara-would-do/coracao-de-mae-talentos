import { useRef, useState } from 'react';
import { Camera, Trash2 } from 'lucide-react';
import { Avatar, useToast } from '@/components/ui';
import { resizeImage } from '@/lib/image';

/** Foto de perfil com trocar/remover. Clicar na foto amplia. */
export function PhotoUpload({ name, src, onChange, hint }: { name: string; src?: string; onChange: (v: string | undefined) => void; hint?: string }) {
  const toast = useToast();
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const pick = async (f?: File) => {
    if (!f) return;
    setBusy(true);
    try { onChange(await resizeImage(f)); } catch (e) { toast((e as Error).message, 'warning'); }
    setBusy(false);
    if (input.current) input.current.value = '';
  };
  return (
    <div className="flex items-center gap-4">
      <div className="relative">
        <Avatar name={name || '?'} src={src} size="xl" zoom />
        <button type="button" onClick={() => input.current?.click()} className="absolute -bottom-1 -right-1 flex h-9 w-9 items-center justify-center rounded-full border-2 border-surface bg-blue text-fg shadow-lg" aria-label="Trocar foto"><Camera size={16} /></button>
      </div>
      <div className="min-w-0">
        <div className="text-sm font-medium">Foto de perfil</div>
        <p className="mt-0.5 text-xs text-muted">{hint ?? 'Foto de rosto, com boa luz e fundo neutro.'}</p>
        <div className="mt-2 flex flex-wrap gap-2">
          <button type="button" disabled={busy} onClick={() => input.current?.click()} className="btn-ghost btn-sm"><Camera size={13} /> {src ? 'Trocar foto' : busy ? 'Carregando…' : 'Adicionar foto'}</button>
          {src && <button type="button" onClick={() => onChange(undefined)} className="btn-ghost btn-sm hover:text-red"><Trash2 size={13} /> Remover</button>}
        </div>
      </div>
      <input ref={input} type="file" accept="image/*" className="hidden" onChange={(e) => pick(e.target.files?.[0])} />
    </div>
  );
}
