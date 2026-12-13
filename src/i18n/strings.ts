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
  },
} as const;
