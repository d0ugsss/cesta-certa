import { db, ensureSchema, getSetting, setSetting } from './db.js';

export type StoreId = 'bh' | 'rena' | 'parreira' | 'abc';
export const STORE_IDS: StoreId[] = ['bh', 'rena', 'parreira', 'abc'];

export interface FoundPrice {
  productId: string;
  name: string;
  brand?: string;
  size?: number;
  unit?: string;
  ean?: string;
  section?: string;
  price: number;
  kind: 'normal' | 'oferta' | 'clube';
  validUntil?: string;
}

export interface SearchResult {
  /** Item da lista que foi procurado. */
  query: string;
  /** Produtos aceitos pelo item (os ids que a lista já conhece). */
  productIds: string[];
  found: FoundPrice | null;
}

/**
 * Um conector sabe buscar preços num mercado. Cada mercado tem o seu.
 * Regra: devolve só o que o mercado mostrou. Se não achou, found = null.
 */
export interface Connector {
  storeId: StoreId;
  sourceLabel: string;
  source: 'app' | 'site' | 'encarte';
  search(items: { query: string; productIds: string[] }[]): Promise<SearchResult[]>;
}

/** Conectores prontos. Por enquanto nenhum: entram um por um, depois de mapear cada mercado. */
export const CONNECTORS: Partial<Record<StoreId, Connector>> = {};

export interface RunSummary {
  ranAt: string;
  skipped?: string;
  stores: { storeId: StoreId; status: 'ok' | 'erro'; message: string; readings: number }[];
}

const LAST_RUN_KEY = 'robot_last_run';

/** Roda a busca em todos os mercados. Evita rodar de novo em menos de 5 minutos. */
export async function runRobot(now = new Date()): Promise<RunSummary> {
  await ensureSchema();
  const last = await getSetting(LAST_RUN_KEY);
  if (last && now.getTime() - new Date(last).getTime() < 5 * 60_000) {
    return { ranAt: last, skipped: 'A última busca foi há menos de 5 minutos.', stores: [] };
  }
  await setSetting(LAST_RUN_KEY, now.toISOString());

  const sql = db();
  const lists = await sql`select items from cesta.lists`;
  const wanted = new Map<string, { query: string; productIds: string[] }>();
  for (const l of lists) {
    for (const it of (l.items as { name: string; productIds: string[] }[]) ?? []) {
      const key = [...(it.productIds ?? [])].sort().join('|') || it.name.toLowerCase();
      if (!wanted.has(key)) wanted.set(key, { query: it.name, productIds: it.productIds ?? [] });
    }
  }
  const items = [...wanted.values()];

  const stores: RunSummary['stores'] = [];
  for (const storeId of STORE_IDS) {
    const connector = CONNECTORS[storeId];
    if (!connector) {
      await saveSync(storeId, 'erro', 'Conector ainda não foi feito.', null);
      stores.push({ storeId, status: 'erro', message: 'Conector ainda não foi feito.', readings: 0 });
      continue;
    }
    try {
      const results = await connector.search(items);
      const readAt = new Date().toISOString();
      for (const r of results) {
        if (r.found) {
          const f = r.found;
          await sql`
            insert into cesta.products (id, name, brand, size, unit, ean, section)
            values (${f.productId}, ${f.name}, ${f.brand ?? null}, ${f.size ?? null}, ${f.unit ?? null}, ${f.ean ?? null}, ${f.section ?? null})
            on conflict (id) do update set name = excluded.name, ean = coalesce(excluded.ean, cesta.products.ean)
          `;
          await sql`
            insert into cesta.price_readings (product_id, store_id, found, price, kind, source, source_label, read_at, valid_until)
            values (${f.productId}, ${storeId}, true, ${f.price}, ${f.kind}, ${connector.source}, ${connector.sourceLabel}, ${readAt}, ${f.validUntil ?? null})
          `;
        } else {
          for (const productId of r.productIds) {
            await sql`
              insert into cesta.price_readings (product_id, store_id, found, source, source_label, read_at)
              values (${productId}, ${storeId}, false, ${connector.source}, ${connector.sourceLabel}, ${readAt})
            `;
          }
        }
      }
      await saveSync(storeId, 'ok', `${results.length} itens buscados.`, readAt);
      stores.push({ storeId, status: 'ok', message: `${results.length} itens buscados.`, readings: results.length });
    } catch (err) {
      const message = `Falha na busca: ${String(err).slice(0, 180)}`;
      await saveSync(storeId, 'erro', message, null);
      stores.push({ storeId, status: 'erro', message, readings: 0 });
    }
  }
  return { ranAt: now.toISOString(), stores };
}

async function saveSync(storeId: StoreId, status: 'ok' | 'erro', message: string, lastRunAt: string | null) {
  await db()`
    insert into cesta.store_syncs (store_id, status, message, last_run_at)
    values (${storeId}, ${status}, ${message}, ${lastRunAt})
    on conflict (store_id) do update set
      status = excluded.status,
      message = excluded.message,
      last_run_at = coalesce(excluded.last_run_at, cesta.store_syncs.last_run_at)
  `;
}
