import { describe, expect, it } from 'vitest';
import { compareSingleStore, isFresh, localDay, planSplit, singleStoreFullTotals, type Ctx } from './compare';
import { STORES } from '../data/stores';
import { exampleLists, exampleReadings, exampleSyncs } from '../data/example';
import type { PriceReading } from './types';

// Mesmo exemplo da tabela do modelo: 6 itens, com o café fora do Parreira.
const NOW = new Date('2026-11-27T12:00:00-03:00');
const TODAY = localDay(NOW);
const SIX = exampleLists()[0].items.slice(0, 6);

function ctx(over: Partial<Ctx> = {}): Ctx {
  return { stores: STORES, readings: exampleReadings(NOW), syncs: exampleSyncs(NOW), today: TODAY, ...over };
}

describe('frescor dos preços', () => {
  it('usa o dia de Mateus Leme, não o UTC', () => {
    expect(localDay('2026-11-28T01:30:00Z')).toBe('2026-11-27');
  });

  it('descarta leitura de ontem e oferta vencida', () => {
    const base: PriceReading = { productId: 'x', storeId: 'bh', found: true, price: 1, source: 'app', sourceLabel: 'x', readAt: '2026-11-27T06:00:00-03:00' };
    expect(isFresh(base, TODAY)).toBe(true);
    expect(isFresh({ ...base, readAt: '2026-11-26T06:00:00-03:00' }, TODAY)).toBe(false);
    expect(isFresh({ ...base, validUntil: '2026-11-26' }, TODAY)).toBe(false);
  });
});

describe('um mercado só', () => {
  it('compara só os itens que todos têm e põe o café à parte', () => {
    const r = compareSingleStore(SIX, ctx());
    expect(r.commonItems).toHaveLength(5);
    expect(r.apartItems.map((a) => a.item.name)).toEqual(['Café torrado · 500 g']);
    expect(r.apartItems[0].cells.parreira).toEqual({ ok: false, missing: 'nao-encontrado' });
    expect(r.ranking.map((x) => [x.store.id, x.total])).toEqual([
      ['rena', 174.61],
      ['abc', 175.51],
      ['parreira', 180.91],
      ['bh', 184.71],
    ]);
  });

  it('tira da comparação o mercado que não atualizou hoje, sem usar preço de ontem', () => {
    const syncs = exampleSyncs(NOW).map((s) => (s.storeId === 'rena' ? { ...s, lastRunAt: '2026-11-26T06:04:00-03:00' } : s));
    const r = compareSingleStore(SIX, ctx({ syncs }));
    expect(r.inactiveStores.map((s) => s.id)).toEqual(['rena']);
    expect(r.ranking[0].store.id).toBe('abc');
  });
});

describe('compra dividida', () => {
  it('recomenda Rena + ABC, que contam como uma parada só', () => {
    const r = planSplit(SIX, ctx(), 15);
    expect(r.best?.stops).toEqual(['centro-rena-abc']);
    expect(r.best?.total).toBe(213.99);
    const all = r.plans.find((p) => p.stops.length === 3);
    expect(all?.total).toBe(207.61);
    expect(all?.score).toBe(237.61);
  });

  it('divide quando a economia passa do limite por parada', () => {
    const r = planSplit(SIX, ctx(), 2);
    expect(r.best?.stops.sort()).toEqual(['bh', 'centro-rena-abc']);
    expect(r.best?.total).toBe(208.81);
  });

  it('calcula o total de cada mercado sozinho, sem o que não tem o café', () => {
    const r = singleStoreFullTotals(SIX, ctx());
    expect(r.map((x) => [x.store.id, x.total])).toEqual([
      ['rena', 217.59],
      ['abc', 219.49],
      ['bh', 222.51],
    ]);
  });

  it('ignora o mercado que não tem um item quando ele é a única parada', () => {
    const r = planSplit(SIX, ctx(), 15);
    expect(r.plans.some((p) => p.stops.length === 1 && p.stops[0] === 'parreira')).toBe(false);
  });
});
