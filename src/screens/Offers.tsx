import { isFresh, itemAccepts } from '../core/compare';
import { useAppState } from '../state/store';
import { Badge, SourceLink, ddmm, hhmm, plain, usePriceCtx, useProducts } from '../ui';

export function Offers() {
  const st = useAppState();
  const ctx = usePriceCtx();
  const products = useProducts();
  const list = st.lists.find((l) => l.id === st.activeListId) ?? st.lists[0];
  const offers = ctx.readings.filter((r) => r.found && (r.kind === 'oferta' || r.kind === 'clube') && isFresh(r, ctx.today));

  return (
    <div className="screen">
      <header className="screen-head">
        <h1>Ofertas</h1>
        <p className="sub">Lidas hoje nos apps e encartes oficiais</p>
      </header>

      <section className="card list">
        {ctx.stores.map((s) => {
          const n = offers.filter((o) => o.storeId === s.id).length;
          return (
            <div className="row" key={s.id}>
              <Badge store={s} />
              <div className="grow">
                <b>{s.name}</b>
                <small>{s.channel}</small>
              </div>
              <span className={`chip${n ? ' ok' : ''}`}>{n ? `${n} oferta${n > 1 ? 's' : ''}` : 'nenhuma'}</span>
            </div>
          );
        })}
      </section>

      <p className="sec">Todas as ofertas de hoje</p>
      {offers.length === 0 ? (
        <section className="card empty">
          <b>Nenhuma oferta lida hoje</b>
        </section>
      ) : (
        <div className="offer-grid">
          {offers.map((o) => {
            const p = products.find((x) => x.id === o.productId);
            const img = p?.imageUrl;
            const inList = list.items.some((i) => itemAccepts(i, o.productId, ctx.products));
            return (
              <section className="card offer" key={`${o.storeId}-${o.productId}`}>
                <span className="row tight">
                  <Badge store={ctx.stores.find((s) => s.id === o.storeId)!} small />
                  {img && <img className="offer-img" src={img} alt="" loading="lazy" />}
                </span>
                <b>{p?.name ?? o.productId}</b>
                <span className="row tight">
                  <span className="tag">{plain(o.price!)}</span>
                  {o.kind === 'clube' && <span className="chip">clube</span>}
                </span>
                <small className="sub">
                  até {ddmm(o.validUntil)} · lido às {hhmm(o.readAt)}
                  {inList ? ' · na sua lista' : ''}
                </small>
                <SourceLink url={o.sourceUrl} />
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}
