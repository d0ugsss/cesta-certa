import { planSplit, compareSingleStore, isFresh, itemAccepts, singleStoreFullTotals } from '../core/compare';
import { useAppState } from '../state/store';
import { Badge, Icon, ago, hhmm, lastSync, money, plain, ddmm, planName, shortName, usePriceCtx, useProducts } from '../ui';
import { useRemote } from '../state/remote';
import { storeById } from '../data/stores';

export function Home() {
  const st = useAppState();
  const ctx = usePriceCtx();
  const products = useProducts();
  const rs = useRemote();
  const list = st.lists.find((l) => l.id === st.activeListId) ?? st.lists[0];
  const split = planSplit(list.items, ctx, st.stopThreshold);
  const single = compareSingleStore(list.items, ctx);
  const best = split.best;
  const cheapestAlone = singleStoreFullTotals(list.items, ctx)[0];
  const hour = Number(hhmm(new Date().toISOString()).slice(0, 2));
  const greeting = hour < 12 ? 'Bom dia' : hour < 18 ? 'Boa tarde' : 'Boa noite';
  const offers = ctx.readings.filter(
    (r) =>
      r.found &&
      (r.kind === 'oferta' || r.kind === 'clube') &&
      isFresh(r, ctx.today) &&
      list.items.some((i) => itemAccepts(i, r.productId, ctx.products)),
  );

  return (
    <div className="screen">
      <header className="screen-head">
        <p className="sub">{greeting}</p>
        <h1>Sua próxima compra</h1>
      </header>

      {rs.refreshing ? (
        <p className="fresh">
          <i className="pulse" /> Conferindo os preços nos mercados agora…
        </p>
      ) : ctx.stores.length - single.inactiveStores.length > 0 ? (
        <p className="fresh">
          <i /> Preços conferidos {ago(lastSync(ctx))} em {ctx.stores.length - single.inactiveStores.length}{' '}
          {ctx.stores.length - single.inactiveStores.length === 1 ? 'mercado' : 'mercados'}
        </p>
      ) : (
        <p className="note warn">Nenhum mercado atualizou os preços hoje. Veja a aba Mercados.</p>
      )}

      <section className="card">
        <span className="sub">
          {list.name} · {list.items.length} itens
        </span>
        {best ? (
          <>
            <div className="row">
              <span className="badges">
                {best.stores.map((s) => (
                  <Badge key={s.id} store={s} />
                ))}
              </span>
              <div className="grow">
                <b>{planName(best.stores)}</b>
                <small>
                  {best.stops.length === 1 ? (best.stores.length > 1 ? 'em frente · 1 parada' : '1 parada') : `${best.stops.length} paradas`}
                </small>
              </div>
              <span className="price big">{money(best.total)}</span>
            </div>
            {cheapestAlone && cheapestAlone.total > best.total && (
              <span className="chip ok">
                {money(cheapestAlone.total - best.total)} a menos que só no {shortName(cheapestAlone.store)}
              </span>
            )}
            {split.unavailable.length > 0 && (
              <span className="chip warn">{split.unavailable.length} item(ns) sem preço hoje em nenhum mercado</span>
            )}
          </>
        ) : (
          <p className="sub">
            {list.items.length === 0
              ? 'A lista está vazia. Adicione os itens na aba Listas.'
              : 'Nenhum mercado tem preço hoje para os itens desta lista. Os preços reais lidos hoje estão na aba Ofertas.'}
          </p>
        )}
        <a className="btn primary" href="#comparar">
          <Icon name="scale" /> Ver comparação
        </a>
      </section>

      {offers.length > 0 && (
        <>
          <p className="sec">Ofertas nos seus itens</p>
          <section className="card list">
            {offers.map((r) => {
              const p = products.find((x) => x.id === r.productId);
              return (
                <div className="row" key={`${r.storeId}-${r.productId}`}>
                  <Badge store={storeById(r.storeId)} />
                  <div className="grow">
                    <b>{p?.name ?? r.productId}</b>
                    <small>
                      {r.kind === 'clube' ? 'preço de clube' : 'oferta'} · até {ddmm(r.validUntil)}
                    </small>
                  </div>
                  <span className="tag">{plain(r.price!)}</span>
                </div>
              );
            })}
          </section>
        </>
      )}
    </div>
  );
}
