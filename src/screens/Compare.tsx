import { useState } from 'react';
import { compareSingleStore, planSplit, singleStoreFullTotals } from '../core/compare';
import { actions, useAppState } from '../state/store';
import { Badge, Icon, MISSING_TEXT, PriceCell, hhmm, lastSync, money, planName, shortName, usePriceCtx } from '../ui';

export function Compare() {
  const st = useAppState();
  const ctx = usePriceCtx();
  const list = st.lists.find((l) => l.id === st.activeListId) ?? st.lists[0];
  const [mode, setMode] = useState<'one' | 'split'>('one');
  const single = compareSingleStore(list.items, ctx);
  const split = planSplit(list.items, ctx, st.stopThreshold);
  const best = split.best;
  const cheapestAlone = singleStoreFullTotals(list.items, ctx)[0];

  return (
    <div className="screen">
      <header className="screen-head with-back">
        <a className="back" href="#listas" aria-label="Voltar para a lista">
          <Icon name="back" />
        </a>
        <div>
          <h1>Onde comprar</h1>
          <p className="sub">
            {list.name}
            {lastSync(ctx) ? ` · preços lidos hoje às ${hhmm(lastSync(ctx))}` : ' · nenhum preço lido hoje'}
          </p>
        </div>
      </header>

      <div className="seg" role="group" aria-label="Modo de comparação">
        <button type="button" aria-pressed={mode === 'one'} onClick={() => setMode('one')}>
          Um mercado
        </button>
        <button type="button" aria-pressed={mode === 'split'} onClick={() => setMode('split')}>
          Dividir
        </button>
      </div>

      {single.inactiveStores.length > 0 && (
        <p className="note warn">
          Fora da comparação hoje: {single.inactiveStores.map((s) => s.name).join(', ')}. O robô não conseguiu ler os preços, e o app não usa preço de ontem.
        </p>
      )}

      {mode === 'one' ? (
        <>
          {single.commonItems.length > 0 ? (
            <p className="sub">Total dos {single.commonItems.length} itens que todos os mercados com preço hoje têm</p>
          ) : (
            <p className="note">
              Nenhum item da lista tem preço hoje em todos os mercados com fonte. Abaixo, item por item, o que cada mercado mostrou.
            </p>
          )}
          {single.commonItems.length > 0 && single.ranking.map((r, i) => (
            <section className={`card rank${i === 0 ? ' first' : ''}`} key={r.store.id}>
              <Badge store={r.store} />
              <div className="grow">
                <b>{r.store.name}</b>
                <small>
                  {single.commonItems.length} de {single.commonItems.length} itens
                </small>
              </div>
              <div className="right">
                <span className="price">{money(r.total)}</span>
                {i === 0 ? <span className="chip ok">{single.ranking.length === 1 ? 'único mercado com preço' : 'menor total'}</span> : <small>+ {money(r.diff)}</small>}
              </div>
            </section>
          ))}

          {single.apartItems.length > 0 && (
            <>
              <p className="sec">À parte: faltam em algum mercado hoje</p>
              <section className="card list">
                {single.apartItems.map(({ item, cells }) => (
                  <div className="apart" key={item.id}>
                    <b>
                      {item.name} <span className="qty">×{item.qty}</span>
                    </b>
                    <div className="apart-cells">
                      {ctx.stores.map((s) => (
                        <span key={s.id} className="apart-cell">
                          <Badge store={s} small />
                          <PriceCell cell={cells[s.id]} />
                        </span>
                      ))}
                    </div>
                  </div>
                ))}
              </section>
            </>
          )}
        </>
      ) : best ? (
        <>
          <section className="card rank first">
            <span className="badges">
              {best.stores.map((s) => (
                <Badge key={s.id} store={s} />
              ))}
            </span>
            <div className="grow">
              <b>{planName(best.stores)}</b>
              <small>
                {best.stops.length === 1 ? '1 parada' : `${best.stops.length} paradas`} · {best.assignment.length} itens
              </small>
            </div>
            <div className="right">
              <span className="price">{money(best.total)}</span>
              {cheapestAlone && cheapestAlone.total > best.total && (
                <span className="chip ok">− {money(cheapestAlone.total - best.total)}</span>
              )}
            </div>
          </section>
          {cheapestAlone && cheapestAlone.total > best.total && (
            <p className="sub">
              Comparado com tudo no {shortName(cheapestAlone.store)}, o mercado sozinho mais barato hoje ({money(cheapestAlone.total)}).
            </p>
          )}

          <section className="card list">
            {best.perStore.map((p) => (
              <div className="plan-row" key={p.store.id}>
                <Badge store={p.store} small />
                <span className="grow">
                  <b>{p.store.name}</b>
                  <small>{p.items} itens · {money(p.total)}</small>
                </span>
                <a className="btn small" href={`#no-mercado-${p.store.id}`}>
                  <Icon name="cart" /> Modo mercado
                </a>
              </div>
            ))}
          </section>

          <p className="note ok">
            {best.stops.length === 1 && best.stores.length > 1
              ? 'Rena e ABC ficam em frente um do outro: contam como uma parada só, então qualquer economia vale.'
              : best.stops.length > 1
                ? `Vale a pena: cada parada extra economiza mais que o seu limite de ${money(st.stopThreshold)}.`
                : 'Uma parada só é o melhor hoje.'}
          </p>

          {split.plans.length > 1 && (
            <>
              <p className="sec">Outras opções</p>
              <section className="card list">
                {split.plans.slice(1, 4).map((p) => (
                  <div className="row" key={p.stops.join('|')}>
                    <span className="badges">
                      {p.stores.map((s) => (
                        <Badge key={s.id} store={s} small />
                      ))}
                    </span>
                    <div className="grow">
                      <b>{planName(p.stores)}</b>
                      <small>{p.stops.length === 1 ? '1 parada' : `${p.stops.length} paradas`}</small>
                    </div>
                    <span className="price">{money(p.total)}</span>
                  </div>
                ))}
              </section>
            </>
          )}

          <div className="threshold">
            <label htmlFor="threshold">Uma parada extra precisa economizar pelo menos</label>
            <div className="money-input">
              <span>R$</span>
              <input
                id="threshold"
                type="number"
                min={0}
                step={1}
                inputMode="numeric"
                value={st.stopThreshold}
                onChange={(e) => actions.setThreshold(Number(e.target.value))}
              />
            </div>
          </div>

          {split.unavailable.length > 0 && (
            <p className="note warn">
              Sem preço hoje em nenhum mercado: {split.unavailable.map((i) => i.name).join(', ')}.
            </p>
          )}
        </>
      ) : (
        <p className="note">Nenhum plano possível com os preços de hoje.</p>
      )}

      <p className="fine">
        Item “{MISSING_TEXT['nao-encontrado']}” nunca recebe preço estimado. Todos os preços desta tela foram lidos hoje.
      </p>
    </div>
  );
}
