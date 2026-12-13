import { vi } from 'vitest';
import type { VoiceLike } from '../speech/voices';

export const voice = (name: string, lang: string, localService = true, isDefault = false): VoiceLike => ({
  name, lang, localService, default: isDefault, voiceURI: `${name}-${lang}`,
});

export interface FakeUtterance {
  text: string;
  voice: unknown;
  lang: string;
  rate: number;
  volume: number;
  onend: (() => void) | null;
  onerror: ((e: { error: string }) => void) | null;
}

/** window.speechSynthesis ve SpeechSynthesisUtterance için sahte uygulama. */
export function installFakeSpeech(initialVoices: VoiceLike[] = []) {
  let voices = initialVoices;
  const listeners = new Set<() => void>();
  const spoken: FakeUtterance[] = [];
  const synth = {
    paused: false,
    getVoices: vi.fn(() => voices),
    speak: vi.fn((u: FakeUtterance) => spoken.push(u)),
    cancel: vi.fn(),
    resume: vi.fn(),
    addEventListener: (_: string, cb: () => void) => listeners.add(cb),
    removeEventListener: (_: string, cb: () => void) => listeners.delete(cb),
  };
  class Utterance {
    voice: unknown = null;
    lang = '';
    rate = 1;
    volume = 1;
    onend: (() => void) | null = null;
    onerror: ((e: { error: string }) => void) | null = null;
    constructor(public text: string) {}
  }
  Object.defineProperty(window, 'speechSynthesis', { value: synth, configurable: true, writable: true });
  Object.defineProperty(globalThis, 'SpeechSynthesisUtterance', { value: Utterance, configurable: true, writable: true });
  return {
    synth,
    spoken,
    setVoices(vs: VoiceLike[]) {
      voices = vs;
      listeners.forEach((cb) => cb());
    },
    uninstall() {
      delete (window as unknown as Record<string, unknown>).speechSynthesis;
      delete (globalThis as unknown as Record<string, unknown>).SpeechSynthesisUtterance;
    },
  };
}
