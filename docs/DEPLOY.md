# Yayına alma (Vercel)

Uygulama Vercel'de yayınlanır. Görseller için tek bir sunucu fonksiyonu vardır (`api/images.ts`); Pexels anahtarı yalnızca Vercel'in ortam değişkenlerinde durur, koda ve repoya yazılmaz.

## 1. Pexels API anahtarı al (bir kez)

1. https://www.pexels.com/api/ adresine git, ücretsiz hesapla giriş yap.
2. "Your API Key" bölümünde kısa bir açıklama yaz (ör. "Kelime Atölyesi, kişisel kullanım") ve anahtarı oluştur.
3. Anahtarı bir yere kopyala. **Bu anahtarı kimseyle paylaşma, sohbete ya da koda yapıştırma.**

Ücretsiz sınır: saatte 200, ayda 20.000 istek. Aramalar Vercel'de 1 gün önbellekte tutulduğu ve seçilen fotoğraf telefonda saklandığı için kişisel kullanımda bu sınıra yaklaşılmaz.

## 2. Projeyi Vercel'e bağla (bir kez)

1. https://vercel.com adresinde GitHub hesabınla giriş yap.
2. **Add New… → Project** → `kelime-uygulamasi` reposunu seç → **Import**.
3. Ayarlar `vercel.json`'dan okunur (Framework: Vite, çıktı: `dist`). Hiçbir şeyi değiştirme.
4. **Environment Variables** bölümünde:
   - Name: `PEXELS_API_KEY`
   - Value: 1. adımdaki anahtar
   - Ortamlar: **Production** ve **Preview** ikisi de işaretli
5. **Deploy**'a bas. Birkaç dakika sonra `https://<proje-adı>.vercel.app` adresi hazır olur.

Anahtarı sonradan eklersen ya da değiştirirsen: **Deployments → son yayın → ⋯ → Redeploy**. Ortam değişkenleri yalnızca yeni yayında geçerli olur.

## 3. Hangi dal yayınlanır?

- Vercel, reponun ana dalını (`main`) **Production** olarak yayınlar.
- Diğer dallar (ör. `claude/...`) her gönderimde ayrı bir **Preview** adresi alır.
- Preview adresleri varsayılan olarak yalnızca Vercel'e giriş yapmış kişiye açılır (Deployment Protection). Telefonda denerken ya Vercel'e giriş yap ya da değişikliği `main`'e alıp Production adresini kullan.

Telefona ana ekrana eklenecek adres **Production** adresi olmalı: veriler adrese bağlıdır, Preview adresinde girilen ilerleme Production'da görünmez.

## 4. Yayından sonra hızlı kontrol

- `https://<adres>/api/images?q=kettle` açıldığında fotoğraf listesi (JSON) gelmeli.
  - `{"error":"not_configured"}` → anahtar eklenmemiş ya da eklendikten sonra yeniden yayınlanmamış.
  - `{"error":"upstream"}` → anahtar hatalı olabilir; Pexels panelinden kontrol et.
- Ardından `docs/DEVICE-TESTS.md` listesini telefonda uygula.

## Yayın ayarlarının özeti (`vercel.json`)

| Ne | Neden |
|---|---|
| `sw.js`, `/`, `index.html`, manifest: `no-cache` | Yeni sürüm yayınlanınca telefon bunu hemen fark eder; uygulama "Yenile" düğmesini gösterir. |
| `/assets/*`: 1 yıl, `immutable` | Dosya adları içerik özetli; değişince adı da değişir. |
| Content-Security-Policy | Yalnızca kendi dosyaları çalışır; dışarıya yalnızca `images.pexels.com`'a bağlanılır. |
| `nosniff`, `Referrer-Policy`, `Permissions-Policy` | Temel güvenlik başlıkları; kamera, mikrofon, konum kapalı. |

Aynı güvenlik başlıkları `npm run preview` ile yerel önizlemede de uygulanır, böylece bir sorun yayından önce görülür.

## Bilinen sınır

`/api/images` adresi herkese açıktır (giriş yok). Biri adresi bulup çok sayıda arama yaparsa Pexels'in saatlik sınırı dolabilir. Bu durumda uygulama "Görsel servisi şu an yoğun" der ve sade tasarımı gösterir; veri kaybı olmaz. Sorun olursa Vercel'in Firewall bölümünden `/api/images` için istek sınırı (rate limit) eklenebilir.
