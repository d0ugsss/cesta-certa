import { useSyncExternalStore } from 'react';
import type { PriceReading, Product, ShoppingList, StoreSync } from '../core/types';
import { actions, getAppState, subscribeApp } from './store';

/**
 * Sincronização com o servidor (Vercel + Supabase).
 * - local: sem servidor (rodando no computador ou numa prévia). Usa só o aparelho.
 * - login: servidor existe, falta o código da família.
 * - online: listas compartilhadas com a família e preços vindos do robô.
 */
export type Mode = 'checking' | 'local' | 'login' | 'online';

export interface RemoteState {
  mode: Mode;
  hasFamily: boolean;
  products: Product[];
  readings: PriceReading[];
  syncs: (StoreSync & { message?: string })[];
  /** O robô já leu algum preço de verdade? Enquanto não, o app mostra preços de exemplo. */
  everHadReadings: boolean;
  /** O robô está conferindo os preços nos mercados agora. */
  refreshing: boolean;
  lastLoadedAt?: string;
  error?: string;
}

interface Dados {
  lists: ShoppingList[];
  products: Product[];
  readings: PriceReading[];
  syncs: RemoteState['syncs'];
  everHadReadings: boolean;
}

export interface RunSummary {
  ranAt: string;
  skipped?: string;
  stores: { storeId: string; status: 'ok' | 'erro'; message: string; readings: number }[];
}

const TOKEN_KEY = 'cesta-certa:token';

function getToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

function setToken(token: string | null) {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    else localStorage.removeItem(TOKEN_KEY);
  } catch {
    /* sem armazenamento: vai pedir o código de novo na próxima vez */
  }
}

export class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
  ) {
    super(message);
  }
}

async function api<T>(method: string, path: string, body?: unknown): Promise<T> {
  const token = getToken();
  const res = await fetch(path, {
    method,
    headers: {
      ...(body ? { 'content-type': 'application/json' } : {}),
      ...(token ? { authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const isJson = (res.headers.get('content-type') ?? '').includes('application/json');
  const data = isJson ? await res.json() : null;
  if (!res.ok) throw new ApiError(data?.error ?? `Erro ${res.status}`, res.status);
  if (!isJson) throw new ApiError('Resposta inesperada do servidor.', res.status);
  return data as T;
}

let rs: RemoteState = { mode: 'checking', hasFamily: false, products: [], readings: [], syncs: [], everHadReadings: false, refreshing: false };
const listeners = new Set<() => void>();
function setRS(patch: Partial<RemoteState>) {
  rs = { ...rs, ...patch };
  listeners.forEach((l) => l());
}

export function useRemote(): RemoteState {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => rs,
  );
}

let lastSynced = '';
let pushTimer: ReturnType<typeof setTimeout> | undefined;
let pending = false;

async function pushLists() {
  const lists = getAppState().lists;
  const snapshot = JSON.stringify(lists);
  try {
    await api('PUT', '/api/listas', { lists });
    lastSynced = snapshot;
    pending = JSON.stringify(getAppState().lists) !== snapshot;
    if (rs.error) setRS({ error: undefined });
  } catch (err) {
    if (err instanceof ApiError && err.status === 401) return expire();
    setRS({ error: 'Não consegui salvar no servidor. Tento de novo em instantes.' });
    pushTimer = setTimeout(pushLists, 5000);
  }
}

function expire() {
  setToken(null);
  setRS({ mode: 'login' });
}

async function load() {
  try {
    const d = await api<Dados>('GET', '/api/dados');
    if (d.lists.length === 0) {
      await pushLists();
    } else if (!pending) {
      actions.replaceLists(d.lists);
      lastSynced = JSON.stringify(getAppState().lists);
    }
    setRS({
      mode: 'online',
      products: d.products,
      readings: d.readings,
      syncs: d.syncs,
      everHadReadings: d.everHadReadings,
      lastLoadedAt: new Date().toISOString(),
      error: undefined,
    });
    void autoRefresh();
  } catch (err) {
    if (err instanceof ApiError && err.status === 401) return expire();
    setRS({ error: 'Sem conexão com o servidor. Mostrando a última versão salva no aparelho.' });
  }
}

export async function initRemote() {
  try {
    const st = await api<{ configured: boolean; hasFamily: boolean }>('GET', '/api/estado');
    if (!st.configured) return setRS({ mode: 'local' });
    setRS({ hasFamily: st.hasFamily });
    if (!getToken()) return setRS({ mode: 'login' });
    await load();
  } catch {
    // Sem servidor (rodando local ou em prévia): segue só com o aparelho.
    setRS({ mode: 'local' });
  }
}

export async function login(code: string): Promise<void> {
  const r = await api<{ token: string; created: boolean }>('POST', '/api/entrar', { codigo: code });
  setToken(r.token);
  setRS({ hasFamily: true });
  await load();
}

/** Preço mais velho que isso é conferido de novo, sozinho, quando o app está aberto. */
export const STALE_MS = 10 * 60_000;
let lastAutoTry = 0;

/** Hora da conferência mais recente que deu certo em algum mercado. */
export function newestSyncAt(syncs: RemoteState['syncs']): number {
  return Math.max(0, ...syncs.filter((s) => s.status === 'ok' && s.lastRunAt).map((s) => Date.parse(s.lastRunAt!)));
}

/** Confere os preços nos mercados se a última conferência tiver mais de 10 minutos. */
async function autoRefresh() {
  if (rs.mode !== 'online' || rs.refreshing || document.visibilityState !== 'visible') return;
  const now = Date.now();
  if (now - newestSyncAt(rs.syncs) < STALE_MS || now - lastAutoTry < STALE_MS) return;
  lastAutoTry = now;
  try {
    await refreshPrices();
  } catch {
    /* sem conexão: tenta de novo na próxima vez que o app carregar os dados */
  }
}

export async function refreshPrices(): Promise<RunSummary> {
  setRS({ refreshing: true });
  try {
    const summary = await api<RunSummary>('POST', '/api/atualizar');
    await load();
    return summary;
  } finally {
    setRS({ refreshing: false });
  }
}

subscribeApp(() => {
  if (rs.mode !== 'online') return;
  if (JSON.stringify(getAppState().lists) === lastSynced) return;
  pending = true;
  clearTimeout(pushTimer);
  pushTimer = setTimeout(pushLists, 800);
});

if (typeof window !== 'undefined') {
  setInterval(() => {
    if (rs.mode === 'online' && document.visibilityState === 'visible' && !pending) void load();
  }, 30_000);
  document.addEventListener('visibilitychange', () => {
    if (rs.mode === 'online' && document.visibilityState === 'visible' && !pending) void load();
  });
}
