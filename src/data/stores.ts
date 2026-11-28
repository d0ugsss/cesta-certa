import type { Store } from '../core/types';

/** Mercados de Mateus Leme (MG). Rena e ABC ficam um em frente ao outro: mesma parada. */
export const STORES: Store[] = [
  {
    id: 'bh',
    automatic: true,
    name: 'Supermercados BH',
    badge: 'BH',
    address: 'Av. Umberlino Carvalho, 31',
    stopId: 'bh',
    channel: 'Ofertas vigentes · consulta automática',
    sourceUrl: 'https://www.supermercadosbh.com.br/',
  },
  {
    id: 'rena',
    name: 'Rena',
    badge: 'RE',
    address: 'R. Guaraciaba Passos, 932, Centro',
    stopId: 'centro-rena-abc',
    channel: 'Meu Rena e encarte semanal · consulta manual',
    sourceUrl: 'https://supermercadosrena.com.br/encarte-semanal-itauna-m-leme-juatuba-e-para-de-minas/',
  },
  {
    id: 'parreira',
    name: 'Parreira Centro',
    automatic: true,
    badge: 'PA',
    address: 'Av. Padre Vilaça, 201, Centro',
    stopId: 'parreira',
    channel: 'Clube Parreira · produtos compartilhados, consultados na hora',
    sourceUrl: 'https://lnk.bio/parreira',
  },
  {
    id: 'abc',
    name: 'ABC Varejão',
    badge: 'AB',
    address: 'R. Guaraciaba Passos, Centro, em frente ao Rena',
    stopId: 'centro-rena-abc',
    channel: 'Consulta automática indisponível',
    description: 'Varejão: frutas, verduras e legumes. Não entra na comparação de mercearia.',
  },
];

export const storeById = (id: string) => STORES.find((s) => s.id === id)!;
