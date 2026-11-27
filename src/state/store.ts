import { useSyncExternalStore } from 'react';
import type { ListItem, Product, ShoppingList } from '../core/types';

export interface AppState {
  lists: ShoppingList[];
  activeListId: string;
  /** Quanto uma parada extra precisa economizar para valer a pena, em reais. */
  stopThreshold: number;
}

const KEY = 'cesta-certa:v2';

function initial(): AppState {
  return {
    lists: [
      { id: 'mes', name: 'Compras do mês', kind: 'modelo', items: [] },
      { id: 'rapida', name: 'Lista rápida', kind: 'rapida', items: [] },
    ],
    activeListId: 'mes',
    stopThreshold: 15,
  };
}

function load(): AppState {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return { ...initial(), ...JSON.parse(raw) };
  } catch {
    /* sem armazenamento: segue com o estado inicial */
  }
  return initial();
}

let state: AppState = load();
const listeners = new Set<() => void>();

function set(next: AppState) {
  state = next;
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    /* ignora: o app continua funcionando na memória */
  }
  listeners.forEach((l) => l());
}

export const getAppState = () => state;

export function subscribeApp(fn: () => void): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function useAppState(): AppState {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => state,
  );
}

function updateList(listId: string, fn: (items: ListItem[]) => ListItem[]) {
  set({ ...state, lists: state.lists.map((l) => (l.id === listId ? { ...l, items: fn(l.items) } : l)) });
}

export function normalize(s: string): string {
  return s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9 ]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Procura produtos conhecidos pelo nome. Sem produto, o item fica "não ligado" e não entra em estimativa. */
export function findProducts(query: string, products: Product[]): Product[] {
  const q = normalize(query);
  if (!q) return [];
  const words = q.split(' ').filter((w) => w.length > 1 && !/^\d+$/.test(w));
  return products.filter((p) => {
    const name = normalize(`${p.name} ${p.brand ?? ''}`);
    return words.length > 0 && words.every((w) => name.includes(w));
  });
}

/** "2 arroz, leite x3 e pão" → [{nome, qtd}] */
export function parseQuickInput(text: string): { name: string; qty: number }[] {
  return text
    .split(/,|;|\n| e (?=[a-zà-ú])/i)
    .map((part) => part.trim())
    .filter(Boolean)
    .map((part) => {
      let qty = 1;
      let name = part;
      const lead = name.match(/^(\d+)\s*x?\s+(.+)$/i);
      const trail = name.match(/^(.+?)\s+x\s*(\d+)$/i);
      if (lead) {
        qty = Number(lead[1]);
        name = lead[2];
      } else if (trail) {
        name = trail[1];
        qty = Number(trail[2]);
      }
      return { name: name.charAt(0).toUpperCase() + name.slice(1), qty: Math.max(1, qty) };
    });
}

let seq = Date.now();
const newId = () => `i${(seq++).toString(36)}`;

export const actions = {
  setActiveList(id: string) {
    set({ ...state, activeListId: id });
  },
  addFromText(listId: string, text: string, products: Product[] = []) {
    const parsed = parseQuickInput(text);
    updateList(listId, (items) => [
      ...items,
      ...parsed.map(({ name, qty }) => ({
        id: newId(),
        name,
        qty,
        productIds: findProducts(name, products).map((p) => p.id),
        brandRule: 'qualquer' as const,
      })),
    ]);
  },
  addProduct(listId: string, product: Product) {
    updateList(listId, (items) => {
      const existing = items.find((i) => i.productIds.length === 1 && i.productIds[0] === product.id);
      if (existing) return items.map((i) => (i === existing ? { ...i, qty: i.qty + 1 } : i));
      return [...items, { id: newId(), name: product.name, qty: 1, productIds: [product.id], brandRule: 'qualquer' }];
    });
  },
  setQty(listId: string, itemId: string, qty: number) {
    updateList(listId, (items) => items.map((i) => (i.id === itemId ? { ...i, qty: Math.max(1, qty) } : i)));
  },
  remove(listId: string, itemId: string) {
    updateList(listId, (items) => items.filter((i) => i.id !== itemId));
  },
  toggle(listId: string, itemId: string) {
    updateList(listId, (items) => items.map((i) => (i.id === itemId ? { ...i, checked: !i.checked } : i)));
  },
  uncheckAll(listId: string) {
    updateList(listId, (items) => items.map((i) => ({ ...i, checked: false })));
  },
  setThreshold(value: number) {
    set({ ...state, stopThreshold: Math.max(0, Math.round(value)) });
  },
  /** Troca as listas pelas que vieram do servidor (compartilhadas com a família). */
  replaceLists(lists: ShoppingList[]) {
    const activeListId = lists.some((l) => l.id === state.activeListId) ? state.activeListId : (lists[0]?.id ?? state.activeListId);
    set({ ...state, lists, activeListId });
  },
  resetExample() {
    set(initial());
  },
};
