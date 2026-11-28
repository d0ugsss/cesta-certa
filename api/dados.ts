import { db } from './_lib/db.js';
import { json, requireFamily } from './_lib/http.js';

/** Tudo o que o app precisa: listas, produtos, preços lidos nos últimos 2 dias e situação de cada mercado. */
export async function GET(request: Request) {
  const denied = await requireFamily(request);
  if (denied) return denied;
  const sql = db();
  const [lists, products, readings, syncs, history] = await Promise.all([
    sql`select id, name, kind, items, updated_at from cesta.lists order by id`,
    sql`select id, name, brand, size, unit, ean, section, image_url from cesta.products`,
    sql`
      select product_id, store_id, found, price, reference_price, kind, source, source_label, read_at, valid_until, source_url
      from cesta.price_readings r
      where exists (select 1 from cesta.store_syncs s where s.store_id = r.store_id
        and s.status = 'ok' and s.last_run_at = r.read_at)
      and read_at > now() - interval '2 days'
    `,
    sql`select store_id, status, last_run_at, message, account from cesta.store_syncs`,
    sql`select exists(select 1 from cesta.price_readings) as available`,
  ]);
  return json({
    lists: lists.map((l) => ({ id: l.id, name: l.name, kind: l.kind, items: l.items, updatedAt: l.updated_at })),
    products: products.map((p) => ({ id: p.id, name: p.name, brand: p.brand ?? undefined, size: p.size === null ? undefined : Number(p.size), unit: p.unit ?? undefined, ean: p.ean ?? undefined, section: p.section ?? 'Ofertas', imageUrl: p.image_url ?? undefined })),
    readings: readings.map((r) => ({
      productId: r.product_id,
      storeId: r.store_id,
      found: r.found,
      price: r.price === null ? undefined : Number(r.price),
      referencePrice: r.reference_price == null ? undefined : Number(r.reference_price),
      kind: r.kind ?? undefined,
      source: r.source,
      sourceLabel: r.source_label,
      readAt: new Date(r.read_at).toISOString(),
      validUntil: r.valid_until ? new Date(r.valid_until).toISOString().slice(0, 10) : undefined,
      sourceUrl: r.source_url ?? undefined,
    })),
    syncs: syncs.map((s) => ({
      storeId: s.store_id,
      status: s.status,
      lastRunAt: s.last_run_at ? new Date(s.last_run_at).toISOString() : undefined,
      message: s.message ?? undefined,
      account: s.account ?? undefined,
    })),
    everHadReadings: history[0].available,
  });
}
