import { cellFor, planSplit } from '../core/compare';
import { EXAMPLE_PRODUCTS } from '../data/example';
import { storeById } from '../data/stores';
import { actions, useAppState } from '../state/store';
import type { StoreId } from '../core/types';
import { Badge, Icon, money, plain, usePriceCtx } from '../ui';

export function MarketMode({ storeId }: { storeId: StoreId }) {
  const st = useAppState();
  const ctx = usePriceCtx();
  const store = storeById(storeId);
  const list = st.lists.find((l) => l.id === st.activeListId) ?? st.lists[0];
  const plan = planSplit(list.items, ctx, st.stopThreshold).best;
  const inPlan = plan?.stores.some((s) => s.id === storeId);
  const items = inPlan
    ? plan!.assignment.filter((a) => a.store.id === storeId).map((a) => ({ item: a.item, cell: a.cell }))
    : list.items
        .map((item) => ({ item, cell: cellFor(item, storeId, ctx) }))
        .filter((x): x is { item: typeof x.item; cell: Extract<typeof x.cell, { ok: true }> } => x.cell.ok);

  const sectionOf = (productIds: string[]) => EXAMPLE_PRODUCTS.find((p) => productIds.includes(p.id))?.section ?? 'Outros';
  const sections = [...new Set(items.map((x) => sectionOf(x.item.productIds)))];
  const done = items.filter((x) => x.item.checked);
  const cartTotal = done.reduce((s, x) => s + x.cell.total, 0);
  const expected = items.reduce((s, x) => s + x.cell.total, 0);
  const pct = items.length ? Math.round((done.length / items.length) * 100) : 0;

  return (
    <div className="screen">
      <header className="screen-head with-back">
        <a className="back" href="#comparar" aria-label="Voltar para a comparação">
          <Icon name="back" />
        </a>
        <Badge store={store} />
        <div>
          <h1>No {store.name}</h1>
          <p className="sub">{inPlan ? 'itens do plano para este mercado' : 'itens da lista com preço aqui'}</p>
        </div>
      </header>

      <section className="card">
        <div className="split-row">
          <span>
            <b>
              {done.length} de {items.length}
            </b>{' '}
            no carrinho
          </span>
          <span className="price">{money(cartTotal)}</span>
        </div>
        <div className="progress" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
          <i style={{ width: `${Math.max(2, pct)}%` }} />
        </div>
        <span className="sub">previsto aqui: {money(expected)}</span>
      </section>

      {sections.map((sec) => (
        <div key={sec}>
          <p className="sec">{sec}</p>
          <section className="card list">
            {items
              .filter((x) => sectionOf(x.item.productIds) === sec)
              .map(({ item, cell }) => (
                <div className={`row${item.checked ? ' done' : ''}`} key={item.id}>
                  <button
                    type="button"
                    className="cb"
                    role="checkbox"
                    aria-checked={!!item.checked}
                    aria-label={`Peguei ${item.name}`}
                    onClick={() => actions.toggle(list.id, item.id)}
                  >
                    <Icon name="check" />
                  </button>
                  <div className="grow">
                    <b>
                      {item.name} ×{item.qty}
                    </b>
                    <small>{plain(cell.unit)} cada</small>
                  </div>
                  <span className="price">{plain(cell.total)}</span>
                </div>
              ))}
          </section>
        </div>
      ))}

      <p className="fine">A lista fica salva no celular e funciona sem internet.</p>
    </div>
  );
}
