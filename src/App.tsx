import { useEffect, useState } from 'react';
import { Home } from './screens/Home';
import { Lists } from './screens/Lists';
import { Compare } from './screens/Compare';
import { Search } from './screens/Search';
import { Offers } from './screens/Offers';
import { Markets } from './screens/Markets';
import { MarketMode } from './screens/MarketMode';
import { STORES } from './data/stores';
import type { StoreId } from './core/types';
import { Icon } from './ui';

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

export function App() {
  const route = useRoute();
  const marketId = route.startsWith('no-mercado-') ? (route.slice('no-mercado-'.length) as StoreId) : null;
  const activeTab = route === 'comparar' || marketId ? 'listas' : route;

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
      <div className="demo" role="note">
        Preços de exemplo. Os preços reais entram quando os conectores dos mercados estiverem prontos.
      </div>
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
