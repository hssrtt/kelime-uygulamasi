# PRD — İngilizce Kelime Öğrenme Uygulaması

Nov 24, 2026 · @Hasret Kamsız

## Değerlendirme özeti

PRD sağlam bir temel. Ancak başarı ölçütü ile kelime havuzu birbiriyle çelişiyor. Çevrimdışı çalışma ile sesli telaffuz da artifact ortamında doğrulanması gereken iki risk taşıyor.

- **Başarı ölçütü gerçekçi değil:** Haftada 300 kelime, günde yaklaşık 43 yeni kelime demek. Bu, 15 dakikalık aralıklı tekrar ile mümkün değil. Ayrıca 500 kelimelik havuz 2 haftada bitmiş olur. Günde 10 yeni kelime (haftada 70) olarak düzeltildi.
- **Seviye tutarsızlığı:** 1. maddede A2–C1, 3. maddede A1–C1 yazıyordu. A2–C1 olarak birleştirildi.
- **Puanlama:** FSRS normalde 4 butonla çalışır. Sizin 3 butonunuz FSRS derecelerine eşlendi.
- **"Öğrenildi" tanımı eksikti:** Ölçülebilir bir tanım eklendi.
- **Veri kaybı riski:** Veriler yalnızca tarayıcıda tutulduğu için yedekleme (dışa/içe aktarma) eklendi.
- **Kelime listesi kaynağı:** Oxford 3000/5000 ve English Vocabulary Profile listeleri telif korumalıdır. Liste özgün üretilip seviyeler "yaklaşık" olarak işaretlenecek.
- **Eklenenler:** Alıştırma sırası, haftalık değerlendirmenin içeriği, yazım toleransı, seri (streak) ve günlük hedef.

## 1. Amaç ve hedef kullanıcı

Uygulama, anadili Türkçe olan yetişkinlerin B1–B2 ağırlıklı İngilizce kelime dağarığını telefondan, kısa günlük oturumlarla geliştirmesini sağlar.

- **Hedef kitle:** Anadili Türkçe olan yetişkinler.
- **Seviye aralığı:** A2–C1. Kelimelerin yaklaşık %60'ı B1–B2 seviyesinde; her seviyede yaklaşık 100 kelime var.
- **Günlük oturum:** Yaklaşık 15 dakika. Bu sürede önce vadesi gelen tekrarlar, sonra yeni kelimeler çalışılır.
- **Haftalık değerlendirme:** Yaklaşık 30 dakika. O hafta öğrenilen kelimelerden karışık bir test ve zorlanan kelimelerin tekrarından oluşur (ayrıntılar 6. bölümde).
- **Kullanım ortamı:** Mobil tarayıcı. İlk aşamada uygulama mağazasında yayınlanmayacak.

## 2. Arayüz dili

Uygulamanın kabuğu Türkçe, öğrenme modüllerinin içi İngilizcedir.

- **Türkçe:** Giriş ekranı, ana menü, istatistikler, ayarlar, hata ve bilgi mesajları.
- **İngilizce:** Modül içindeki talimatlar ve butonlar (örn. "Show answer", "Next", "Check").
- **Modül içindeki Türkçe metinler:** Alıştırmalarda Türkçe ipucu yalnızca yanlış cevaptan sonra görünür (kart çevirmede arka yüzde her zaman vardır). Kelimenin ve örnek cümlenin Türkçe çevirisi *italik* gösterilir.
- **Puanlama butonları:** İngilizce modül içinde olduğu için "Again / Hard / Easy" olarak gösterilir. Altında küçük italik Türkçe karşılığı yer alır (*Bilmiyorum / Zor / Kolay*).

## 3. Kelime kaynağı, seviyeler ve konu grupları

Kelime listesi Claude tarafından özgün olarak üretilecek. Toplam en fazla 500 kelime ve 10 konu grubu olacak.

