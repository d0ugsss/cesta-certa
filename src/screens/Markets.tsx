import { useState } from 'react';
import { isStoreUpdatedToday } from '../core/compare';
import { refreshPrices, useRemote, type RunSummary } from '../state/remote';
import { Badge, Icon, SourceLink, ago, usePriceCtx } from '../ui';

export function Markets() {
  const ctx = usePriceCtx();
  const rs = useRemote();
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<RunSummary | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  async function update() {
    setNotice(null);
    setResult(null);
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
        const sync = rs.syncs.find((x) => x.storeId === s.id);
        const ok = isStoreUpdatedToday(sync, ctx.today);
        const count = ctx.readings.filter((r) => r.storeId === s.id && r.found && sync?.lastRunAt && r.readAt === sync.lastRunAt).length;
        return (
          <section className="card conn" key={s.id}>
            <Badge store={s} />
            <div className="grow">
              <b>{s.name}</b>
              <small>{s.address}</small>
            </div>
            {s.description && <small className="desc">{s.description}</small>}
            <div className="conn-meta">
              <span>{s.channel}</span>
              <span className={`chip ${ok ? 'ok' : 'warn'}`}>{ok ? `${count} preços · ${ago(sync?.lastRunAt)}` : s.id === 'bh' ? 'sem preços hoje' : 'fora da comparação'}</span>
            </div>
            {sync?.message && (ok || sync.status === 'erro' && s.id === 'bh') && <small>{sync.message}</small>}
            {s.sourceUrl && <SourceLink url={s.sourceUrl} label={s.name === 'Parreira' ? 'Abrir Clube Parreira' : 'Consultar ofertas da loja'} />}
          </section>
        );
      })}

      <p className="note">Rena e ABC ficam em frente um do outro. Na comparação, os dois contam como uma parada só.</p>

      <button type="button" className="btn primary" onClick={update} disabled={busy || rs.refreshing}>
        <Icon name="refresh" /> {busy || rs.refreshing ? 'Conferindo preços…' : 'Atualizar preços agora'}
      </button>
      {result && (
        <p className="note" role="status">
          {result.stores.map((x) => `${ctx.stores.find((s) => s.id === x.storeId)?.name}: ${x.message}`).join(' ')}
        </p>
      )}
      {notice && (
        <p className="note warn" role="status">
          {notice}
        </p>
      )}
      <p className="fine">
        A busca e o botão de atualização consultam as fontes automáticas na hora. Cada mercado define quando publica novas ofertas.
      </p>
    </div>
  );
}
