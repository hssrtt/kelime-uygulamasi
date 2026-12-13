/**
 * Ses seçimi (saf fonksiyonlar, test edilebilir).
 * Öncelik: en-GB / en-US, cihazda çalışan (çevrimdışı) ve doğal sesler.
 */

/** SpeechSynthesisVoice'un ihtiyaç duyulan alanları (testlerde sahte nesne verilebilir). */
export interface VoiceLike {
  name: string;
  lang: string;
  localService: boolean;
  default: boolean;
  voiceURI: string;
}

const normLang = (lang: string) => lang.replace('_', '-').toLowerCase();
export const isEnglish = (v: VoiceLike) => normLang(v.lang).startsWith('en');

/** macOS/iOS'taki eğlence amaçlı sesler; öğrenmeye uygun değil. */
const NOVELTY = /\b(albert|bad news|bahh|bells|boing|bubbles|cellos|good news|jester|organ|superstar|trinoids|whisper|wobble|zarvox|fred|junior|ralph|kathy|grandma|grandpa|rocko|shelley|flo|eddy|reed|sandy)\b/i;
const NATURAL = /(enhanced|premium|natural|neural|geliştirilmiş|siri|google)/i;

export function scoreVoice(v: VoiceLike): number {
  const lang = normLang(v.lang);
  let s = 0;
  if (lang === 'en-gb' || lang === 'en-us') s += 40;
  else if (lang.startsWith('en')) s += 20;
  else return -Infinity;
  if (lang === 'en-gb') s += 2; // PRD: İngiliz aksanı hafif öncelikli
  if (v.localService) s += 20; // internet olmadan çalışır
  if (NATURAL.test(v.name)) s += 15;
  if (NOVELTY.test(v.name)) s -= 60;
  if (v.default) s += 3;
  return s;
}

/** İngilizce sesleri en iyiden en kötüye sıralar. */
export function rankVoices<T extends VoiceLike>(voices: readonly T[]): T[] {
  return voices.filter(isEnglish).sort((a, b) => scoreVoice(b) - scoreVoice(a) || a.name.localeCompare(b.name));
}

/** Kullanıcının seçtiği ses hâlâ varsa onu, yoksa en iyi İngilizce sesi döner. */
export function chooseVoice<T extends VoiceLike>(voices: readonly T[], preferredURI: string | null): T | null {
  const ranked = rankVoices(voices);
  if (preferredURI) {
    const chosen = ranked.find((v) => v.voiceURI === preferredURI);
    if (chosen) return chosen;
  }
  return ranked[0] ?? null;
}

export type Platform = 'ios' | 'android' | 'other';

export function detectPlatform(ua: string, maxTouchPoints = 0): Platform {
  if (/android/i.test(ua)) return 'android';
  if (/iphone|ipad|ipod/i.test(ua) || (/macintosh/i.test(ua) && maxTouchPoints > 1)) return 'ios';
  return 'other';
}
