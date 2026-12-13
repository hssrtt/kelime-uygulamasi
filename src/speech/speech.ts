/**
 * Telaffuz: yalnızca tarayıcının yerleşik sesi (Web Speech API).
 *
 * Prototipte sesin çalışmamasının nedenleri ve buradaki çözümler:
 * 1. iOS'ta ses listesi ilk anda boş gelir ve "voiceschanged" bazen hiç tetiklenmez
 *    → liste dolana kadar kısa aralıklarla yeniden sorulur.
 * 2. Ses bulunamayınca hoparlör butonu gizleniyordu → buton her zaman görünür;
 *    ses yoksa dokununca nasıl yükleneceği anlatılır.
 * 3. Mobil tarayıcılar dokunuş olmadan başlayan sesi engeller (dinleme alıştırmasındaki
 *    setTimeout) → ilk dokunuşta ses motoru "açılır" (unlock); ondan önce otomatik
 *    oynatma denenmez, büyük dinle butonu gösterilir.
 */
import { chooseVoice, rankVoices } from './voices';

export type SpeechStatus = 'unsupported' | 'loading' | 'ready' | 'no-english';

export interface SpeakOptions {
  voice: SpeechSynthesisVoice | null;
  rate: number;
}

export type SpeakResult = 'ok' | 'error' | 'unsupported';

const getSynth = (): SpeechSynthesis | null =>
  typeof window !== 'undefined' && 'speechSynthesis' in window ? window.speechSynthesis : null;

export const isSpeechSupported = () => getSynth() !== null && typeof SpeechSynthesisUtterance !== 'undefined';

/**
 * Ses listesini bekler. Liste dolunca ya da süre bitince döner.
 * Bazı tarayıcılarda liste hiç dolmaz; o zaman boş liste döner ve dil koduyla konuşulur.
 */
export function loadVoices(timeoutMs = 3000, pollMs = 250): Promise<SpeechSynthesisVoice[]> {
  const synth = getSynth();
  if (!synth) return Promise.resolve([]);
  return new Promise((resolve) => {
    const start = Date.now();
    let done = false;
    const finish = (vs: SpeechSynthesisVoice[]) => {
      if (done) return;
      done = true;
      synth.removeEventListener?.('voiceschanged', onChange);
      clearInterval(timer);
      resolve(vs);
    };
    const check = () => {
      const vs = synth.getVoices();
      if (vs.length) finish(vs);
      else if (Date.now() - start >= timeoutMs) finish([]);
    };
    const onChange = () => check();
    synth.addEventListener?.('voiceschanged', onChange);
    const timer = setInterval(check, pollMs);
    check();
  });
}

/** Ses listesi sonradan değişirse (ör. ses paketi indirildi) haber verir. */
export function onVoicesChanged(cb: () => void): () => void {
  const synth = getSynth();
  if (!synth?.addEventListener) return () => {};
  synth.addEventListener('voiceschanged', cb);
  return () => synth.removeEventListener('voiceschanged', cb);
}

let unlocked = false;
/** Ses motoru bir dokunuşla açıldı mı? Açılmadan otomatik oynatma denenmez. */
export const isSpeechUnlocked = () => unlocked;

/**
 * İlk dokunuşta sessiz bir konuşma başlatarak iOS'ta ses motorunu açar.
 * Sonraki otomatik oynatmalar (dinleme alıştırması) bu sayede çalışır.
 */
export function installUnlockOnFirstGesture(): () => void {
  const synth = getSynth();
  if (!synth || unlocked) return () => {};
  const handler = () => {
    if (unlocked) return;
    try {
      const u = new SpeechSynthesisUtterance(' ');
      u.volume = 0;
      synth.speak(u);
      unlocked = true;
    } catch {
      /* bir sonraki dokunuşta yeniden denenir */
    }
    if (unlocked) remove();
  };
  const remove = () => {
    window.removeEventListener('pointerdown', handler, true);
    window.removeEventListener('keydown', handler, true);
  };
  window.addEventListener('pointerdown', handler, true);
  window.addEventListener('keydown', handler, true);
  return remove;
}

/**
 * Metni seslendirir. Kullanıcı dokunuşu içinde, senkron çağrılmalıdır (iOS kuralı).
 * Ses nesnesi yoksa yine de İngilizce dil koduyla denenir; cihaz uygun sesi seçebilir.
 */
export function speak(text: string, { voice, rate }: SpeakOptions): Promise<SpeakResult> {
  const synth = getSynth();
  if (!synth || typeof SpeechSynthesisUtterance === 'undefined') return Promise.resolve('unsupported');
  return new Promise((resolve) => {
    try {
      synth.cancel();
      const u = new SpeechSynthesisUtterance(text);
      if (voice) u.voice = voice;
      u.lang = voice?.lang ?? 'en-GB';
      u.rate = rate;
      let settled = false;
      const done = (r: SpeakResult) => {
        if (!settled) {
          settled = true;
          resolve(r);
        }
      };
      u.onend = () => done('ok');
      u.onerror = (e) => done(e.error === 'interrupted' || e.error === 'canceled' ? 'ok' : 'error');
      // Bazı tarayıcılar hiçbir olay tetiklemez; uzun bir süre sonra başarılı sayılır.
      setTimeout(() => done('ok'), 15_000);
      synth.speak(u);
      unlocked = true;
      // Chrome bazen duraklatılmış kalır.
      if (synth.paused) synth.resume();
    } catch {
      resolve('error');
    }
  });
}

export function stopSpeaking() {
  getSynth()?.cancel();
}

export { chooseVoice, rankVoices };
