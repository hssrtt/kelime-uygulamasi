/// <reference types="vitest/config" />
import { defineConfig, loadEnv, type Connect, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
import { handleImages } from './api/images.ts';
import vercel from './vercel.json' with { type: 'json' };

/** Yayındaki güvenlik başlıkları (CSP vb.) yerel önizlemede de uygulanır: sorunlar yayından önce görülür. */
const siteHeaders = Object.fromEntries(
  (vercel.headers.find((h) => h.source === '/(.*)')?.headers ?? []).map((h) => [h.key, h.value]),
);

/**
 * Yerel geliştirmede /api/images isteklerini Vercel fonksiyonunun aynısıyla karşılar.
 * Anahtar .env dosyasından okunur (.env repoya girmez); yoksa fonksiyon "not_configured" döner.
 */
function localApi(apiKey: string | undefined): Plugin {
  const middleware: Connect.NextHandleFunction = (req, res) => {
    const request = new Request(new URL(req.url ?? '/', 'http://localhost'), { method: req.method });
    handleImages(request, { apiKey, fetchImpl: fetch })
      .then(async (response) => {
        res.statusCode = response.status;
        response.headers.forEach((value, key) => res.setHeader(key, value));
        res.end(Buffer.from(await response.arrayBuffer()));
      })
      .catch(() => {
        res.statusCode = 500;
        res.end();
      });
  };
  return {
    name: 'local-api',
    configureServer: (server) => void server.middlewares.use('/api/images', middleware),
    configurePreviewServer: (server) => void server.middlewares.use('/api/images', middleware),
  };
}

export default defineConfig(({ mode }) => ({
  preview: { headers: siteHeaders },
  plugins: [
    react(),
    localApi(loadEnv(mode, process.cwd(), '').PEXELS_API_KEY || undefined),
    VitePWA({
      // Yeni sürüm sessizce beklemeye alınır; kullanıcı "Yenile" deyince geçilir
      // (çalışma oturumunun ortasında sayfa kendiliğinden yenilenmesin).
      registerType: 'prompt',
      injectRegister: false,
      includeAssets: ['icons/apple-touch-icon-180.png', 'icons/icon.svg'],
      manifest: {
        id: '/',
        name: 'Kelime Atölyesi',
        short_name: 'Kelime',
        description: 'Her gün 15 dakikada İngilizce kelime dağarcığını büyüt.',
        lang: 'tr',
        dir: 'ltr',
        start_url: '/',
        scope: '/',
        display: 'standalone',
        orientation: 'portrait',
        background_color: '#F3F4F5',
        theme_color: '#0B7A7A',
        categories: ['education'],
        icons: [
          { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icons/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        // Uygulamanın tamamı (kod, kelime listesi, yazı tipi, ikonlar) önceden önbelleğe alınır:
        // bir kez açıldıktan sonra internetsiz sıfırdan açılabilir.
        globPatterns: ['**/*.{js,css,html,svg,png,woff2}'],
        navigateFallback: 'index.html',
        // Görsel arama sunucu fonksiyonu (11. adım) önbelleğe girmez.
        navigateFallbackDenylist: [/^\/api\//],
        cleanupOutdatedCaches: true,
      },
    }),
  ],
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./src/test/setup.ts'],
  },
}));
