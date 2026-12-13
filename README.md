# Kelime Atölyesi

Anadili Türkçe olan yetişkinler için, telefon tarayıcısında çalışan İngilizce kelime uygulaması (PWA, B1–C1). Veriler yalnızca cihazda (IndexedDB) saklanır; giriş yoktur, internet olmadan da çalışır.

## Geliştirme

```bash
npm ci
npm run dev          # yerel sunucu
npm test             # Vitest
npm run typecheck
npm run build && npm run test:offline   # gerçek tarayıcıda çevrimdışı kabul testi
```

Görsel aramayı yerelde denemek için `.env.example` dosyasını `.env` olarak kopyalayıp `PEXELS_API_KEY` değerini gir (`.env` repoya girmez).

## Belgeler

- `docs/PRD.md`, `docs/feedback.md`: ürün tanımı ve kararlar (çelişkide feedback geçerli)
- `docs/PLAN.md`: mimari ve adımlar
- `docs/DEPLOY.md`: Vercel'e yayın
- `docs/DEVICE-TESTS.md`: gerçek telefonda test listesi
