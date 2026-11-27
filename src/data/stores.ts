import type { Store } from '../core/types';

/** Mercados de Mateus Leme (MG). Rena e ABC ficam um em frente ao outro: mesma parada. */
export const STORES: Store[] = [
  {
    id: 'bh',
    name: 'Supermercados BH',
    badge: 'BH',
    address: 'Av. Umberlino Carvalho, 31',
    stopId: 'bh',
    channel: 'Site do BH · ofertas de Mateus Leme',
  },
  {
    id: 'rena',
    name: 'Rena',
    badge: 'RE',
    address: 'R. Guaraciaba Passos, 932, Centro',
    stopId: 'centro-rena-abc',
    channel: 'Jornal de Ofertas · em preparação',
  },
  {
    id: 'parreira',
    name: 'Parreira',
    badge: 'PA',
    address: 'Av. Padre Vilaça, Centro',
    stopId: 'parreira',
    channel: 'Sem fonte pública encontrada ainda',
  },
  {
    id: 'abc',
    name: 'ABC Varejão',
    badge: 'AB',
    address: 'R. Guaraciaba Passos, Centro, em frente ao Rena',
    stopId: 'centro-rena-abc',
    channel: 'Sem fonte pública encontrada ainda',
    description: 'Varejão: frutas, verduras e legumes. Não entra na comparação de mercearia.',
  },
];

export const storeById = (id: string) => STORES.find((s) => s.id === id)!;
