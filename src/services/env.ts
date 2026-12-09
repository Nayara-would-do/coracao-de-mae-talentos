/** Modo real (Supabase) quando as variáveis existem e não é a prévia publicada */
export const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL as string | undefined;
export const SUPABASE_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;
export const live = Boolean(SUPABASE_URL && SUPABASE_KEY) && import.meta.env.MODE !== 'preview';
