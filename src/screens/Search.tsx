import { useState } from 'react';
import { cellFor } from '../core/compare';
import { actions, findProducts, useAppState } from '../state/store';
import { Badge, Icon, PriceCell, SourceLink, hhmm, usePriceCtx, useProducts } from '../ui';

export function Search() {
  const st = useAppState();
  const ctx = usePriceCtx();
  const products = useProducts();
  const [q, setQ] = useState('');
  const [added, setAdded] = useState<string | null>(null);
  const results = q.trim() ? findProducts(q, products) : products.slice(0, 4);
  const list = st.lists.find((l) => l.id === st.activeListId) ?? st.lists[0];

  return (
    <div className="screen">
      <header className="screen-head">
        <h1>Buscar</h1>
      </header>
      <label htmlFor="search" className="sr-only">
        Buscar produto
      </label>
      <div className="search">
        <Icon name="search" />
        <input id="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Ex.: leite integral" autoComplete="off" />
      </div>
      <p className="fresh">
        <i /> {q.trim() ? `${results.length} produto(s) nos ${ctx.stores.length} mercados` : 'Sugestões'}
      </p>

      {results.length === 0 && (
        <section className="card empty">
          <b>Nada encontrado</b>
          <p className="sub">Com os conectores prontos, a busca vai direto nos apps dos mercados.</p>
        </section>
      )}

      {results.map((p) => {
        const probe = { id: p.id, name: p.name, qty: 1, productIds: [p.id], brandRule: 'so-esta' as const };
        const cells = ctx.stores.map((s) => ({ store: s, cell: cellFor(probe, s.id, ctx) }));
        const okCells = cells.filter((c) => c.cell.ok) as { store: (typeof cells)[0]['store']; cell: { ok: true; unit: number } }[];
        const min = okCells.length ? Math.min(...okCells.map((c) => c.cell.unit)) : null;
        return (
          <section className="card result" key={p.id}>
            <b>
              {p.name}
              {p.size ? ` · ${p.size.toString().replace('.', ',')} ${p.unit ?? ''}` : ''}
            </b>
            {cells.map(({ store, cell }) => (
              <div className={`prow${cell.ok && cell.unit === min ? ' best' : ''}`} key={store.id}>
                <Badge store={store} small />
                <small>
                  {cell.ok ? `${cell.reading.sourceLabel} · ${hhmm(cell.reading.readAt)} ` : store.channel}
                  {cell.ok && <SourceLink url={cell.reading.sourceUrl} label="conferir" />}
                </small>
                <PriceCell cell={cell} />
              </div>
            ))}
            <button
              type="button"
              className="btn"
              onClick={() => {
                actions.addProduct(list.id, p);
                setAdded(p.id);
              }}
            >
              <Icon name={added === p.id ? 'check' : 'plus'} /> {added === p.id ? `Adicionado em ${list.name}` : `Adicionar em ${list.name}`}
            </button>
          </section>
        );
      })}
    </div>
  );
}
