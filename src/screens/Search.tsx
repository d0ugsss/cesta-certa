import { useEffect, useState } from 'react';
import { isStoreUpdatedToday } from '../core/compare';
import { searchPrices } from '../core/search';
import { refreshPrices, useRemote } from '../state/remote';
import { actions, useAppState } from '../state/store';
import { Badge, Icon, SourceLink, ddmm, hhmm, money, usePriceCtx } from '../ui';
import { storeById } from '../data/stores';

export function Search() {
  const st = useAppState();
  const ctx = usePriceCtx();
  const rs = useRemote();
  const [q, setQ] = useState('');
  const [retry, setRetry] = useState(0);
  const [completed, setCompleted] = useState('');
  const [error, setError] = useState('');
  const [added, setAdded] = useState<string | null>(null);
  const term = q.trim();
  const searchKey = JSON.stringify([term, retry]);
  const eligible = term.length >= 2;
  useEffect(() => {
    if (!eligible) return;
    let active = true;
    const timer = setTimeout(async () => {
      try {
        await refreshPrices();
        if (active) setError('');
      } catch (err) {
        if (active) setError(err instanceof Error ? err.message : 'Falha ao consultar as fontes.');
      } finally {
        if (active) setCompleted(searchKey);
      }
    }, 450);
    return () => { active = false; clearTimeout(timer); };
  }, [eligible, searchKey]);

  const waiting = eligible && (completed !== searchKey || rs.refreshing);
  const results = eligible && !waiting && !error ? searchPrices(term, ctx) : [];
  const checked = ctx.syncs.filter(s => isStoreUpdatedToday(s, ctx.today));
  const list = st.lists.find(l => l.id === st.activeListId) ?? st.lists[0];
  return (
    <div className="screen">
      <header className="screen-head"><h1>Buscar preços</h1><p className="sub">Mateus Leme · MG</p></header>
      <form className="price-search" onSubmit={e => { e.preventDefault(); if (eligible && !waiting) setRetry(n => n + 1); }}>
        <label htmlFor="search">Qual produto você procura?</label>
        <div className="search"><Icon name="search" />
          <input id="search" type="search" value={q} onChange={e => {if (e.target.value.trim() !== term) setCompleted(''); setQ(e.target.value);}}
            maxLength={100} placeholder="Ex.: café, leite ou frango" autoComplete="off" />
        </div>
        <button className="btn primary" disabled={!eligible || waiting}><Icon name="refresh" />Atualizar agora</button>
      </form>
      <div role="status" aria-live="polite">
        {!eligible ? <p className="sub">Digite pelo menos duas letras para consultar os preços publicados.</p>
          : waiting ? <p className="fresh"><i className="pulse" />Consultando os mercados…</p>
          : error || !checked.length ? <p className="note warn">{error || 'As fontes de preços estão indisponíveis. Tente atualizar novamente.'}</p>
          : <section className="card"><b>{results.length ? `${results.length} ${results.length === 1 ? 'opção encontrada' : 'opções encontradas'}` : `Nenhum preço publicado para “${term}”`}</b>
            <small>Consulta às {hhmm(checked.map(s => s.lastRunAt!).sort().at(-1))} · {checked.map(s => storeById(s.storeId).name).join(', ')}.</small>
            {!results.length && <small>As fontes consultadas cobrem parte dos produtos de cada loja.</small>}
          </section>}
      </div>
      {eligible && !waiting && !error && rs.syncs.filter(s => ctx.stores.find(store => store.id === s.storeId)?.automatic
        && (s.status === 'erro' || s.message?.startsWith('Consulta parcial'))).map(s =>
          <p key={s.storeId} className="note warn">{storeById(s.storeId).name} · {s.message}</p>)}
      {results.map(({product, reading: r}) => {
        const store = storeById(r.storeId);
        return <section className="card result" key={r.storeId + product.id}>
          <b>{product.name}</b>
          <div className="prow">
            <Badge store={store} small />
            <div><strong>{store.name}</strong>
              <small>{r.kind === 'clube' ? 'Preço de clube' : r.kind === 'normal' ? 'Preço normal' : r.kind === 'oferta' ? 'Oferta' : 'Preço publicado'}{r.validUntil && ` · até ${ddmm(r.validUntil)}`}</small>
              <SourceLink url={r.sourceUrl} label="Ver na fonte" />
            </div>
            <div className="right"><b className="price">{money(r.price!)}</b>
              {r.referencePrice && <small>De <s>{money(r.referencePrice)}</s></small>}
              {results.length > 1 && r.price === results[0].reading.price && <small>Menor preço encontrado</small>}
            </div>
          </div>
          <button type="button" className="btn" onClick={() => {actions.addProduct(list.id, product); setAdded(product.id);}}>
            <Icon name={added === product.id ? 'check' : 'plus'} />{added === product.id ? 'Adicionado' : 'Adicionar'} em {list.name}
          </button>
        </section>;
      })}
      <p className="fine">Preços em ordem crescente. O BH publica ofertas regionais. O Parreira Centro mostra os produtos compartilhados pelo app. <a className="source-link" href="#mercados">Ver cobertura dos mercados</a></p>
    </div>
  );
}