- **Kaynak:** CEFR seviyeleri Oxford 3000/5000 ve English Vocabulary Profile gibi listeler referans alınarak **yaklaşık** atanır. Bu listeler telif korumalı olduğu için birebir kopyalanmaz.
- **Seviye dağılımı:** A2: 97 · B1: 153 · B2: 153 · C1: 97 (toplam 500; B1–B2 = %61). Her seviyede yaklaşık 100 kelime olduğu için 100 soruluk kelime testi tüm seviyelerde yapılabilir.
- **Konu başına:** 50 kelime (konu başına yaklaşık A2 10 · B1 15 · B2 15 · C1 10). Bir kelime yalnızca bir konuya atanır.
- **Kalite kontrolü:** Liste bir kez gözden geçirilir. Tekrar eden kelimeler, yanlış çeviriler ve hatalı seviyeler düzeltilir.
- **Veri biçimi:** Liste, uygulamayla birlikte yayınlanan ayrı bir dosyada (words.js) tutulur. Sayfa açılırken bu dosya da yüklenir.

| # | Konu grubu | Topic | Kelime |
| --- | --- | --- | --- |
| 1 | Günlük hayat | Daily life | \~50 |
| 2 | İş ve ofis | Work & office | \~50 |
| 3 | Seyahat | Travel | \~50 |
| 4 | Yemek ve mutfak | Food & cooking | \~50 |
| 5 | Sağlık ve vücut | Health & body | \~50 |
| 6 | Alışveriş ve para | Shopping & money | \~50 |
| 7 | Ev ve yaşam alanı | Home & living | \~50 |
| 8 | Eğitim ve öğrenme | Education & learning | \~50 |
| 9 | Teknoloji ve medya | Technology & media | \~50 |
| 10 | Duygular ve ilişkiler | Feelings & relationships | \~50 |

## 4. Kelime kartı veri yapısı

Her kelime kartı aşağıdaki alanları taşır. Telaffuz, IPA yazımı ile Web Speech API sesinin birlikte kullanımıyla verilir.

| Alan | Açıklama | Örnek |
| --- | --- | --- |
| `word` | İngilizce kelime | negotiate |
| `pos` | Sözcük türü | verb |
| `ipa` | IPA telaffuz yazımı | /nɪˈɡəʊʃieɪt/ |
| `tr` | Türkçe çeviri (en fazla 2 anlam) | müzakere etmek, pazarlık etmek |
| `definition` | İngilizce anlam (sade, kelimenin kendisini içermez) | to discuss something to reach an agreement |
| `example` | İngilizce örnek cümle | We need to negotiate a better price. |
| `example_tr` | Örnek cümlenin Türkçesi | Daha iyi bir fiyat için pazarlık etmemiz gerekiyor. |
| `level` | CEFR seviyesi (yaklaşık) | B2 |
| `topic` | Konu grubu | Work & office |

- **Sözcük türü eklendi:** "book" gibi hem isim hem fiil olan kelimelerde karışıklığı önler.
- **İngilizce anlam kuralı:** Tanım, kelimenin kendisini içermez. Aksi halde "anlamdan kelimeyi bulma" alıştırması cevabı ele verir.
- **Örnek cümle kuralı:** Kelime cümlede bir kez geçer. Bu, boşluk doldurma alıştırması için gereklidir.

## 5. Öğrenme yöntemi (FSRS)

Aralıklı tekrar için FSRS kullanılacak. FSRS, SM-2'ye göre aynı hatırlama oranını daha az tekrarla sağlar ve hazır açık kaynak JavaScript kütüphanesi vardır (ts-fsrs).

| Buton | Türkçe | FSRS derecesi | Sonuç |
| --- | --- | --- | --- |
| Again | *Bilmiyorum* | Again (1) | Kart aynı oturumda tekrar gelir |
| Hard | *Zor* | Hard (2) | Kısa aralık |
| Easy | *Kolay* | Good (3) | Normal aralık |

