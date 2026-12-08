# Kullanım Notları (Feedback)

Prototipi kullanırken aldığım notlar. Claude Code bu dosyayı okuyup sonraki sürümü buna göre geliştirecek.

- **Proje:** Türkçe konuşanlar için mobil tarayıcıda çalışan İngilizce kelime öğrenme uygulaması
- **Değerlendirilen sürüm:** Aşama 1 prototipi (artifact)
- **Son güncelleme:** 2026-12-08

## Etiketler

- **[HATA]** Bir şey çalışmıyor
- **[DEĞİŞİKLİK]** Çalışıyor ama farklı olmalı
- **[İSTEK]** Yeni özellik
- **[İYİ]** Beğendiğim, korunması gereken şey

Önem: **(yüksek)** / **(orta)** / **(düşük)**

---

## 1. Korunacaklar [İYİ]

### 1.1 Uygulama renkleri
- **Not:** Renkler uygun, değiştirilmesin.
- **Kabul kriteri:** Yeni sürümde mevcut renk paleti aynen korunur.

### 1.2 Tek elle kullanım
- **Not:** Tek elle kullanım başarılı.
- **Kabul kriteri:** Butonların yeri ve boyutu, kaydırma hareketleri ve başparmakla erişilebilen yerleşim korunur. Yeni eklenen her ekran da tek elle kullanılabilir olmalı.

---

## 2. Hatalar [HATA]

### 2.1 Sesli telaffuz çalışmıyor (yüksek)
- **Not:** Sesli özellik çalışmıyor. Telaffuz mutlaka sesli olmalı.
- **Beklenen:** Her kelimede bir hoparlör butonu olur. Basınca kelime İngilizce okunur. Örnek cümle de ayrıca dinlenebilir.
- **Kabul kriteri:** Hem iPhone (Safari) hem Android (Chrome) üzerinde ses çıkar.
- **Teknik not:** Telefon tarayıcıları sesi ancak kullanıcı bir butona dokunduktan sonra çalar. Bazı cihazlarda İngilizce ses paketi varsayılan olarak yüklü gelmez. Ses yoksa kullanıcıya bunu bildiren bir uyarı gösterilmeli.
- **Karar:** Telaffuz için yalnızca **telefonun yerleşik İngilizce sesi** (Web Speech API) kullanılır. Dış bir sitedeki ses kayıtları kullanılmaz ve uygulama dış sözlük sitelerine bağlantı vermez.
- **Uygulama detayları:**
  - Cihazdaki İngilizce sesler arasından en doğal olanı otomatik seçilir (öncelik: en-US ya da en-GB).
  - Konuşma hızı öğrenmeye uygun, biraz yavaş ayarlanır. Ayarlar ekranında hız değiştirilebilir.
  - Hem kelime hem örnek cümle ayrı ayrı dinlenebilir.
  - Cihazda İngilizce ses yoksa kullanıcıya, telefon ayarlarından İngilizce ses paketinin nasıl indirileceğini anlatan kısa bir uyarı gösterilir.
  - Ses internet bağlantısı olmadan da çalışır.

---

## 3. Değişiklikler [DEĞİŞİKLİK]

### 3.1 "Kolay / Zor" seçeneği kalkmalı (yüksek)
- **Not:** Kolay-zor değerlendirme butonları kaldırılsın.
- **Kabul kriteri:** Çalışma ekranında kolay/zor butonları yer almaz.
- **Karar:** Algoritma, kullanıcının cevabının **doğru mu yanlış mı** olduğuna bakarak kendisi değerlendirir. Kullanıcıdan ayrıca bir değerlendirme istenmez.
  - Doğru cevap: kelimenin bir sonraki tekrarı daha ileri bir tarihe kayar.
  - Yanlış cevap: kelime kısa süre içinde tekrar gösterilir ve "bilinmeyen kelimeler" listesine girer. Bu liste duvar kağıdı özelliğinde (4.2) kullanılır.
- **Teknik not:** Bu yöntem, cevabı ölçülebilen alıştırmalarda çalışır: çoktan seçmeli, yazarak cevaplama, dinleyip yazma, boşluk doldurma. Kendi başına doğru/yanlış üretmeyen "kart çevirme" alıştırması bu yapıya uyarlanmalı ya da kaldırılmalı.

### 3.2 Seviye: B1'den başlasın, A2 kalksın (yüksek)
- **Not:** A2 seviyesi tamamen kaldırılsın. Uygulama B1 seviyesinden başlasın.
- **Kabul kriteri:** Kelime listesi B1, B2 ve C1 seviyelerinden oluşur. Yeni kullanıcı doğrudan B1 ile başlar. A2 kelimeleri listede yer almaz.

### 3.3 Kelime sayısı 3 katına çıksın (yüksek)
- **Not:** Mevcut kelime sayısı 3 katına çıkarılsın.
- **Kabul kriteri:** Toplam kelime sayısı prototipteki sayının en az 3 katı olur. Yeni kelimeler B1–C1 seviyelerine dağıtılır.
- **Teknik not:** Kelime listesi koddan ayrı bir veri dosyasında (örneğin JSON) tutulmalı. Böylece ileride liste koda dokunmadan büyütülebilir. Her kelimede PRD'deki tüm alanlar (anlam, örnek cümle, çeviri, telaffuz, seviye, etiket) dolu olmalı.

