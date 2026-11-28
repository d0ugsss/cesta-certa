import type { ListItem, PriceReading, Product, Store, StoreId, StoreSync } from './types';
import { matchesProduct, normalize } from './match';

export const TIME_ZONE = 'America/Sao_Paulo';

/** Dia local (AAAA-MM-DD) no fuso de Mateus Leme. */
export function localDay(iso: string | Date, timeZone = TIME_ZONE): string {
  const d = typeof iso === 'string' ? new Date(iso) : iso;
  return new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(d);
}

/** Regra 1: só vale preço lido hoje e, se for oferta, dentro da validade. */
export function isFresh(r: PriceReading, today: string): boolean {
  if (localDay(r.readAt) !== today) return false;
  if (r.validUntil && r.validUntil < today) return false;
  return true;
}

/** Regra 7: mercado sem busca concluída hoje fica de fora. */
export function isStoreUpdatedToday(sync: StoreSync | undefined, today: string): boolean {
  return !!sync && sync.status === 'ok' && !!sync.lastRunAt && localDay(sync.lastRunAt) === today;
}

export type Missing = 'nao-encontrado' | 'sem-busca' | 'sem-atualizacao' | 'sem-produto';

export type Cell =
  | { ok: true; unit: number; total: number; reading: PriceReading }
  | { ok: false; missing: Missing };

export interface Ctx {
  stores: Store[];
  readings: PriceReading[];
  syncs: StoreSync[];
  today: string;
  /** Produtos lidos nos mercados. Usados para ligar itens da lista pelo nome e tamanho. */
  products?: Product[];
}

/** O item aceita este produto? Pelo id ligado na lista, ou pelo nome e tamanho (ver match.ts). */
export function itemAccepts(item: ListItem, productId: string, products: Product[] | undefined): boolean {
  if (item.productIds.includes(productId)) return true;
  const p = products?.find((x) => x.id === productId);
  if (p && item.brandRule === 'so-esta' && item.productIds.length) {
    return products!.some(other => item.productIds.includes(other.id) &&
      (p.ean && other.ean ? p.ean === other.ean : normalize(p.name) === normalize(other.name)));
  }
  return !!p && matchesProduct(item.name, p.brand ? `${p.name} ${p.brand}` : p.name, item.brandRule);
}

/** Melhor preço de um item da lista num mercado, seguindo as regras de precisão. */
export function cellFor(item: ListItem, storeId: StoreId, ctx: Ctx): Cell {
  if (!item.name.trim() && item.productIds.length === 0) return { ok: false, missing: 'sem-produto' };
  const sync = ctx.syncs.find((s) => s.storeId === storeId);
  if (!isStoreUpdatedToday(sync, ctx.today)) return { ok: false, missing: 'sem-atualizacao' };

  const fresh = ctx.readings.filter(
    (r) => r.storeId === storeId && r.readAt === sync?.lastRunAt && isFresh(r, ctx.today) && itemAccepts(item, r.productId, ctx.products),
  );
  const found = fresh.filter((r) => r.found && typeof r.price === 'number');
  if (found.length === 0) {
    // O mercado atualizou hoje e nada do que ele mostrou serve para este item.
    return { ok: false, missing: 'nao-encontrado' };
  }
  const best = found.reduce((a, b) => (b.price! < a.price! ? b : a));
  return { ok: true, unit: best.price!, total: round2(best.price! * item.qty), reading: best };
}

export function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

export interface Matrix {
  activeStores: Store[];
  inactiveStores: Store[];
  rows: { item: ListItem; cells: Record<StoreId, Cell> }[];
}

export function buildMatrix(items: ListItem[], ctx: Ctx): Matrix {
  const activeStores = ctx.stores.filter((s) =>
    isStoreUpdatedToday(ctx.syncs.find((x) => x.storeId === s.id), ctx.today),
  );
  const inactiveStores = ctx.stores.filter((s) => !activeStores.includes(s));
  const rows = items.map((item) => {
    const cells = {} as Record<StoreId, Cell>;
    for (const s of ctx.stores) cells[s.id] = cellFor(item, s.id, ctx);
    return { item, cells };
  });
  return { activeStores, inactiveStores, rows };
}

export interface SingleStoreResult {
  /** Itens com preço de hoje em todos os mercados ativos (regra 4). */
  commonItems: ListItem[];
  /** Itens que faltam em pelo menos um mercado ativo. Aparecem à parte. */
  apartItems: { item: ListItem; cells: Record<StoreId, Cell> }[];
  ranking: { store: Store; total: number; diff: number }[];
  inactiveStores: Store[];
}

