/**
 * DADOS DE EXEMPLO.
 * Servem só para ver o app funcionando enquanto os conectores dos mercados não existem.
 * Nenhum desses preços foi lido de um mercado de verdade.
 */
import { localDay } from '../core/compare';
import type { ListItem, PriceReading, Product, ShoppingList, StoreId, StoreSync } from '../core/types';

export const EXAMPLE_PRODUCTS: Product[] = [
  { id: 'arroz-t1-5kg', name: 'Arroz tipo 1', size: 5, unit: 'kg', section: 'Mercearia' },
  { id: 'feijao-carioca-1kg', name: 'Feijão carioca', size: 1, unit: 'kg', section: 'Mercearia' },
  { id: 'oleo-soja-900ml', name: 'Óleo de soja', size: 900, unit: 'ml', section: 'Mercearia' },
  { id: 'leite-integral-1l', name: 'Leite integral UHT', size: 1, unit: 'L', section: 'Frios e laticínios' },
  { id: 'papel-hig-12', name: 'Papel higiênico folha dupla', size: 12, unit: 'un', section: 'Limpeza e higiene' },
  { id: 'cafe-500g', name: 'Café torrado e moído', brand: 'marca preferida', size: 500, unit: 'g', section: 'Mercearia' },
  { id: 'acucar-5kg', name: 'Açúcar cristal', size: 5, unit: 'kg', section: 'Mercearia' },
  { id: 'macarrao-500g', name: 'Macarrão espaguete', size: 500, unit: 'g', section: 'Mercearia' },
  { id: 'detergente-500ml', name: 'Detergente', size: 500, unit: 'ml', section: 'Limpeza e higiene' },
  { id: 'sabao-po-1-6kg', name: 'Sabão em pó', size: 1.6, unit: 'kg', section: 'Limpeza e higiene' },
];

type Row = [productId: string, bh: number | null, rena: number | null, parreira: number | null, abc: number | null];

/** null = o robô procurou e não encontrou no mercado. */
const PRICES: Row[] = [
  ['arroz-t1-5kg', 26.9, 24.9, 27.5, 26.5],
  ['feijao-carioca-1kg', 7.99, 7.49, 6.99, 6.89],
  ['oleo-soja-900ml', 6.79, 6.49, 6.99, 6.59],
  ['leite-integral-1l', 4.89, 4.79, 4.59, 4.69],
  ['papel-hig-12', 19.9, 17.9, 21.9, 18.9],
  ['cafe-500g', 18.9, 21.49, null, 21.99],
  ['acucar-5kg', 19.49, 17.9, 18.79, 18.49],
  ['macarrao-500g', 4.29, 3.99, 4.19, 3.89],
  ['detergente-500ml', 2.39, 2.29, 1.99, 2.19],
  ['sabao-po-1-6kg', 21.9, 24.9, 23.5, 22.9],
];

const ORDER: StoreId[] = ['bh', 'rena', 'parreira', 'abc'];
const LABEL: Record<StoreId, string> = {
  bh: 'App Meu BH',
  rena: 'Rena em Casa',
  parreira: 'Clube Parreira',
  abc: 'Conta ABC',
};
const MINUTE: Record<StoreId, string> = { bh: '02', rena: '04', parreira: '05', abc: '05' };

/** Próximo domingo (ou hoje, se já for domingo), AAAA-MM-DD. */
function nextSunday(today: string): string {
  const d = new Date(`${today}T12:00:00-03:00`);
  const add = (7 - d.getUTCDay()) % 7;
  d.setUTCDate(d.getUTCDate() + add);
  return d.toISOString().slice(0, 10);
}

export function exampleReadings(now = new Date()): PriceReading[] {
  const today = localDay(now);
  const out: PriceReading[] = [];
  for (const [productId, ...prices] of PRICES) {
    prices.forEach((price, i) => {
      const storeId = ORDER[i];
      const readAt = `${today}T06:${MINUTE[storeId]}:00-03:00`;
      const isCoffeeOffer = productId === 'cafe-500g' && storeId === 'bh';
      const isClube = productId === 'sabao-po-1-6kg' && storeId === 'bh';
      out.push({
        productId,
        storeId,
        found: price !== null,
        price: price ?? undefined,
        kind: isCoffeeOffer ? 'oferta' : isClube ? 'clube' : 'normal',
        source: 'app',
        sourceLabel: LABEL[storeId],
        readAt,
        validUntil: isCoffeeOffer || isClube ? nextSunday(today) : undefined,
      });
    });
  }
  return out;
}

export function exampleSyncs(now = new Date()): StoreSync[] {
  const today = localDay(now);
  return ORDER.map((storeId) => ({
    storeId,
    status: 'ok',
    lastRunAt: `${today}T06:${MINUTE[storeId]}:00-03:00`,
    account: 'conta de exemplo',
  }));
}

const item = (id: string, name: string, qty: number, productId: string, brandRule: ListItem['brandRule'] = 'qualquer'): ListItem => ({
  id,
  name,
  qty,
  productIds: [productId],
  brandRule,
});

export function exampleLists(): ShoppingList[] {
  return [
    {
      id: 'mes',
      name: 'Compras do mês',
      kind: 'modelo',
      items: [
        item('i1', 'Arroz tipo 1 · 5 kg', 2, 'arroz-t1-5kg'),
        item('i2', 'Feijão carioca · 1 kg', 4, 'feijao-carioca-1kg'),
        item('i3', 'Óleo de soja · 900 ml', 3, 'oleo-soja-900ml'),
        item('i4', 'Leite integral · 1 L', 12, 'leite-integral-1l', 'so-esta'),
        item('i5', 'Papel higiênico · 12 rolos', 1, 'papel-hig-12'),
        item('i6', 'Café torrado · 500 g', 2, 'cafe-500g', 'preferida'),
        item('i7', 'Açúcar cristal · 5 kg', 1, 'acucar-5kg'),
        item('i8', 'Macarrão espaguete · 500 g', 3, 'macarrao-500g'),
        item('i9', 'Detergente · 500 ml', 4, 'detergente-500ml'),
        item('i10', 'Sabão em pó · 1,6 kg', 1, 'sabao-po-1-6kg'),
      ],
    },
    { id: 'rapida', name: 'Lista rápida', kind: 'rapida', items: [] },
  ];
}
