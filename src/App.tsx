import { useEffect, useState } from 'react';
import { Home } from './screens/Home';
import { Lists } from './screens/Lists';
import { Compare } from './screens/Compare';
import { Search } from './screens/Search';
import { Offers } from './screens/Offers';
import { Markets } from './screens/Markets';
import { MarketMode } from './screens/MarketMode';
import { Login } from './screens/Login';
import { initRemote, newestSyncAt, refreshPrices, useRemote } from './state/remote';
import { STORES } from './data/stores';
import type { StoreId } from './core/types';
import { Icon, ago } from './ui';

const TABS = [
  { id: 'inicio', label: 'Início', icon: 'home' },
  { id: 'listas', label: 'Listas', icon: 'list' },
  { id: 'buscar', label: 'Buscar', icon: 'search' },
  { id: 'ofertas', label: 'Ofertas', icon: 'tag' },
  { id: 'mercados', label: 'Mercados', icon: 'store' },
] as const;

function useRoute(): string {
  const read = () => location.hash.replace(/^#/, '') || 'inicio';
  const [route, setRoute] = useState(read);
  useEffect(() => {
    const on = () => {
      setRoute(read());
      window.scrollTo(0, 0);
    };
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);
  return route;
}

/** Barra do topo, em todas as telas: quando os preços foram conferidos e o botão de atualizar. */
function TopBar() {
  const rs = useRemote();
  const newest = newestSyncAt(rs.syncs);
  const [msg, setMsg] = useState<string | null>(null);

  async function onRefresh() {
    if (rs.mode !== 'online' || rs.refreshing) return;
    setMsg(null);
    try {
      const r = await refreshPrices();
      if (r.skipped) setMsg('Os preços já tinham sido conferidos agora há pouco.');
    } catch {
      setMsg('Não consegui conferir agora. Tente de novo em instantes.');
    }
  }

  return (
    <header className="topbar">
      <div className="topbar-row">
        <span className="brand">Cesta Certa</span>
        <span className="status" role="status">
          {rs.refreshing ? 'Conferindo preços nos mercados…' : newest ? `Preços conferidos ${ago(newest)}` : 'Nenhum preço lido ainda'}
        </span>
        <button
          type="button"
          className={`refresh${rs.refreshing ? ' spinning' : ''}`}
          onClick={onRefresh}
          disabled={rs.mode !== 'online' || rs.refreshing}
          aria-label="Atualizar preços agora"
          title="Atualizar preços agora"
        >
          <Icon name="refresh" />
        </button>
      </div>
      {msg && <p className="topbar-msg">{msg}</p>}
    </header>
  );
}

export function App() {
  const route = useRoute();
  const rs = useRemote();
  useEffect(() => {
    void initRemote();
  }, []);
  const marketId = route.startsWith('no-mercado-') ? (route.slice('no-mercado-'.length) as StoreId) : null;
  const activeTab = route === 'comparar' || marketId ? 'listas' : route;

  if (rs.mode === 'checking') {
    return (
      <div className="app">
        <main>
          <p className="sub">Carregando…</p>
        </main>
      </div>
    );
  }
  if (rs.mode === 'login') {
    return (
      <div className="app">
        <main>
          <Login />
        </main>
      </div>
    );
  }

  let screen;
  if (marketId && STORES.some((s) => s.id === marketId)) screen = <MarketMode storeId={marketId} />;
  else if (route === 'listas') screen = <Lists />;
  else if (route === 'comparar') screen = <Compare />;
  else if (route === 'buscar') screen = <Search />;
  else if (route === 'ofertas') screen = <Offers />;
  else if (route === 'mercados') screen = <Markets />;
  else screen = <Home />;

  return (
    <div className="app">
      <TopBar />
      {rs.mode === 'local' && (
        <div className="offline" role="status">
          Sem conexão com o servidor. Os preços aparecem quando o app abrir em cesta-certa-mocha.vercel.app.
        </div>
      )}
      {rs.error && (
        <div className="offline" role="status">
          {rs.error}
        </div>
      )}
      <main>{screen}</main>
      <nav className="tabs" aria-label="Navegação">
        {TABS.map((t) => (
          <a key={t.id} href={`#${t.id}`} className={`tab${activeTab === t.id ? ' on' : ''}`} aria-current={activeTab === t.id ? 'page' : undefined}>
            <Icon name={t.icon} />
            {t.label}
          </a>
        ))}
      </nav>
    </div>
  );
}