/** Compara a lista em cada mercado, só com os itens que todos têm hoje. */
export function compareSingleStore(items: ListItem[], ctx: Ctx): SingleStoreResult {
  const m = buildMatrix(items, ctx);
  const common = m.rows.filter((r) => m.activeStores.length > 0 && m.activeStores.every((s) => r.cells[s.id].ok));
  const apart = m.rows.filter((r) => !common.includes(r));
  const totals = m.activeStores.map((store) => ({
    store,
    total: round2(common.reduce((sum, r) => sum + (r.cells[store.id] as Extract<Cell, { ok: true }>).total, 0)),
  }));
  totals.sort((a, b) => a.total - b.total);
  const best = totals[0]?.total ?? 0;
  return {
    commonItems: common.map((r) => r.item),
    apartItems: apart,
    ranking: totals.map((t) => ({ ...t, diff: round2(t.total - best) })),
    inactiveStores: m.inactiveStores,
  };
}

/**
 * Total da lista em cada mercado sozinho, só para os mercados que têm hoje todos os itens
 * que algum mercado tem. Serve para mostrar quanto a divisão economiza.
 */
export function singleStoreFullTotals(items: ListItem[], ctx: Ctx): { store: Store; total: number }[] {
  const m = buildMatrix(items, ctx);
  const coverable = m.rows.filter((r) => m.activeStores.some((s) => r.cells[s.id].ok));
  return m.activeStores
    .filter((s) => coverable.every((r) => r.cells[s.id].ok))
    .map((store) => ({
      store,
      total: round2(coverable.reduce((sum, r) => sum + (r.cells[store.id] as Extract<Cell, { ok: true }>).total, 0)),
    }))
    .sort((a, b) => a.total - b.total);
}

export interface Plan {
  stops: string[];
  stores: Store[];
  total: number;
  /** Total + limite × paradas extras. O menor vence. */
  score: number;
  assignment: { item: ListItem; store: Store; cell: Extract<Cell, { ok: true }> }[];
  perStore: { store: Store; items: number; total: number }[];
}

export interface SplitResult {
  best: Plan | null;
  plans: Plan[];
  /** Itens que nenhum mercado ativo tem hoje. */
  unavailable: ListItem[];
}

/**
 * Planeja a compra dividida. Cada parada extra precisa economizar pelo menos `stopThreshold`.
 * Lojas com o mesmo stopId (Rena e ABC) contam como uma parada só.
 */
export function planSplit(items: ListItem[], ctx: Ctx, stopThreshold: number): SplitResult {
  const m = buildMatrix(items, ctx);
  const coverable = m.rows.filter((r) => m.activeStores.some((s) => r.cells[s.id].ok));
  const unavailable = m.rows.filter((r) => !coverable.includes(r)).map((r) => r.item);

  const stopIds = [...new Set(m.activeStores.map((s) => s.stopId))];
  const plans: Plan[] = [];
  for (let mask = 1; mask < 1 << stopIds.length; mask++) {
    const stops = stopIds.filter((_, i) => mask & (1 << i));
    const stores = m.activeStores.filter((s) => stops.includes(s.stopId));
    const assignment: Plan['assignment'] = [];
    let complete = true;
    for (const r of coverable) {
      let pick: { store: Store; cell: Extract<Cell, { ok: true }> } | null = null;
      for (const s of stores) {
        const c = r.cells[s.id];
        if (c.ok && (!pick || c.total < pick.cell.total)) pick = { store: s, cell: c };
      }
      if (!pick) { complete = false; break; }
      assignment.push({ item: r.item, ...pick });
    }
    if (!complete) continue;
    const total = round2(assignment.reduce((sum, a) => sum + a.cell.total, 0));
    const used = stores.filter((s) => assignment.some((a) => a.store.id === s.id));
    const usedStops = new Set(used.map((s) => s.stopId));
    // Um plano que não usa todas as paradas é igual a um plano menor; fica só o menor.
    if (usedStops.size !== stops.length) continue;
    const perStore = used.map((store) => {
      const mine = assignment.filter((a) => a.store.id === store.id);
      return { store, items: mine.length, total: round2(mine.reduce((s, a) => s + a.cell.total, 0)) };
    });
    plans.push({
      stops,
      stores: used,
      total,
      score: round2(total + stopThreshold * (stops.length - 1)),
      assignment,
      perStore,
    });
  }
  plans.sort((a, b) => a.score - b.score || a.stops.length - b.stops.length || a.total - b.total);
  return { best: plans[0] ?? null, plans, unavailable };
}
