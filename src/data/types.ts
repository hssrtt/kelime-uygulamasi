export const LEVELS = ['B1', 'B2', 'C1'] as const;
export type Level = (typeof LEVELS)[number];

export interface Topic {
  id: string;
  /** Türkçe ad, arayüzde gösterilir. */
  tr: string;
  /** İngilizce ad. */
  en: string;
}

export interface Word {
  /** Kalıcı kimlik: "<konu>.<kelime>". İlerleme bu kimlikle saklanır; değiştirmeyin. */
  id: string;
  word: string;
  pos: string;
  ipa: string;
  /** Türkçe anlam (en fazla 2 anlam, virgülle ayrılmış). */
  tr: string;
  /** İngilizce tanım; kelimenin kendisini içermez. */
  definition: string;
  /** Örnek cümle; kelime tam olarak bir kez geçer. */
  example: string;
  example_tr: string;
  level: Level;
  topic: string;
}
