// Estado do app. Dois modos:
// - demonstração (prévia ou sem variáveis do Supabase): dados de exemplo salvos no navegador;
// - real (Supabase): os dados vêm do banco ao entrar e cada alteração é enviada por src/services/remote.ts.
import { useSyncExternalStore } from 'react';
import { createSeed, DB_VERSION } from '@/data/seed';
import { buildSnapshot } from '@/lib/profile';
import type { DB, Session } from '@/types';
import { live } from './env';

const DB_KEY = 'cdm-db';
const SESSION_KEY = 'cdm-session';

const safeGet = (key: string) => { try { return localStorage.getItem(key); } catch { return null; } };
const safeSet = (key: string, value: string | null) => {
  try { if (value === null) localStorage.removeItem(key); else localStorage.setItem(key, value); } catch { /* sem storage: segue em memória */ }
};

function hydrate(db: DB): DB {
  const sentStages = ['Enviada à família', 'Entrevista', 'Diária-teste', 'Aprovada', 'Contratada'];
  db.candidates.forEach((c) => {
    if (!c.snapshot && sentStages.includes(c.stage)) {
      const p = db.professionals.find((x) => x.id === c.professionalId);
      if (p) c.snapshot = { ...buildSnapshot(db, p), sentAt: c.updatedAt };
    }
  });
  return db;
}

export function emptyDB(): DB {
  const seed = createSeed();
  return {
    version: DB_VERSION,
    settings: { ...seed.settings, team: [], tags: [], documentTypes: [] },
    sections: [], questions: [], professionals: [], families: [], jobs: [], candidates: [], placements: [], messages: [], audit: [],
  };
}

function load(): DB {
  if (live) return emptyDB();
  const raw = safeGet(DB_KEY);
  if (raw) {
    try {
      const parsed = JSON.parse(raw) as DB;
      if (parsed.version === DB_VERSION) return parsed;
    } catch { /* dados corrompidos: recomeça */ }
  }
  return hydrate(createSeed());
}

let db: DB = load();
let session: Session | null = live ? null : (() => { try { return JSON.parse(safeGet(SESSION_KEY) ?? 'null'); } catch { return null; } })();
let status: { ready: boolean; loading: boolean } = { ready: !live, loading: false };
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());
const subscribe = (l: () => void) => { listeners.add(l); return () => listeners.delete(l); };

/** Quem recebe cada alteração (no modo real, o sincronizador com o Supabase) */
type ChangeListener = (prev: DB, next: DB) => void;
let changeListener: ChangeListener | null = null;
export const onChange = (fn: ChangeListener) => { changeListener = fn; };

export function getDB() { return db; }

/** Aplica uma alteração imutável; no modo real ela também é enviada ao banco */
export function update(mutator: (draft: DB) => void) {
  const prev = db;
  const draft = structuredClone(db);
  mutator(draft);
  db = draft;
  if (!live) safeSet(DB_KEY, JSON.stringify(db));
  emit();
  changeListener?.(prev, db);
}

/** Troca tudo de uma vez (carga vinda do banco), sem gerar envio */
export function replaceDB(next: DB) { db = next; emit(); }

export function resetDB() {
  db = hydrate(createSeed());
  safeSet(DB_KEY, JSON.stringify(db));
  emit();
}

export function useDB(): DB { return useSyncExternalStore(subscribe, () => db, () => db); }

export function getSession() { return session; }
export function setSession(s: Session | null) {
  session = s;
  if (!live) safeSet(SESSION_KEY, s ? JSON.stringify(s) : null);
  emit();
}
export function useSession(): Session | null { return useSyncExternalStore(subscribe, () => session, () => session); }

export function setStatus(patch: Partial<typeof status>) { status = { ...status, ...patch }; emit(); }
export function useStatus() { return useSyncExternalStore(subscribe, () => status, () => status); }

export const storage = { get: safeGet, set: safeSet };
