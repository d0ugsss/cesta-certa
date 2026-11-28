import { isFresh, isStoreUpdatedToday, type Ctx } from './compare';
import { normalize, parseSize } from './match';
import type { PriceReading, Product } from './types';

export function searchOffers(term: string, ctx: Ctx) {
  const words = normalize(term).replace(/(\d)\s+(?=[a-z])/g, '$1').split(' ').filter(Boolean);
  if (!words.length) return [];
  const groups = new Map<string, { product: Product; offers: PriceReading[] }>();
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
    const key = p.ean || normalize(label);
    const group = groups.get(key) ?? { product: p, offers: [] };
    group.offers.push(r);
    groups.set(key, group);
  }
  for (const group of groups.values()) group.offers.sort((a, b) => a.price! - b.price!);
  return [...groups.values()].sort((a, b) => a.offers[0].price! - b.offers[0].price!
    || a.product.name.localeCompare(b.product.name, 'pt-BR'));
}