- **Eşleme notu:** "Kolay" butonu FSRS'nin "Good" derecesine eşlenir. FSRS'nin "Easy" derecesi aralığı çok uzattığı için 3 butonlu yapıda kullanılmaz.
- **Hedef hatırlama oranı:** %90 (ayarlardan %85–%95 arasında değiştirilebilir).
- **Günlük sıra:** Önce vadesi gelen tekrarlar, sonra yeni kelimeler.
- **Günlük yeni kelime:** Varsayılan 10 (ayarlardan 5–20). Tekrar sayısı çok artarsa o gün yeni kelime azaltılır. Böylece oturum 15 dakikayı aşmaz.
- **Otomatik puanlama:** Yazma ve dinleme alıştırmalarında yanlış cevap otomatik "Again" sayılır. Doğru cevapta kullanıcı Hard veya Easy seçer.

## 6. Alıştırma türleri

Alıştırmalar kolaydan zora sıralanır. Bir kelime ne kadar iyi biliniyorsa o kadar zor alıştırmayla sorulur.

1. **Kart çevirme (Flashcard):** Yeni kelimenin ilk gösterimi. Ön yüzde kelime ve ses, arka yüzde tüm bilgiler.
2. **Çoktan seçmeli (Multiple choice):** İngilizce kelime → 4 Türkçe seçenek. Yanlış seçenekler aynı seviye ve konudan seçilir.
3. **İngilizce anlamdan kelimeyi bulma (Definition match):** İngilizce tanım → 4 İngilizce kelime seçeneği.
4. **Cümlede boşluk doldurma (Fill in the blank):** Örnek cümle, kelime yerine boşluk. Türkçe cümle *italik* ipucu olarak yalnızca yanlış cevaptan sonra gösterilir.
5. **Yazarak cevaplama (Type the word):** Türkçe çeviri → kullanıcı İngilizcesini yazar.
6. **Dinleyip yazma (Listen & type):** Kelime seslendirilir → kullanıcı yazar.

- **Yazım toleransı:** Büyük/küçük harf ve baştaki/sondaki boşluklar dikkate alınmaz. 1 harflik hata "neredeyse doğru" sayılır ve doğru yazım gösterilir.
- **Haftalık değerlendirme (30 dk):** O hafta çalışılan kelimelerden karışık bir test (alıştırma 2–6), ardından en çok "Again" alınan kelimelerin tekrarı ve haftalık özet.

### Kelime testi

Kelime testi, öğrenme modülünden ayrı bir modüldür. Kullanıcının bir seviyedeki kelimeleri bilip bilmediğini çoktan seçmeli sorularla ölçer.

- **Ayarlar:** Seviye (A2, B1, B2, C1 veya Karışık) ve soru sayısı (50, 75 veya 100). Varsayılan seviye, seviye testinin sonucudur.
- **Soru biçimi:** İngilizce kelime, telaffuzu ve ses düğmesi; 4 Türkçe seçenek ve "I don't know". Yanlış seçenekler mümkünse aynı seviye ve sözcük türünden seçilir.
- **Test sırasında:** Doğru veya yanlış gösterilmez; cevaplanan soru hemen bir sonrakine geçer. Test yarıda bitirilirse o ana kadarki cevaplar değerlendirilir.
- **Sonuç ekranı:** Başarı yüzdesi, doğru sayısı ve süre. Her yanlış kelime için Türkçe karşılığı, kullanıcının verdiği cevap, İngilizce anlamı, örnek cümle ve *Türkçe çevirisi* gösterilir.
- **Sonrası:** "Yanlışları tekrar test et" (yalnızca yanlış kelimelerle yeni test) ve "Çalışma listeme ekle" (yanlış kelimeler aynı gün tekrar olarak gelir).
- **Kayıt:** Her testin tarihi, seviyesi, soru sayısı ve puanı saklanır (son 100 test). Tekrar testleri kayda geçmez.

## 7. Ekranlar

Uygulama 7 ana ekrandan oluşur. Öğrenme modülleri dışındaki tüm ekranlar Türkçedir.

