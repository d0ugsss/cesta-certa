import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
import { POST as updatePrices } from './api/atualizar';

// O Vite puro serve a interface. Esta rota permite testar a consulta real sem configurar o banco.
const localPrices: Plugin = {
  name: 'consulta-local-de-precos',
  configureServer(server) {
    server.middlewares.use('/api/atualizar', async (req, res, next) => {
      if (req.method !== 'POST') { res.statusCode = 405; res.end(); return; }
      try {
        const request = new Request('http://localhost/api/atualizar', {
          method: 'POST', headers: { authorization: req.headers.authorization ?? '' },
        });
        const reply = await updatePrices(request);
        res.writeHead(reply.status, Object.fromEntries(reply.headers.entries()));
        res.end(await reply.text());
      } catch (err) { next(err); }
    });
  },
};

export default defineConfig({
  base: process.env.BASE_PATH ?? '/',
  plugins: [
    react(),
    localPrices,
    // NO_PWA=1 gera um build sem service worker (para prévias em páginas que não aceitam).
    !process.env.NO_PWA && VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icon.svg'],
      manifest: {
        name: 'Cesta Certa',
        short_name: 'Cesta Certa',
        description: 'Lista de compras da família com o mercado mais barato de Mateus Leme hoje.',
        lang: 'pt-BR',
        theme_color: '#1D6A46',
        background_color: '#F3F6F2',
        display: 'standalone',
        start_url: '.',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }
        ]
      }
    })
  ],
  test: { environment: 'node' }
});
