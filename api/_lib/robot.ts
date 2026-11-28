import { db, dbUrl, ensureSchema } from './db.js';
import { parreira } from './connectors/parreira.js';
import { bh } from './connectors/bh.js';
import type { PriceReading, Product, StoreId, StoreSync } from '../../src/core/types.js';

export interface Collected {
  name: string;
  price: number;
  referencePrice?: number;
  sourceUrl?: string;
  kind: 'normal' | 'oferta' | 'clube';
  validUntil?: string;
  ean?: string;
  imageUrl?: string;
}

export interface Connector {
  storeId: StoreId;
  source: 'app' | 'site' | 'encarte';
  sourceLabel: string;
  collect(): Promise<{ items: Collected[]; sourceUrl: string; note?: string }>;
}

const CONNECTORS: Connector[] = [bh, parreira];

export function productId(storeId: StoreId, name: string): string {
  // Preserve os identificadores que já estão nas listas da família.
  const slug = name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
    .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 80);
  return `${storeId}-${slug}`;
}

async function collectStore(c: Connector) {
  const products: Product[] = [];
  const readings: PriceReading[] = [];
  let sync: StoreSync & { message: string };
  try {
    const { items, sourceUrl, note } = await c.collect();
    const readAt = new Date().toISOString();
    for (const item of items) {
      const id = productId(c.storeId, item.name);
      products.push({ id, name: item.name, ean: item.ean, imageUrl: item.imageUrl });
      readings.push({ productId: id, storeId: c.storeId, found: true, price: item.price,
        kind: item.kind, source: c.source, sourceLabel: c.sourceLabel, sourceUrl: item.sourceUrl ?? sourceUrl, referencePrice: item.referencePrice, readAt, validUntil: item.validUntil });
    }
    sync = { storeId: c.storeId, status: 'ok', lastRunAt: readAt, message: note ?? `${items.length} preços publicados.` };
  } catch {
    sync = { storeId: c.storeId, status: 'erro', message: 'A fonte não respondeu com dados válidos. Tente consultar novamente.' };
  }
  return { products, readings, sync };
}

async function collectPrices() {
  const batches = await Promise.all(CONNECTORS.map(collectStore));
  const catalog = {
    products: batches.flatMap(b => b.products),
    readings: batches.flatMap(b => b.readings),
    syncs: batches.map(b => b.sync),
  };
  return {
    ranAt: new Date().toISOString(),
    stores: batches.map(b => ({ storeId: b.sync.storeId, status: b.sync.status, message: b.sync.message, readings: b.readings.length })),
    catalog,
  };
}

type Snapshot = Awaited<ReturnType<typeof collectPrices>>;

async function run(): Promise<Snapshot> {
  if (!dbUrl()) return collectPrices();
  await ensureSchema();
  return db().begin(async sql => {
    // Cada consulta inteira é publicada atomicamente, mesmo em instâncias Vercel diferentes.
    await sql`select pg_advisory_xact_lock(hashtext('cesta.precos'))`;
    const snapshot = await collectPrices();
    const { products, readings, syncs } = snapshot.catalog;
    if (products.length) {
      const rows = [...new Map(products.map(p => [p.id, { id: p.id, name: p.name, ean: p.ean ?? null, image_url: p.imageUrl ?? null }])).values()];
      await sql`insert into cesta.products ${sql(rows, 'id', 'name', 'ean', 'image_url')}
        on conflict (id) do update set name = excluded.name, ean = excluded.ean, image_url = excluded.image_url`;
    }
    if (readings.length) {
      const rows = readings.map(r => ({ product_id: r.productId, store_id: r.storeId, found: r.found,
        price: r.price!, reference_price: r.referencePrice ?? null, kind: r.kind!, source: r.source, source_label: r.sourceLabel,
        read_at: r.readAt, valid_until: r.validUntil ?? null, source_url: r.sourceUrl! }));
      await sql`insert into cesta.price_readings ${sql(rows, 'product_id', 'store_id', 'found', 'price', 'reference_price', 'kind', 'source', 'source_label', 'read_at', 'valid_until', 'source_url')}`;
    }
    for (const s of syncs) {
      await sql`insert into cesta.store_syncs (store_id,status,message,last_run_at)
        values (${s.storeId}, ${s.status}, ${s.message}, ${s.lastRunAt ?? null})
        on conflict (store_id) do update set status=excluded.status, message=excluded.message, last_run_at=excluded.last_run_at`;
    }
    return snapshot;
  });
}

let running: Promise<Snapshot> | undefined;
export function runRobot() {
  return running ??= run().finally(() => { running = undefined; });
}
