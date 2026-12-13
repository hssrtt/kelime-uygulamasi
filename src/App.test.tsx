import 'fake-indexeddb/auto';
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import { App } from './App';
import { WORDS, getWord } from './data/words';
import { openAppDB } from './db/db';
import { resolveTheme } from './hooks/useTheme';

beforeAll(() => {
  window.matchMedia = ((query: string) => ({
    matches: false,
    media: query,
    addEventListener: () => {},
    removeEventListener: () => {},
  })) as unknown as typeof window.matchMedia;
  window.scrollTo = () => {};
});

let n = 0;
let unmounts: (() => void)[] = [];
afterEach(() => {
  unmounts.forEach((u) => u());
  unmounts = [];
});

function mount(dbName: string) {
  const r = render(<App openDB={() => openAppDB(dbName)} />);
  unmounts.push(r.unmount);
  return r;
}

/** Ekrandaki soruyu doğru cevaplar (alıştırma türü rastgele olduğundan türe göre davranır). */
function answerCorrectly() {
  const wordEl = document.querySelector('.word');
  const input = screen.queryByLabelText('Answer');
  if (input) {
    throw new Error('Yeni kelimede yazma alıştırması beklenmiyordu');
  }
  const w = getWord(findWordIdOnScreen(wordEl?.textContent ?? ''))!;
  const opts = document.querySelectorAll<HTMLButtonElement>('.opt');
  const right = [...opts].find((b) => b.textContent === w.tr || b.textContent === w.word);
  fireEvent.click(right!);
}

function findWordIdOnScreen(text: string): string {
  return WORDS.find((w) => w.word === text)!.id;
}

describe('uygulama akışı', () => {
  it('ilk açılışta adı sorar, sonraki açılışta sormaz (hafıza)', async () => {
    const name = `app-${++n}`;
    const first = mount(name);
    fireEvent.change(await screen.findByLabelText('Adın ne?'), { target: { value: 'Hasret' } });
    fireEvent.click(screen.getByRole('button', { name: 'Başla' }));
    expect(await screen.findByRole('heading', { name: 'Hasret' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Başla · 10 kart' })).toBeInTheDocument();
    first.unmount();

    mount(name);
    expect(await screen.findByRole('heading', { name: 'Hasret' })).toBeInTheDocument();
    expect(screen.queryByLabelText('Adın ne?')).toBeNull();
  });

  it('yeni kelime: tanıtım kartı → soru → otomatik puanlama; Kolay/Zor yok; çıkınca kaldığı yerden devam', async () => {
    const name = `app-${++n}`;
    mount(name);
    fireEvent.change(await screen.findByLabelText('Adın ne?'), { target: { value: 'Ece' } });
    fireEvent.click(screen.getByRole('button', { name: 'Başla' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Başla · 10 kart' }));

    // Tanıtım kartı: B1'den ilk kelime
    expect(screen.getByText('New word')).toBeInTheDocument();
    expect(document.querySelector('.tag')?.textContent).toMatch(/^B1/);
    fireEvent.click(screen.getByRole('button', { name: 'Got it' }));

    // Çoktan seçmeli soru
    expect(screen.getByText('What does this word mean?')).toBeInTheDocument();
    answerCorrectly();
    expect(screen.getByRole('status')).toHaveTextContent('Correct!');
    expect(screen.queryByRole('button', { name: /Easy|Hard|Kolay|Zor/ })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Next' }));
    expect(screen.getByText('1/10')).toBeInTheDocument();

    // İkinci kelimeyi yanlış cevapla → bilinmeyen kelimelere girer
    fireEvent.click(screen.getByRole('button', { name: 'Got it' }));
    const wrong = [...document.querySelectorAll<HTMLButtonElement>('.opt')].find(
      (b) => b.textContent !== getWord(findWordIdOnScreen(document.querySelector('.word')!.textContent!))!.tr,
    )!;
    fireEvent.click(wrong);
    expect(screen.getByRole('status')).toHaveTextContent('Not quite');
    fireEvent.click(screen.getByRole('button', { name: 'Next' }));

    fireEvent.click(screen.getByRole('button', { name: 'Exit' }));
    expect(await screen.findByRole('button', { name: 'Devam et · 9 kart kaldı' })).toBeInTheDocument();
    expect(screen.getByText('1 bilinmeyen kelime')).toBeInTheDocument();

    // Uygulama kapatılıp açılınca oturum ve ilerleme korunur
    unmounts.pop()!();
    mount(name);
    fireEvent.click(await screen.findByRole('button', { name: 'Devam et · 9 kart kaldı' }));
    expect(screen.getByText('1/10')).toBeInTheDocument();
  });

  it('oturum bitince özet ve seri gösterilir', async () => {
    const name = `app-${++n}`;
    mount(name);
    fireEvent.change(await screen.findByLabelText('Adın ne?'), { target: { value: 'Can' } });
    fireEvent.click(screen.getByRole('button', { name: 'Başla' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Başla · 10 kart' }));
    for (let i = 0; i < 10; i++) {
      fireEvent.click(screen.getByRole('button', { name: 'Got it' }));
      answerCorrectly();
      await act(async () => {
        fireEvent.click(screen.getByRole('button', { name: 'Next' }));
      });
    }
    expect(await screen.findByText('Günlük çalışma tamam')).toBeInTheDocument();
    expect(screen.getByText('Serin: 1 gün')).toBeInTheDocument();
    const tiles = within(document.querySelector('.grid2') as HTMLElement);
    expect(tiles.getByText('%100')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Ana sayfaya dön' }));
    await waitFor(() => expect(screen.getByText('Bugünlük hepsi bu. Harika gidiyorsun!')).toBeInTheDocument());
  });
});

describe('resolveTheme', () => {
  it('auto iken cihaz temasını izler, elle seçim önceliklidir', () => {
    expect(resolveTheme('auto', true)).toBe('dark');
    expect(resolveTheme('auto', false)).toBe('light');
    expect(resolveTheme('light', true)).toBe('light');
    expect(resolveTheme('dark', false)).toBe('dark');
  });
});
