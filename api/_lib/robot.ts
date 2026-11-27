import { db, ensureSchema, getSetting, setSetting } from './db.js';
import { bh } from './connectors/bh.js';

export type StoreId = 'bh' | 'rena' | 'parreira' | 'abc';
export const STORE_IDS: StoreId[] = ['bh', 'rena', 'parreira', 'abc'];

/** Um preço exatamente como o mercado publicou. */
export interface Collected {
  name: string;
  price: number;
  kind: 'normal' | 'oferta' | 'clube';
  /** Último dia em que vale, AAAA-MM-DD. */
  validUntil?: string;
  ean?: string;
  imageUrl?: string;
}

/**
 * Um conector lê o que um mercado publica. Regra: devolve só o que o mercado mostrou,
 * sem completar nem estimar nada.
 */
export interface Connector {
  storeId: StoreId;
  source: 'app' | 'site' | 'encarte';
  sourceLabel: string;
  collect(): Promise<{ items: Collected[]; sourceUrl: string; note?: string }>;
}

/** Conectores prontos. Os mercados sem conector aparecem como "sem atualização hoje". */
export const CONNECTORS: Partial<Record<StoreId, Connector>> = { bh };

export interface RunSummary {
  ranAt: string;
  skipped?: string;
  stores: { storeId: StoreId; status: 'ok' | 'erro'; message: string; readings: number }[];
}

const LAST_RUN_KEY = 'robot_last_run';

export function productId(storeId: StoreId, name: string): string {
  const slug = name
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 80);
  return `${storeId}-${slug}`;
}

/** Roda todos os conectores. Se duas pessoas abrirem o app juntas, a segunda aproveita a busca da primeira. */
export async function runRobot(now = new Date()): Promise<RunSummary> {
  await ensureSchema();
  const last = await getSetting(LAST_RUN_KEY);
  if (last && now.getTime() - new Date(last).getTime() < 2 * 60_000) {
    return { ranAt: last, skipped: 'Os preços foram conferidos há menos de 2 minutos.', stores: [] };
  }
  await setSetting(LAST_RUN_KEY, now.toISOString());

  const stores: RunSummary['stores'] = [];
  for (const storeId of STORE_IDS) {
    const connector = CONNECTORS[storeId];
    if (!connector) {
      const message = 'Ainda sem fonte automática para este mercado.';
      await saveSync(storeId, 'erro', message, null);
      stores.push({ storeId, status: 'erro', message, readings: 0 });
      continue;
    }
    try {
      const { items, sourceUrl, note } = await connector.collect();
      const readAt = new Date().toISOString();
      await saveCollected(connector, items, sourceUrl, readAt);
      const message = note ?? `${items.length} preços lidos em ${connector.sourceLabel}.`;
      await saveSync(storeId, 'ok', message, readAt);
      stores.push({ storeId, status: 'ok', message, readings: items.length });
    } catch (err) {
      const message = `Falha ao ler ${connector.sourceLabel}: ${String(err).slice(0, 160)}`;
      await saveSync(storeId, 'erro', message, null);
      stores.push({ storeId, status: 'erro', message, readings: 0 });
    }
  }
  return { ranAt: now.toISOString(), stores };
}

async function saveCollected(c: Connector, items: Collected[], sourceUrl: string, readAt: string) {
  if (items.length === 0) return;
  const sql = db();
  const products = items.map((i) => ({
    id: productId(c.storeId, i.name),
    name: i.name,
    ean: i.ean ?? null,
    image_url: i.imageUrl ?? null,
  }));
  const unique = [...new Map(products.map((p) => [p.id, p])).values()];
  await sql`
    insert into cesta.products ${sql(unique, 'id', 'name', 'ean', 'image_url')}
    on conflict (id) do update set name = excluded.name,
      ean = coalesce(excluded.ean, cesta.products.ean),
      image_url = coalesce(excluded.image_url, cesta.products.image_url)
  `;
  const readings = items.map((i) => ({
    product_id: productId(c.storeId, i.name),
    store_id: c.storeId,
    found: true,
    price: i.price,
    kind: i.kind,
    source: c.source,
    source_label: c.sourceLabel,
    read_at: readAt,
    valid_until: i.validUntil ?? null,
    source_url: sourceUrl,
  }));
  await sql`
    insert into cesta.price_readings ${sql(readings, 'product_id', 'store_id', 'found', 'price', 'kind', 'source', 'source_label', 'read_at', 'valid_until', 'source_url')}
  `;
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
