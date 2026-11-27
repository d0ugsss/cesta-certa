import { db } from './_lib/db.js';
import { json, requireFamily } from './_lib/http.js';

/** Tudo o que o app precisa: listas, produtos, preços lidos nos últimos 2 dias e situação de cada mercado. */
export async function GET(request: Request) {
  const denied = await requireFamily(request);
  if (denied) return denied;
  const sql = db();
  const [lists, products, readings, syncs] = await Promise.all([
    sql`select id, name, kind, items, updated_at from cesta.lists order by id`,
    sql`select id, name, brand, size, unit, ean, section from cesta.products`,
    sql`
      select product_id, store_id, found, price, kind, source, source_label, read_at, valid_until
      from cesta.price_readings where read_at > now() - interval '2 days'
    `,
    sql`select store_id, status, last_run_at, message, account from cesta.store_syncs`,
  ]);
  const totalReadings = await sql`select count(*)::int as n from cesta.price_readings`;
  return json({
    lists: lists.map((l) => ({ id: l.id, name: l.name, kind: l.kind, items: l.items, updatedAt: l.updated_at })),
    products: products.map((p) => ({ ...p, size: p.size === null ? null : Number(p.size) })),
    readings: readings.map((r) => ({
      productId: r.product_id,
      storeId: r.store_id,
      found: r.found,
      price: r.price === null ? undefined : Number(r.price),
      kind: r.kind ?? undefined,
      source: r.source,
      sourceLabel: r.source_label,
      readAt: new Date(r.read_at).toISOString(),
      validUntil: r.valid_until ? new Date(r.valid_until).toISOString().slice(0, 10) : undefined,
    })),
    syncs: syncs.map((s) => ({
      storeId: s.store_id,
      status: s.status,
      lastRunAt: s.last_run_at ? new Date(s.last_run_at).toISOString() : undefined,
      message: s.message ?? undefined,
      account: s.account ?? undefined,
    })),
    everHadReadings: totalReadings[0].n > 0,
  });
}
