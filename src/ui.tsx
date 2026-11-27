import { useMemo } from 'react';
import { localDay, type Cell, type Ctx, type Missing } from './core/compare';
import type { Product, Store } from './core/types';
import { STORES } from './data/stores';
import { EXAMPLE_PRODUCTS, exampleReadings, exampleSyncs } from './data/example';
import { useRemote } from './state/remote';

const brl = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
const num = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export const money = (n: number) => brl.format(n);
export const plain = (n: number) => num.format(n);

export function hhmm(iso?: string): string {
  if (!iso) return '';
  return new Intl.DateTimeFormat('pt-BR', { timeZone: 'America/Sao_Paulo', hour: '2-digit', minute: '2-digit' }).format(new Date(iso));
}

/** "agora há pouco", "há 7 min", "às 06:02". */
export function ago(iso?: string | number, now = Date.now()): string {
  if (!iso) return '';
  const t = typeof iso === 'number' ? iso : Date.parse(iso);
  const min = Math.floor((now - t) / 60_000);
  if (min < 1) return 'agora há pouco';
  if (min < 60) return `há ${min} min`;
  return `às ${hhmm(new Date(t).toISOString())}`;
}

export function ddmm(day?: string): string {
  if (!day) return '';
  const [, m, d] = day.split('-');
  return `${d}/${m}`;
}

export const MISSING_TEXT: Record<Missing, string> = {
  'nao-encontrado': 'não encontrado hoje',
  'sem-busca': 'não buscado hoje',
  'sem-atualizacao': 'mercado sem atualização hoje',
  'sem-produto': 'produto ainda não ligado',
};

/** Enquanto o robô não leu nenhum preço de verdade, o app mostra preços de exemplo. */
export function useIsExample(): boolean {
  const rs = useRemote();
  return !(rs.mode === 'online' && rs.everHadReadings);
}

/** Contexto de preços: do robô quando já houver leituras reais, senão dos dados de exemplo. */
export function usePriceCtx(): Ctx {
  const rs = useRemote();
  const example = useIsExample();
  return useMemo(() => {
    const now = new Date();
    if (example) return { stores: STORES, readings: exampleReadings(now), syncs: exampleSyncs(now), today: localDay(now), products: EXAMPLE_PRODUCTS };
    return { stores: STORES, readings: rs.readings, syncs: rs.syncs, today: localDay(now), products: rs.products };
  }, [example, rs.readings, rs.syncs, rs.products]);
}

export function useProducts(): Product[] {
  const rs = useRemote();
  return useIsExample() ? EXAMPLE_PRODUCTS : rs.products;
}

export function lastSync(ctx: Ctx): string | undefined {
  return ctx.syncs
    .filter((s) => s.status === 'ok' && s.lastRunAt)
    .map((s) => s.lastRunAt!)
    .sort()
    .at(-1);
}

/** Nome curto para títulos apertados: "BH", "ABC". */
export function shortName(store: Store): string {
  if (store.id === 'bh') return 'BH';
  if (store.id === 'abc') return 'ABC';
  return store.name;
}

export function planName(stores: Store[]): string {
  return stores.map(shortName).join(' + ');
}

export function Badge({ store, small }: { store: Store; small?: boolean }) {
  return (
    <span className={`badge s-${store.id}${small ? ' sm' : ''}`} aria-label={store.name} title={store.name}>
      {store.badge}
    </span>
  );
}

/** Link para a página do mercado onde o preço pode ser conferido. */
export function SourceLink({ url, label = 'ver no site do mercado' }: { url?: string; label?: string }) {
  if (!url) return null;
  return (
    <a className="source-link" href={url} target="_blank" rel="noopener noreferrer">
      {label} ↗
    </a>
  );
}

export function PriceCell({ cell, showKind = true }: { cell: Cell; showKind?: boolean }) {
  if (!cell.ok) return <span className="missing">{MISSING_TEXT[cell.missing]}</span>;
  const k = cell.reading.kind;
  if (showKind && (k === 'oferta' || k === 'clube')) {
    return (
      <span className="tag" title={k === 'clube' ? 'Preço de clube' : 'Oferta'}>
        {plain(cell.unit)}
      </span>
    );
  }
  return <span className="price">{plain(cell.unit)}</span>;
}

export function Icon({ name }: { name: keyof typeof PATHS }) {
  return (
    <svg className="ico" viewBox="0 0 24 24" aria-hidden="true">
      {PATHS[name]}
    </svg>
  );
}

const PATHS = {
  home: <path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" />,
  list: (
    <>
      <path d="M9 6h12M9 12h12M9 18h12" />
      <path d="M4 6h.01M4 12h.01M4 18h.01" strokeWidth={3} />
    </>
  ),
  search: (
    <>
      <circle cx="11" cy="11" r="7" />
      <path d="M20 20l-4-4" />
    </>
  ),
  tag: (
    <>
      <path d="M20.6 13.4 13.4 20.6a2 2 0 0 1-2.8 0L3 13V3h10l7.6 7.6a2 2 0 0 1 0 2.8z" />
      <circle cx="7.5" cy="7.5" r="1.5" />
    </>
  ),
  store: <path d="M4 10v10h16V10M3 10l2-6h14l2 6zM9 20v-5h6v5" />,
  back: <path d="M15 5l-7 7 7 7" />,
  plus: <path d="M12 5v14M5 12h14" />,
  minus: <path d="M5 12h14" />,
  x: <path d="M6 6l12 12M18 6L6 18" />,
  check: <path d="M5 12.5l4.5 4.5L19 7.5" />,
  scale: (
    <>
      <path d="M12 3v17M7 20h10M5 7h14" />
      <path d="M5 7 2 13a3 3 0 0 0 6 0zM19 7l-3 6a3 3 0 0 0 6 0z" />
    </>
  ),
  lock: (
    <>
      <rect x="5" y="11" width="14" height="10" rx="2" />
      <path d="M8 11V8a4 4 0 0 1 8 0v3" />
    </>
  ),
  refresh: <path d="M20 11a8 8 0 1 0-2.3 5.7M20 4v7h-7" />,
  cart: <path d="M3 4h2l2.4 11h11.2L21 8H6.2M10 20h.01M17 20h.01" />,
};