| Ekran | İçerik |
| --- | --- |
| Giriş | İlk açılışta kullanıcı adı ve kısa seviye tespit testi (yaklaşık 20 soru, 3–4 dk; sonuca göre başlangıç seviyesi önerilir, kullanıcı değiştirebilir). Sonraki açılışlarda "Merhaba, \[ad\]" karşılaması |
| Ana sayfa | Bugünkü tekrar ve yeni kelime sayısı, "Başla" butonu, günlük seri (streak), haftalık değerlendirme hatırlatması |
| Çalışma | Alıştırma ekranı (İngilizce), ilerleme çubuğu, oturum sonu özeti |
| Kelime listesi | Tüm kelimeler; seviye, konu ve durum (yeni / öğreniliyor / öğrenildi) filtresi |
| İstatistikler | Günlük çalışma, başarı oranı, haftalık ve toplam kullanım süresi, öğrenilen kelime sayısı, seviye/konu başına ilerleme |
| Ayarlar | Günlük yeni kelime sayısı, hedef hatırlama oranı, karanlık/aydınlık mod, ses hızı, verileri dışa/içe aktar, sıfırla |
| Kelime testi | Seviye ve soru sayısı seçimi, test ekranı (İngilizce), sonuç ve yanlışların açıklaması, son testlerin puanları |

- **Başarı oranı tanımı:** "Again" dışındaki cevapların tüm cevaplara oranı.
- **Kullanım süresi:** Yalnızca sayfa ön plandayken sayılır. 2 dakika işlem yapılmazsa sayaç durur.

## 8. Teknik kısıtlar

Uygulama tek bir HTML sayfası olarak Claude artifact'ı şeklinde çalışır. Sunucu, hesap ve dış bağlantı yoktur.

