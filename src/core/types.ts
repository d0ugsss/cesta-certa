export type StoreId = 'bh' | 'rena' | 'parreira' | 'abc';

export interface Store {
  id: StoreId;
  name: string;
  /** Sigla curta usada nos selos (BH, RE, PA, AB). */
  badge: string;
  address: string;
  /**
   * Lojas com o mesmo stopId contam como uma parada só.
   * Rena e ABC ficam um em frente ao outro.
   */
  stopId: string;
  /** Canal digital de onde o robô lê os preços. */
  channel: string;
  automatic?: boolean;
  sourceUrl?: string;
  /** O que a loja vende, quando não é um supermercado completo. */
  description?: string;
}

export type Unit = 'kg' | 'g' | 'L' | 'ml' | 'un';

export interface Product {
  id: string;
  name: string;
  brand?: string;
  size?: number;
  unit?: Unit;
  /** Código de barras. É o que diz que dois produtos são o mesmo. */
  ean?: string;
  section?: string;
  imageUrl?: string;
}

export type PriceKind = 'normal' | 'oferta' | 'clube';
export type PriceSource = 'app' | 'site' | 'encarte' | 'nota';

/** Uma leitura feita pelo robô num mercado. Também registra quando o item não foi encontrado. */
export interface PriceReading {
  productId: string;
  storeId: StoreId;
  found: boolean;
  price?: number;
  /** Valor “De” informado pela fonte, apenas para referência. */
  referencePrice?: number;
  kind?: PriceKind;
  source: PriceSource;
  /** Ex.: "App Meu BH". */
  sourceLabel: string;
  /** Data e hora da leitura, ISO 8601. */
  readAt: string;
  /** Último dia em que a oferta vale, AAAA-MM-DD. */
  validUntil?: string;
  /** Página do mercado onde qualquer pessoa pode conferir este preço. */
  sourceUrl?: string;
}

export type SyncStatus = 'ok' | 'erro' | 'sem-conta';

export interface StoreSync {
  storeId: StoreId;
  status: SyncStatus;
  /** Última busca concluída, ISO 8601. */
  lastRunAt?: string;
  account?: string;
}

export type BrandRule = 'qualquer' | 'preferida' | 'so-esta';

export interface ListItem {
  id: string;
  name: string;
  qty: number;
  /** Produtos aceitos para este item. Um só quando a regra é "só esta marca". */
  productIds: string[];
  brandRule: BrandRule;
  checked?: boolean;
}

export interface ShoppingList {
  id: string;
  name: string;
  kind: 'rapida' | 'modelo';
  items: ListItem[];
}
