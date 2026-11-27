import type { Store } from '../core/types';

/** Mercados de Mateus Leme (MG). Rena e ABC ficam um em frente ao outro: mesma parada. */
export const STORES: Store[] = [
  {
    id: 'bh',
    name: 'Supermercados BH',
    badge: 'BH',
    address: 'Av. Umberlino Carvalho, 31',
    stopId: 'bh',
    channel: 'App Meu BH',
  },
  {
    id: 'rena',
    name: 'Rena',
    badge: 'RE',
    address: 'R. Guaraciaba Passos, 932, Centro',
    stopId: 'centro-rena-abc',
    channel: 'Rena em Casa',
  },
  {
    id: 'parreira',
    name: 'Parreira',
    badge: 'PA',
    address: 'Av. Padre Vilaça, Centro',
    stopId: 'parreira',
    channel: 'Clube Parreira',
  },
  {
    id: 'abc',
    name: 'ABC Varejão',
    badge: 'AB',
    address: 'R. Guaraciaba Passos, Centro, em frente ao Rena',
    stopId: 'centro-rena-abc',
    channel: 'a definir',
  },
];

export const storeById = (id: string) => STORES.find((s) => s.id === id)!;
