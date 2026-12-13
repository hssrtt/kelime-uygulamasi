/**
 * Kullanıcıya görünen tüm metinler burada toplanır.
 * Uygulama kabuğu Türkçe, öğrenme modüllerinin içi İngilizcedir (PRD 2).
 */
export const strings = {
  appName: 'Kelime Atölyesi',
  nav: {
    home: 'Ana sayfa',
    quiz: 'Test',
    words: 'Kelimeler',
    stats: 'İstatistik',
    settings: 'Ayarlar',
  },
  screens: {
    home: { title: 'Ana sayfa' },
    quiz: { title: 'Kelime testi' },
    words: { title: 'Kelimeler' },
    stats: { title: 'İstatistikler' },
    settings: { title: 'Ayarlar' },
  },
  common: {
    comingSoon: 'Bu ekran yapım aşamasında.',
    close: 'Kapat',
  },
  speech: {
    playWord: 'Kelimeyi dinle',
    playExample: 'Örnek cümleyi dinle',
    settingsTitle: 'Telaffuz',
    rate: 'Ses hızı',
    voice: 'Ses',
    voiceAuto: 'Otomatik (en uygun ses)',
    test: 'Sesi dene',
    testSentence: 'Good morning. Nice to meet you.',
    offline: 'çevrimdışı',
    online: 'internet gerekir',
    loading: 'Sesler yükleniyor…',
    unsupported: 'Bu tarayıcı sesli okumayı desteklemiyor. Telaffuz için IPA yazımını kullanabilirsin.',
    missingTitle: 'İngilizce ses bulunamadı',
    missingBody:
      'Telefonunda İngilizce bir okuma sesi yüklü değil ya da ses çalınamadı. Bir kez indirdikten sonra internet olmadan da çalışır.',
    failedBody: 'Ses çalınamadı. Telefonun sessizde olmadığından ve ses düzeyinin açık olduğundan emin ol.',
    howTo: 'Nasıl yüklerim?',
    iosTitle: 'iPhone',
    iosSteps: [
      'Ayarlar → Erişilebilirlik → Seslendirilen İçerik → Sesler bölümünü aç.',
      'İngilizce’yi seç ve “Daniel” ya da “Serena” gibi bir sesi indir (varsa “Geliştirilmiş” sürümünü seç).',
      'Kelime Atölyesi’ni kapatıp yeniden aç.',
      'Ses gelmiyorsa telefonun yanındaki sessiz anahtarını kontrol et.',
    ],
    androidTitle: 'Android',
    androidSteps: [
      'Ayarlar → Sistem (ya da Genel yönetim) → Diller ve giriş → Metin okuma çıkışı bölümünü aç.',
      'Tercih edilen motor olarak “Google Konuşma Hizmetleri”ni seç.',
      'Motorun ayarlarından “Ses verilerini yükle” → English (United Kingdom) ya da English (United States) paketini indir.',
      'Kelime Atölyesi’ni kapatıp yeniden aç.',
    ],
    pathNote: 'Menü adları telefon markasına göre biraz farklı olabilir.',
  },
} as const;
