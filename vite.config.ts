/// <reference types="vitest/config" />
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  plugins: [
    react(),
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
});