---

## 4. Yeni özellikler [İSTEK]

### 4.1 Hafıza: ilerleme kaydedilsin, tekrar giriş gerekmesin (yüksek)
- **Not:** Uygulamanın hafızası olmalı. Kullanıcı tekrar tekrar giriş yapmamalı, ilerleyişini kayıtlı olarak görmeli.
- **Kabul kriteri:**
  - Uygulama kapatılıp açıldığında öğrenilen kelimeler, tekrar takvimi ve istatistikler aynen durur.
  - Kullanıcıdan her açılışta giriş istenmez.
  - Ana sayfada ilerleme özeti görünür: öğrenilen kelime sayısı, seviye bazında ilerleme, seri gün sayısı.
- **Teknik not:** Aşama 2'de veri telefonda (IndexedDB) saklanır. Bu durumda giriş ekranına hiç gerek kalmaz. Farklı cihazlar arasında senkronizasyon istenirse bu Aşama 3'te kullanıcı hesabıyla eklenir. Hesap eklendiğinde de oturum açık kalmalı, kullanıcı tekrar tekrar giriş yapmamalı.

### 4.2 Kilit ekranı duvar kağıdı: bilinmeyen kelimeler görselle (orta)
- **Not:** Uygulama telefonun duvar kağıdını değiştirebilmeli. Kullanıcının bilmediği kelimeler, anımsatıcı görsellerle birlikte duvar kağıdı olarak kilit ekranına gelmeli.
- **Beklenen:** Uygulama, kullanıcının zorlandığı kelimelerden birini seçer. Kelime, Türkçe anlamı ve kelimeyi hatırlatan bir görsel, telefon ekranı boyutunda bir duvar kağıdı olarak hazırlanır.
- **Teknik kısıt (önemli):** Tarayıcıda çalışan bir web uygulaması güvenlik nedeniyle telefonun duvar kağıdını kendiliğinden **değiştiremez**. Bu ne iPhone'da ne Android'de mümkün. Bu nedenle özellik iki adımda planlanmalı:
  - **Aşama 2 (web uygulaması):** Uygulama duvar kağıdı görselini oluşturur ve "Duvar kağıdı olarak kaydet" butonu sunar. Kullanıcı görseli indirip kendisi duvar kağıdı yapar.
    - iPhone'da **Kestirmeler (Shortcuts)** uygulamasıyla bir otomasyon kurulursa, belirli bir saatte görsel otomatik indirilip duvar kağıdı yapılabilir. Uygulama bunun için sabit bir görsel adresi sağlamalı ve kurulum adımlarını anlatan bir yardım ekranı içermeli.
  - **Aşama 4 (mağaza uygulaması):** Uygulama Capacitor ile Android'e paketlendiğinde duvar kağıdı otomatik değiştirilebilir. iPhone'da bu özellik mağaza uygulamasında bile yalnızca Kestirmeler üzerinden mümkündür.
- **Kabul kriteri (Aşama 2 için):** Uygulama, bilinmeyen kelimelerden telefon ekranına uygun boyutta, okunaklı bir duvar kağıdı üretir. Kullanıcı tek dokunuşla bu görseli kaydedebilir.
- **Karar:** Anımsatıcı görseller ücretsiz ve kullanımı serbest görsel kütüphanelerinden (**Unsplash, Pexels, Pixabay**) alınır. Algoritma her kelime için en uygun görseli seçer. Google Görseller kullanılmaz.
- **Teknik not:** Bu kütüphanelerin resmi servisleri için ücretsiz bir API anahtarı alınması gerekir. Anahtar uygulamanın koduna açıkça yazılmamalı. Ayrıca kütüphanelerin kurallarına göre görselde fotoğrafçının adı küçük bir yazıyla belirtilmeli.
  - Algoritma kelimeyi ve örnek cümleyi arama terimi olarak kullanır, gelen sonuçlardan en uygununu seçer.
  - Seçilen görsel kelimeye kaydedilir, böylece her seferinde yeniden aranmaz.
  - Kullanıcı beğenmediği görseli "başka görsel" butonuyla değiştirebilir.
  - Somut olmayan kelimeler (örneğin "however", "although") için görsel yerine emoji ya da kelimeyi örnek cümle içinde gösteren sade bir tasarım kullanılır.

---

## 5. Öncelik sırası

1. Sesli telaffuzun düzeltilmesi (2.1)
2. Hafıza ve ilerlemenin kaydedilmesi (4.1)
3. Kolay/zor seçeneğinin kaldırılması (3.1)
4. B1'den başlama, A2'nin kaldırılması (3.2)
5. Kelime sayısının 3 katına çıkarılması (3.3)
6. Duvar kağıdı özelliği (4.2)

Renkler ve tek elle kullanım (bölüm 1) tüm değişikliklerde korunmalı.

---

## 6. Yeni notlar

Kullanmaya devam ederken yeni notları buraya ekle:

-
