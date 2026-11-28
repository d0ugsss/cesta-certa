import { isFresh, isStoreUpdatedToday, type Ctx } from './compare';
import { normalize, parseSize } from './match';
import type { PriceReading, Product } from './types';

export function searchPrices(term: string, ctx: Ctx) {
  const words = normalize(term).replace(/(\d)\s+(?=[a-z])/g, '$1').split(' ').filter(Boolean);
  if (!words.length) return [];
  const results: { product: Product; reading: PriceReading }[] = [];
  const products = new Map(ctx.products?.map(p => [p.id, p]));
  const current = new Map(ctx.syncs.filter(s => isStoreUpdatedToday(s, ctx.today)).map(s => [s.storeId, s.lastRunAt]));
  const size = parseSize(term);
  for (const r of ctx.readings) {
    if (!r.found || !r.price || r.readAt !== current.get(r.storeId) || !isFresh(r, ctx.today)) continue;
    const p = products.get(r.productId);
    if (!p) continue;
    const label = [p.name, p.brand, p.size && p.unit ? `${p.size} ${p.unit}` : ''].filter(Boolean).join(' ');
    const name = normalize(label).replace(/(\d)\s+(?=[a-z])/g, '$1');
    if (!words.every(w => name.includes(w))) continue;
    if (size) {
      const found = parseSize(label);
      if (!found || size.dim !== found.dim || size.amount !== found.amount) continue;
    }
    results.push({ product: p, reading: r });
  }
  return results.sort((a, b) => a.reading.price! - b.reading.price!
    || a.product.name.localeCompare(b.product.name, 'pt-BR')
    || a.reading.storeId.localeCompare(b.reading.storeId));
}
