# Gerçek cihaz test listesi

Otomatik testler (Vitest, `npm run test:offline`) bilgisayardaki tarayıcıda çalışır. Aşağıdakiler yalnızca gerçek telefonda görülebilir. Her maddeyi **iPhone (Safari)** ve **Android (Chrome)** üzerinde dene; sorun olursa maddenin numarasını, telefon modelini ve sistem sürümünü not et.

Hazırlık: `docs/DEPLOY.md`'deki adımlar tamamlanmış ve Production adresi açılıyor olmalı.

## A. Kurulum ve açılış

1. [ ] Adresi tarayıcıda aç; ad ekranı gelir, ad girilince ana sayfa açılır.
2. [ ] **iPhone:** "Ana ekrana ekle" ipucu görünür. Paylaş → Ana Ekrana Ekle ile eklenir; ikon ve "Kelime" adı doğru.
3. [ ] **Android:** "Ana ekrana ekle" düğmesi tek dokunuşla kurar; ikon doğru (yuvarlak/kare maskede kesilmiyor).
4. [ ] Ana ekrandan açınca adres çubuğu yok, üstteki saat/çentik ve alttaki çizgi (home indicator) içeriğin üstüne binmiyor.
5. [ ] Uygulamayı tamamen kapatıp yeniden aç: ad tekrar sorulmuyor, ilerleme duruyor.

## B. Çevrimdışı

6. [ ] Uygulamayı bir kez internetle aç, sonra **uçak modunu aç**.
7. [ ] Uygulamayı tamamen kapatıp ana ekrandan yeniden aç: açılıyor, yazı tipi Figtree.
8. [ ] Çevrimdışıyken bir çalışma oturumu bitir; internet gelince ve uygulama yeniden açılınca ilerleme kaybolmamış.
9. [ ] Duvar kağıdı ekranı çevrimdışı: daha önce seçilmiş fotoğraflar görünüyor; yeni kelimede "İnternet bağlantısı yok" ve sade tasarım.

## C. Güncelleme

10. [ ] Yeni bir sürüm yayınlandıktan sonra uygulamayı aç: "Yeni sürüm hazır · Yenile" görünür.
11. [ ] Çalışma ortasında sayfa kendiliğinden yenilenmiyor; "Yenile"ye basınca yeni sürüm açılıyor, ilerleme duruyor.

## D. Öğrenme akışı

12. [ ] Günlük çalışma: yeni kelime kartı → soru → doğru/yanlış geri bildirimi. **Kolay/Zor düğmesi yok.**
13. [ ] Yazmalı sorularda klavye açılınca giriş alanı ve "Check" düğmesi klavyenin altında kalmıyor.
14. [ ] Klavyenin otomatik düzeltmesi/büyük harfi cevabı bozmuyor.
15. [ ] Yanlış cevaplanan kelime "Bilinmeyen kelimeler" listesinde; art arda 5 doğruyla listeden çıkıyor.
16. [ ] Kelime testi (50/75/100) ve "I don't know" seçeneği çalışıyor; yarıda bırakılınca sonuç geliyor.
17. [ ] Haftalık değerlendirme zamanı gelince ana sayfada görünüyor.
18. [ ] **Android:** Çalışma ekranındayken sistemin geri tuşu ana sayfaya döner, uygulamayı kapatmaz.

## E. Telaffuz

19. [ ] Kelime ve örnek cümle dinletme düğmeleri İngilizce ses çalıyor.
20. [ ] Telefon sessizdeyken (iPhone yan anahtar) ne olduğu: ses gelmiyorsa uyarı anlaşılır mı?
21. [ ] Ayarlar → Telaffuz: ses listesi doluyor, hız değişikliği duyuluyor; çevrimdışı sesler "çevrimdışı" diye işaretli.

## F. Duvar kağıdı

22. [ ] Ana sayfadan ve Bilinmeyen kelimeler ekranından açılıyor; liste boşken Türkçe + İngilizce mesaj.
23. [ ] İsim kelimesinde fotoğraf geliyor; fotoğrafçı adı ve "Pexels’ta gör" bağlantısı görünüyor.
24. [ ] "Başka görsel" farklı fotoğraf getiriyor; uygulama kapatılıp açılınca son seçilen fotoğraf duruyor.
25. [ ] "Sade" ve "Fotoğraflı" arasında geçiş; seçim kelime başına hatırlanıyor.
26. [ ] "Kaydet / Paylaş" paylaşım menüsünü açıyor (iPhone: "Görüntüyü Kaydet"; Android: kaydet/paylaş seçenekleri).
27. [ ] Kaydedilen görsel kilit ekranına konunca saat, kelimenin üstüne binmiyor; alt kısımdaki fener/kamera düğmeleri yazıyı örtmüyor.
28. [ ] **iPhone:** Rehberdeki "Kelimeyi duvar kağıdı yap" kestirmesi kuruldu; paylaşım menüsünden seçilince görsel "Kelime Atölyesi" albümüne kaydedilip kilit ekranına konuyor. (Menü adları farklıysa not et.)
29. [ ] **iPhone:** Sabah otomasyonu belirlenen saatte albümden rastgele bir görseli kilit ekranına koyuyor.
30. [ ] **Android:** Görsel galeriden kilit ekranı olarak ayarlanabiliyor.

## G. Görünüm ve kullanım

31. [ ] Aydınlık ve karanlık tema (Ayarlar → Tema ve telefonun kendi teması) okunaklı; vurgu rengi turkuaz.
32. [ ] Ana düğmelere tek elle, başparmakla ulaşılabiliyor; hiçbir düğme küçük ya da üst üste değil.
33. [ ] Küçük ekranda (ör. iPhone SE) duvar kağıdı önizlemesi ve alt düğmeler birbirini örtmüyor.
34. [ ] Telefonun yazı boyutu büyütülünce (Erişilebilirlik) metin taşmıyor.

## H. Veri güvenliği

35. [ ] Ayarlar → "Yedeği indir" dosyayı Dosyalar/Drive'a kaydediyor.
36. [ ] "Tüm verileri sıfırla"dan sonra "Yedekten geri yükle" ile ilerleme geri geliyor.
37. [ ] **iPhone:** Uygulama birkaç gün açılmadan bekletildiğinde ilerleme duruyor (Safari, ana ekrana eklenmemiş sitelerin verisini 7 gün sonra silebilir; ana ekrana eklenmiş uygulamada bu olmamalı).
