import { describe, expect, it } from 'vitest';
import { searchOffers } from './search';
import { cellFor, type Ctx } from './compare';
import type { PriceReading, StoreId } from './types';
import { STORES } from '../data/stores';

const readAt = '2026-11-28T12:10:00.000Z';
const reading = (productId: string, storeId: StoreId, price: number): PriceReading => ({
  productId, storeId, price, readAt, found: true, source: 'site', sourceLabel: 'Catálogo de teste',
});
const ctx: Ctx = {
  stores: STORES, today: '2026-11-28',
  products: [
    {id: 'a', name: 'Café Torrado 500 g', ean: '7890000000001'},
    {id: 'b', name: 'Café torrado 500g', ean: '7890000000001'},
    {id: 'c', name: 'Café torrado 250 g'},
  ],
  readings: [
    reading('a', 'bh', 22), reading('b', 'rena', 20), reading('c', 'bh', 15),
    {...reading('a', 'bh', 1), readAt: '2026-11-28T12:00:00.000Z'},
  ],
  syncs: [{storeId: 'bh', status: 'ok', lastRunAt: readAt}, {storeId: 'rena', status: 'ok', lastRunAt: readAt}],
};

describe('busca ao consultar as fontes', () => {
  it('aceita café sem acento, separa embalagens e ordena o mesmo código de barras por preço', () => {
    expect(searchOffers('cafe', ctx).map(g => g.offers.map(o => o.price))).toEqual([[15], [20, 22]]);
    expect(searchOffers('café 500 g', ctx).map(g => g.offers.map(o => o.storeId))).toEqual([['rena', 'bh']]);
  });
  it('descarta preço anterior da mesma manhã ao comparar uma lista', () => {
    const cell = cellFor({id:'x',name:'Café',qty:1,productIds:['a'],brandRule:'so-esta'}, 'bh', ctx);
    expect(cell.ok && cell.unit).toBe(22);
  });
  it('descarta produto removido, falha parcial e encarte vencido', () => {
    const snapshot = {...ctx, syncs: ctx.syncs.slice(0, 1), readings: [
      ...ctx.readings.slice(1), {...reading('a', 'bh', 5), validUntil: '2026-11-27'},
    ]};
    expect(searchOffers('cafe', snapshot).flatMap(g => g.offers.map(o => o.price))).toEqual([15]);
  });
});
