import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { makeLocalApi } from './localApi';
import { makeSupabaseApi } from './supabaseApi';
import type { Api, AuditEntry, Catalog, HistoryPoint, Profile, Risk } from './types';

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;
export const api: Api = url && key ? makeSupabaseApi(url, key) : makeLocalApi();

interface Store {
  api: Api; user: Profile | null; catalog: Catalog | null; risks: Risk[]; history: HistoryPoint[]; audit: AuditEntry[];
  loading: boolean; error: string | null;
  setUser(p: Profile | null): void; reload(): Promise<void>;
  run(fn: () => Promise<unknown>, ok?: string): Promise<boolean>;
  toast: { kind: 'ok' | 'err'; text: string } | null;
}
const Ctx = createContext<Store | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<Profile | null>(null);
  const [catalog, setCatalog] = useState<Catalog | null>(null);
  const [risks, setRisks] = useState<Risk[]>([]);
  const [history, setHistory] = useState<HistoryPoint[]>([]);
  const [audit, setAudit] = useState<AuditEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<Store['toast']>(null);

  const reload = useCallback(async () => {
    try {
      const [c, r, h, a] = await Promise.all([api.loadCatalog(), api.listRisks(), api.listHistory(), api.listAudit()]);
      setCatalog(c); setRisks(r); setHistory(h); setAudit(a); setError(null);
    } catch (e) { setError((e as Error).message); }
  }, []);

  useEffect(() => { api.currentUser().then(u => { setUser(u); if (!u) setLoading(false); }); }, []);
  useEffect(() => { if (user) { setLoading(true); reload().finally(() => setLoading(false)); } }, [user, reload]);

  const run = useCallback(async (fn: () => Promise<unknown>, ok?: string) => {
    try {
      await fn(); await reload();
      if (ok) setToast({ kind: 'ok', text: ok });
      return true;
    } catch (e) { setToast({ kind: 'err', text: (e as Error).message }); return false; }
    finally { setTimeout(() => setToast(null), 4200); }
  }, [reload]);

  const value = useMemo(() => ({ api, user, catalog, risks, history, audit, loading, error, setUser, reload, run, toast }),
    [user, catalog, risks, history, audit, loading, error, reload, run, toast]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useStore() { const s = useContext(Ctx); if (!s) throw new Error('StoreProvider ausente'); return s; }

// Utilidades de presentación
export const fmtDate = (d: string | null | undefined) => {
  if (!d) return '—';
  const x = new Date(d.length === 10 ? d + 'T00:00:00' : d);
  return x.toLocaleDateString('es-ES', { day: '2-digit', month: 'short', year: 'numeric' }).replace('.', '');
};
export const todayIso = () => new Date().toISOString().slice(0, 10);
export const daysTo = (d: string | null | undefined) => (d ? Math.round((new Date(d + 'T00:00:00').getTime() - new Date(todayIso() + 'T00:00:00').getTime()) / 86400000) : null);
export const ROLE_LABEL: Record<string, string> = { admin: 'Administración', gestor: 'Gestión de riesgos', responsable: 'Tratamiento', validador: 'Validación', direccion: 'Dirección (consulta)' };
