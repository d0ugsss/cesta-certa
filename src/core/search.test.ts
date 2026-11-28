import { describe, expect, it } from 'vitest';
import { searchPrices } from './search';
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
    expect(searchPrices('cafe', ctx).map(row => row.reading.price)).toEqual([15, 20, 22]);
    expect(searchPrices('café 500 g', ctx).map(row => row.reading.storeId)).toEqual(['rena', 'bh']);
  });
  it('ordena preço normal, oferta e clube pelo valor vigente entre todos os produtos', () => {
    const mix = {...ctx, readings: [
      {...reading('a', 'bh', 19), kind: 'normal' as const},
      {...reading('b', 'rena', 28), kind: 'clube' as const},
      {...reading('c', 'bh', 22), kind: 'oferta' as const, referencePrice: 30},
    ]};
    expect(searchPrices('café', mix).map(row => row.reading.price)).toEqual([19, 22, 28]);
  });
  it('descarta preço anterior da mesma manhã ao comparar uma lista', () => {
    const cell = cellFor({id:'x',name:'Café',qty:1,productIds:['a'],brandRule:'so-esta'}, 'bh', ctx);
    expect(cell.ok && cell.unit).toBe(22);
  });
  it('descarta produto removido, falha parcial e encarte vencido', () => {
    const snapshot = {...ctx, syncs: ctx.syncs.slice(0, 1), readings: [
      ...ctx.readings.slice(1), {...reading('a', 'bh', 5), validUntil: '2026-11-27'},
    ]};
    expect(searchPrices('cafe', snapshot).map(row => row.reading.price)).toEqual([15]);
  });
});
