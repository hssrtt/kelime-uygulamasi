# CLAUDE.md — Kelime Atölyesi

Bu dosya, bu projede çalışırken her zaman uyulacak kuralları içerir.

## Proje

Anadili Türkçe olan yetişkinler için, telefon tarayıcısında çalışan bir İngilizce kelime öğrenme uygulaması (PWA). Seviye aralığı B1–C1.

## Önce oku

Her yeni işe başlamadan önce şu dosyaları oku:

- `docs/PRD.md`: ürün tanımı. Ne yapılacağının ana kaynağı.
- `docs/feedback.md`: prototip kullanımından gelen kararlar ve düzeltmeler. PRD ile çelişirse **feedback.md geçerlidir**.
- `docs/prototype.html` ve `docs/words.js`: çalışan prototip. Akış, tasarım ve algoritma için referans.

## Teknoloji

- React + Vite + TypeScript
- PWA: ana ekrana eklenebilir, çevrimdışı çalışır (service worker)
- Veri saklama: IndexedDB (cihazda). Giriş ekranı yok.
- Telaffuz: yalnızca tarayıcının yerleşik sesi (Web Speech API). Dış ses kaynağı kullanılmaz.
- Görseller: Unsplash, Pexels veya Pixabay API. Google Görseller ya da izinsiz kaynak kullanılmaz.
- Yayın: Vercel veya Netlify
- Yeni bir kütüphane eklemeden önce gerekçesini açıkla ve onay iste.

## Tasarım kuralları

- **Renkleri koru:** Prototipteki titanyum gri ve turkuaz palet aynen kalır (açık temada vurgu rengi `#0B7A7A`, koyu temada `#3CCFC4`). Yazı tipi Figtree.
- **Tek elle kullanım:** Ana işlemler ekranın altında, başparmak bölgesinde. Dokunma alanları en az 44px. İçerik genişliği en fazla 520px, tek sütun.
- Açık ve koyu tema desteklenir.
- Arayüz metinleri **Türkçe**, öğrenilen içerik İngilizce.

## Öğrenme mantığı

- Aralıklı tekrar için prototipteki FSRS algoritması temel alınır.
- **Kolay/Zor butonları yok.** Algoritma, cevabın doğru mu yanlış mı olduğuna bakarak kendisi değerlendirir.
- Yanlış cevaplanan kelimeler "bilinmeyen kelimeler" listesine girer. Duvar kağıdı özelliği bu listeyi kullanır.
- A2 seviyesi yok. Yeni kullanıcı B1'den başlar.

## Veri

- Kelime listesi koddan ayrı bir JSON dosyasında tutulur.
- Her kelimede şu alanlar dolu olmalı: kelime, kelime türü, IPA, Türkçe anlam, İngilizce tanım, örnek cümle, örnek cümlenin çevirisi, seviye, konu.
- Kullanıcı verisinin yapısı değişirse, mevcut veriyi kaybettirmeyen bir taşıma (migration) yazılır.

## Güvenlik

- API anahtarları koda ve repoya yazılmaz. `.env` dosyası `.gitignore` içinde olmalı.
- İstemcide açığa çıkması gereken bir anahtar varsa, önce bunu bildir ve sunucu tarafı bir çözüm öner.

## Çalışma şekli

1. Her işe **plan** ile başla. Planı onaylamadan kod yazma.
2. İşi küçük parçalara böl. Her parça tek başına çalışır ve test edilebilir olsun.
3. Algoritma ve veri işlemleri için test yaz (Vitest).
4. Her parça bitince değişikliği kısaca özetle ve anlamlı bir mesajla commit et.
5. Belirsiz bir nokta varsa tahmin etme, sor.
6. Telefonda gerçekten çalışmayacak bir özellik istenirse (örneğin tarayıcıdan duvar kağıdı değiştirme), bunu açıkça söyle ve uygulanabilir bir alternatif öner.

## Kod stili

- TypeScript strict modu açık.
- Bileşenler küçük ve tek amaçlı.
- Değişken ve fonksiyon adları İngilizce, kullanıcıya görünen metinler Türkçe.
- Kullanıcıya görünen tüm metinler tek bir dosyada toplanır (ileride çoklu dil desteği için).
