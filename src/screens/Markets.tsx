import { useState } from 'react';
import { isStoreUpdatedToday } from '../core/compare';
import { refreshPrices, useRemote, type RunSummary } from '../state/remote';
import { Badge, Icon, hhmm, useIsExample, usePriceCtx } from '../ui';

export function Markets() {
  const ctx = usePriceCtx();
  const rs = useRemote();
  const example = useIsExample();
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<RunSummary | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  async function update() {
    setNotice(null);
    setResult(null);
    if (rs.mode !== 'online') {
      setNotice('Sem servidor nesta versão do app. Os preços que aparecem são de exemplo.');
      return;
    }
    setBusy(true);
    try {
      setResult(await refreshPrices());
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Não consegui atualizar agora.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="screen">
      <header className="screen-head">
        <h1>Mercados</h1>
        <p className="sub">Mateus Leme · MG</p>
      </header>

      {ctx.stores.map((s) => {
        const real = rs.mode === 'online' ? rs.syncs.find((x) => x.storeId === s.id) : undefined;
        const sync = example ? ctx.syncs.find((x) => x.storeId === s.id) : real;
        const ok = isStoreUpdatedToday(sync, ctx.today);
        return (
          <section className="card conn" key={s.id}>
            <Badge store={s} />
            <div className="grow">
              <b>{s.name}</b>
              <small>{s.address}</small>
            </div>
            <div className="conn-meta">
              <span>{s.channel}</span>
              <span className={`chip ${ok ? 'ok' : 'warn'}`}>{ok ? `ok · ${hhmm(sync?.lastRunAt)}` : 'sem atualização hoje'}</span>
            </div>
            {rs.mode === 'online' && real?.message && <small>Robô: {real.message}</small>}
          </section>
        );
      })}

      <p className="note">Rena e ABC ficam em frente um do outro. Na comparação, os dois contam como uma parada só.</p>

      <p className="lock">
        <Icon name="lock" /> Senhas das contas dos mercados ficam criptografadas e só o robô usa.
      </p>

      <button type="button" className="btn primary" onClick={update} disabled={busy || rs.refreshing}>
        <Icon name="refresh" /> {busy || rs.refreshing ? 'Conferindo preços…' : 'Atualizar preços agora'}
      </button>
      {result && (
        <p className="note" role="status">
          {result.skipped ??
            result.stores.map((x) => `${ctx.stores.find((s) => s.id === x.storeId)?.name}: ${x.message}`).join(' ')}
        </p>
      )}
      {notice && (
        <p className="note warn" role="status">
          {notice}
        </p>
      )}
      <p className="fine">
        O app confere os preços sozinho quando alguém abre, e a cada 10 minutos enquanto estiver aberto. Também confere todo dia às 6h.
      </p>
    </div>
  );
}
