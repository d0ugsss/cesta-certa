import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  base: process.env.BASE_PATH ?? '/',
  plugins: [
    react(),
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
