import { useState } from 'react';
import { isStoreUpdatedToday } from '../core/compare';
import { Badge, Icon, hhmm, usePriceCtx } from '../ui';

export function Markets() {
  const ctx = usePriceCtx();
  const [notice, setNotice] = useState(false);

  return (
    <div className="screen">
      <header className="screen-head">
        <h1>Mercados</h1>
        <p className="sub">Mateus Leme · MG</p>
      </header>

      {ctx.stores.map((s) => {
        const sync = ctx.syncs.find((x) => x.storeId === s.id);
        const ok = isStoreUpdatedToday(sync, ctx.today);
        return (
          <section className="card conn" key={s.id}>
            <Badge store={s} />
            <div className="grow">
              <b>{s.name}</b>
              <small>{s.address}</small>
            </div>
            <div className="conn-meta">
              <span>
                {s.channel} · {sync?.account ?? 'sem conta'}
              </span>
              <span className={`chip ${ok ? 'ok' : 'warn'}`}>{ok ? `ok · ${hhmm(sync?.lastRunAt)}` : 'sem atualização'}</span>
            </div>
          </section>
        );
      })}

      <p className="note">Rena e ABC ficam em frente um do outro. Na comparação, os dois contam como uma parada só.</p>

      <p className="lock">
        <Icon name="lock" /> Quando os conectores existirem, as senhas ficam criptografadas e só o robô usa.
      </p>

      <button type="button" className="btn primary" onClick={() => setNotice(true)}>
        <Icon name="refresh" /> Atualizar preços agora
      </button>
      {notice && (
        <p className="note warn" role="status">
          Os conectores dos mercados ainda não foram feitos. Os preços que aparecem no app são de exemplo.
        </p>
      )}
    </div>
  );
}