- **Platform:** Yalnızca mobil tarayıcı (iOS Safari ve Android Chrome'un güncel sürümleri). Masaüstünde açılır ama tasarım telefona göredir.
- **Veri saklama:** Tüm ilerleme cihazdaki tarayıcı depolamasında (localStorage) tutulur. Veri başka cihaza taşınmaz.
- **Veri kaybı riski ve çözümü:** Tarayıcı verisi silinirse ilerleme kaybolur. iOS Safari, uzun süre ziyaret edilmeyen sitelerin verisini silebilir. Bu yüzden ayarlarda **JSON olarak dışa aktar / içe aktar** olacak ve haftalık değerlendirme sonunda yedek almayı hatırlatacak.
- **Çevrimdışı çalışma:** Sayfa bir kez açıldıktan sonra kelime listesi ve tüm mantık sayfanın içinde olduğu için internet olmadan çalışır. Sayfayı internetsiz **sıfırdan açabilmek** artifact ortamında garanti değildir; ilk prototipte test edilecek.
- **Telaffuz:** Tarayıcının yerleşik sesi (Web Speech API, `speechSynthesis`). Ses kalitesi ve çevrimdışı çalışması cihaza göre değişir. Uygulama önce İngiliz (en-GB) sesi arar, yoksa en-US kullanır; hiç İngilizce ses bulamazsa ses butonu gizlenir ve yalnızca IPA gösterilir. Bu durumda "dinleyip yazma" alıştırması devre dışı kalır.
- **Performans:** 500 kelimelik liste yaklaşık 150–200 KB tutar. Sayfa açılışı 2 saniyenin altında olmalı.

## 9. Tasarım

Tasarım sade, titanyum grisi zemin üzerine turkuaz vurgularla, tek elle kullanıma göre kurulur.

| Renk rolü | Aydınlık mod | Karanlık mod |
| --- | --- | --- |
| Arka plan | #F3F4F5 (açık titanyum) | #1C1F22 (koyu titanyum) |
| Kart / yüzey | #FFFFFF | #2A2E33 |
| İkincil metin, çizgiler | #6B7178 (titanyum) | #9AA1A8 |
| Ana vurgu (buton, ilerleme) | #0B7A7A (koyu turkuaz) | #3CCFC4 (açık turkuaz) |
| Ana metin | #1C1F22 | #ECEEF0 |

- **Renk notu:** Turkuaz, metin ve buton için yeterli kontrast (WCAG AA, en az 4,5:1) sağlayacak tonda seçildi. Parlak turkuaz (#40E0D0) beyaz zeminde okunmaz; yalnızca karanlık modda kullanılır.
- **Hata/doğru renkleri:** Doğru için turkuaz, yanlış için yumuşak bir mercan kırmızısı (#C9302C). Renk tek başına anlam taşımaz; ikon (✓ / ✗) da gösterilir.
- **Köşeler:** Butonlar ve kartlar 12–16 px yuvarlatılmış.
- **Tek elle kullanım:** Ana butonlar ekranın alt 1/3'ünde, en az 48 px yüksekliğinde. Puanlama butonları alt kenarda yan yana.
- **Tipografi:** Öğrenme modüllerindeki Türkçe metinler *italik*. Kelimenin kendisi büyük ve kalın (en az 28 px).
- **Tema seçimi:** Varsayılan olarak cihazın temasını izler; ayarlardan elle değiştirilebilir.
- **Motivasyon:** Kullanıcıya adıyla hitap, günlük seri, günlük hedef tamamlanınca kısa kutlama mesajı, haftalık özette "geçen haftaya göre" karşılaştırma.

## 10. Kapsam dışı

Bu aşamada uygulama tek kullanıcılı, ücretsiz ve hesapsızdır.

- **Kapsamda:** Yalnızca kullanıcı adı girilir. Uygulama kullanıcıya bu adla hitap eder ve tüm ilerleme bu adla cihazda kaydedilir.
- **Kapsam dışı:**
  - Ödeme, abonelik ve reklam
  - E-posta, şifre, hesap oluşturma
  - Cihazlar arası senkronizasyon ve bulut yedekleme
  - Aynı cihazda birden fazla kullanıcı profili
  - Kullanıcının kendi kelimesini eklemesi
  - Konuşma tanıma (kullanıcının telaffuzunu değerlendirme)
  - Bildirim (push) gönderme
  - Uygulama mağazasında yayın

## 11. Başarı ölçütleri

Ana hedef: haftada 70 yeni kelime ile tanışmak ve 500 kelimenin tamamını yaklaşık 8–10 haftada "öğrenildi" durumuna getirmek.

- **Neden 300 değil:** Haftada 300 kelime günde \~43 yeni kelime demek. Aralıklı tekrarda her yeni kelime sonraki günlerde 4–6 tekrar daha doğurur; 15 dakikalık oturumda bu yük taşınamaz. Ayrıca 500 kelimelik havuz 2 haftada tükenir.
- **"Öğrenildi" tanımı:** Kart en az 3 kez doğru cevaplanmış ve bir sonraki tekrarı en az 7 gün sonraya planlanmış.

| Ölçüt | Hedef |
| --- | --- |
| Yeni kelime / hafta | 70 (günde 10) |
| Günlük oturum süresi | \~15 dk |
| Haftada çalışılan gün | En az 5 |
| Tekrarlarda başarı oranı | %85–%90 |
| Haftalık değerlendirme | Haftada 1 kez, \~30 dk |
| 500 kelimenin tamamlanması | 8–10 hafta |

## 12. Alınan kararlar

Açık soruların tümü yanıtlandı; kararlar ilgili bölümlere işlendi.

| Konu | Karar |
| --- | --- |
| Başarı hedefi | Haftada 70 yeni kelime (günde 10) |
| Puanlama | 3 buton: Bilmiyorum / Zor / Kolay |
| Başlangıç seviyesi | Kısa seviye tespit testi |
| Konu grupları | Önerilen 10 konu |
| İngilizce aksan | İngiliz (en-GB) |
| Alıştırmalarda Türkçe ipucu | Yalnızca yanlış cevaptan sonra |
| Kelime testi | Seviyeye göre 50, 75 veya 100 soruluk çoktan seçmeli test; sonunda yanlışlar örnek cümleyle açıklanır |
| Seviye dağılımı | Her seviyede yaklaşık 100 kelime (A2 97 · B1 153 · B2 153 · C1 97) |
