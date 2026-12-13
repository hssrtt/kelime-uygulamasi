# Uygulama planı (onaylandı)

React + Vite + TypeScript ile çevrimdışı çalışan PWA. Veri IndexedDB'de. Burada kararlar ve iş sırası tutulur. Çalışma kuralları kökteki `CLAUDE.md` dosyasındadır.

## Alınan kararlar

| Konu | Karar |
|---|---|
| Kelime sayısı | 10 konu × 150 = 1500 kelime (B1 / B2 / C1 her biri ~500, konu başına ~50'şer). A2 yok. |
| Seviye testi | İlk açılışta yok; yeni kullanıcı B1'den başlar. Ayarlar'da isteğe bağlı. |
| Ad | Yalnızca ilk açılışta bir kez sorulur; giriş ekranı yok. |
| Puanlama | Doğru → Good, 1 harf hatalı yazım → Hard, yanlış / "I don't know" → Again. Kolay/Zor butonu yok. |
| Yeni kelime | Puansız tanıtım kartı, ardından çoktan seçmeli soru (ilk puanı bu verir). |
| Bilinmeyen kelimeler | Yanlış cevapla listeye girer; art arda 5 doğru cevapla çıkar (yanlış sayacı sıfırlar). |
| Modül içi dil | Alıştırma talimatları İngilizce, kabuk Türkçe. Tüm metinler `src/i18n/strings.ts`. |
| Yayın | Vercel. Görsel arama Vercel Function üzerinden (Pexels), anahtar ortam değişkeninde. |
| Kütüphaneler | vite-plugin-pwa, idb, @fontsource/figtree; geliştirme: vitest, jsdom, @testing-library/react, fake-indexeddb. |

## Adımlar

1. İskelet: Vite + React + TS strict, Vitest, renk tokenları, gömülü Figtree, metin dosyası, alt menü.
2. Veri dönüşümü: words.js → JSON, A2 çıkar, kalıcı kimlikler, doğrulama testi.
3. Alan mantığı: FSRS, günlük plan, alıştırma seçimi, yanlış şıklar, yazım toleransı, seri, bilinmeyen kelimeler.
4. IndexedDB katmanı: migration'lar, kayıt işlemleri, yedek (dosya) ve prototip yedeğinden içe aktarma.
5. Ses: kelime ve örnek cümle için hoparlör, ses seçimi, hız ayarı, ses yoksa uyarı.
6. Hafıza ve ana sayfa: tek seferlik karşılama, ilerleme özeti, yarıda kalan oturuma devam.
7. Çalışma ekranı: tanıtım kartı + 5 alıştırma, otomatik puanlama, oturum özeti.
8. Diğer ekranlar: kelimeler, istatistik, ayarlar, kelime testi, haftalık değerlendirme, bilinmeyen kelimeler.
9. PWA: manifest, service worker, ana ekrana ekleme ipucu, çevrimdışı test.
10. Kelime listesini 1500'e büyütme (partiler halinde, onaylı).
11. Duvar kağıdı: görsel arama fonksiyonu, canvas ile duvar kağıdı, kaydet/paylaş, Kestirmeler rehberi.
12. Yayın: Vercel ayarları, cihaz test listesi.
