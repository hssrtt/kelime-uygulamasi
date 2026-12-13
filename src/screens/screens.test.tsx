import { act, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { beforeAll, describe, expect, it } from 'vitest';
import { WORDS, getWord } from '../data/words';
import { openAppDB } from '../db/db';
import { loadUserData, saveCard, saveLog } from '../db/repository';
import { newCard } from '../domain/fsrs';
import { addDays, dayKey } from '../domain/time';
import { installBrowserStubs, mountApp, seed, uniqueDbName } from '../test/appHarness';

beforeAll(installBrowserStubs);

const tab = (name: string) => fireEvent.click(within(document.querySelector('nav')!).getByRole('button', { name }));
const currentWord = () => WORDS.find((w) => w.word === document.querySelector('.word')!.textContent)!;

describe('kelime testi', () => {
  it('cevaplar geri bildirimsiz ilerler; yarıda bitirilince sonuç, yanlışlar ve kayıt', async () => {
    const db = uniqueDbName();
    await seed(db);
    mountApp(db);
    await screen.findByRole('heading', { name: 'Hasret' });
    tab('Test');
    fireEvent.click(screen.getByRole('button', { name: 'C1' }));
    fireEvent.click(screen.getByRole('button', { name: 'Testi başlat · 50 soru' }));

    expect(screen.getByText('1/50')).toBeInTheDocument();
    const first = currentWord();
    const firstOpts = [...document.querySelectorAll('.opt')].map((b) => b.textContent);
    // Doğru cevap
    fireEvent.click(screen.getByRole('button', { name: first.tr }));
    expect(screen.getByText('2/50')).toBeInTheDocument();
    expect(screen.queryByRole('status')).toBeNull();
    expect(firstOpts).toHaveLength(5);
    // "I don't know"
    const second = currentWord();
    fireEvent.click(screen.getByRole('button', { name: "I don't know" }));

    fireEvent.click(screen.getByRole('button', { name: 'Exit' }));
    fireEvent.click(screen.getByRole('button', { name: 'Finish' }));
    expect(await screen.findByText('%50 · İyi gidiyorsun.')).toBeInTheDocument();
    expect(screen.getByText('Yanlış cevapların (1)')).toBeInTheDocument();
    expect(screen.getByText('✗ Senin cevabın: Bilmiyorum')).toBeInTheDocument();
    expect(screen.getByText(second.tr)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Çalışma listeme ekle' }));
    expect(screen.getByRole('button', { name: 'Listene eklendi' })).toBeDisabled();

    const conn = await openAppDB(db);
    const data = await loadUserData(conn);
    expect(data.tests).toEqual([expect.objectContaining({ level: 'C1', count: 2, correct: 1, score: 50 })]);
    expect(Object.keys(data.unknown)).toEqual([second.id]);
    expect(data.cards[second.id]).toBeDefined();
    conn.close();

    // Yanlışların tekrarı kayda geçmez
    fireEvent.click(screen.getByRole('button', { name: 'Yanlışları tekrar test et' }));
    expect(screen.getByText('1/1')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: second.tr }));
    expect(await screen.findByText(/Yanlışların tekrarı/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Bitir' }));
    expect(screen.getByText('Son testlerin')).toBeInTheDocument();
  });
});

describe('ayarlar', () => {
  it('ayarlar kaydedilir; sıfırlama karşılama ekranına döner', async () => {
    const db = uniqueDbName();
    await seed(db);
    const app = mountApp(db);
    await screen.findByRole('heading', { name: 'Hasret' });
    tab('Ayarlar');
    fireEvent.click(screen.getByRole('button', { name: 'Karanlık' }));
    expect(document.documentElement.dataset.mode).toBe('dark');
    fireEvent.change(screen.getByRole('slider', { name: 'Günlük yeni kelime' }), { target: { value: '15' } });
    fireEvent.click(screen.getByRole('button', { name: 'B2' }));
    await new Promise((r) => setTimeout(r, 50)); // eşzamansız kayıtlar bitsin
    app.unmount();

    mountApp(db);
    await screen.findByRole('heading', { name: 'Hasret' });
    expect(screen.getByRole('button', { name: 'Başla · 15 kart' })).toBeInTheDocument();
    tab('Ayarlar');
    expect(screen.getByRole('button', { name: 'B2' })).toHaveAttribute('aria-pressed', 'true');
    fireEvent.click(screen.getByRole('button', { name: 'Tüm verileri sıfırla' }));
    fireEvent.click(screen.getByRole('button', { name: 'Evet, sil' }));
    expect(await screen.findByLabelText('Adın ne?')).toBeInTheDocument();
  });

  it('seviye testi önerilen seviyeyi kaydeder', async () => {
    const db = uniqueDbName();
    await seed(db);
    mountApp(db);
    await screen.findByRole('heading', { name: 'Hasret' });
    tab('Ayarlar');
    fireEvent.click(screen.getByRole('button', { name: 'Seviye testini yap' }));
    fireEvent.click(screen.getByRole('button', { name: 'Teste başla' }));
    // B1 ve B2'yi doğru, C1'i "I don't know" ile cevapla
    for (let i = 0; i < 15; i++) {
      const w = currentWord();
      if (w.level === 'C1') fireEvent.click(screen.getByRole('button', { name: "I don't know" }));
      else fireEvent.click(screen.getByRole('button', { name: w.tr }));
    }
    expect(screen.getByRole('heading', { name: 'Önerilen seviye: C1' })).toBeInTheDocument();
    // C1 geçilemedi, ama "hepsi geçildi" değil: geçilemeyen ilk seviye C1
    fireEvent.click(screen.getByRole('button', { name: 'Kaydet' }));
    expect(screen.getByRole('button', { name: 'C1' })).toHaveAttribute('aria-pressed', 'true');
  });
});

describe('kelimeler ve istatistik', () => {
  it('arama ve filtre çalışır, satır açılınca ayrıntı görünür', async () => {
    const db = uniqueDbName();
    await seed(db);
    mountApp(db);
    await screen.findByRole('heading', { name: 'Hasret' });
    tab('Kelimeler');
    expect(screen.getByText(`${WORDS.length} kelime`)).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText(/Kelime ara/), { target: { value: 'teslim' } });
    const w = getWord('work.deadline')!;
    fireEvent.click(screen.getByRole('button', { name: new RegExp(`^${w.word}`) }));
    expect(screen.getByText(w.definition)).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText('Durum'), { target: { value: 'learned' } });
    expect(screen.getByText('Bu filtreyle eşleşen kelime yok.')).toBeInTheDocument();
  });

  it('istatistikler günlükten hesaplanır', async () => {
    const db = uniqueDbName();
    await seed(db, {}, async (conn) => {
      await saveLog(conn, dayKey(Date.now()), { secs: 600, answers: 20, correct: 15, newStarted: 5 });
    });
    mountApp(db);
    await screen.findByRole('heading', { name: 'Hasret' });
    tab('İstatistik');
    const tiles = screen.getAllByText('10 dk');
    expect(tiles.length).toBeGreaterThanOrEqual(3);
    expect(screen.getAllByText('%75')).toHaveLength(2);
    expect(screen.getByText('Konulara göre')).toBeInTheDocument();
  });
});

describe('haftalık değerlendirme ve bilinmeyen kelimeler', () => {
  it('zamanı gelince ana sayfada çıkar; FSRS’ye dokunmadan bilinmeyenleri günceller ve özet gösterir', async () => {
    const db = uniqueDbName();
    const ids = WORDS.slice(0, 6).map((w) => w.id);
    const card = { ...newCard(), reps: 2, ok: 2, ivl: 3, last: Date.now() - 86_400_000, due: Date.now() + 5 * 86_400_000 };
    await seed(db, {}, async (conn) => {
      for (const id of ids) await saveCard(conn, id, card);
      await saveLog(conn, dayKey(addDays(Date.now(), -8)), { secs: 300, answers: 10, correct: 9, newStarted: 6 });
    });
    mountApp(db);
    fireEvent.click(await screen.findByRole('button', { name: 'Değerlendirmeyi başlat' }));
    expect(screen.getByText('0/6')).toBeInTheDocument();

    for (let i = 0; i < 6; i++) {
      expect(screen.queryByText('New word')).toBeNull();
      // Her soruyu yanlış cevapla: türe göre
      const input = screen.queryByLabelText('Answer');
      if (input) {
        fireEvent.change(input, { target: { value: 'zzzz' } });
        fireEvent.submit(input.closest('form')!);
      } else {
        fireEvent.click(screen.getByRole('button', { name: "I don't know" }));
      }
      await act(async () => fireEvent.click(screen.getByRole('button', { name: 'Next' })));
    }
    expect(await screen.findByText('Haftalık değerlendirme')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: '%0 başarı, Hasret' })).toBeInTheDocument();
    expect(screen.getByText('Üzerinde durman gereken kelimeler').parentElement!.querySelectorAll('b')).toHaveLength(6);

    const conn = await openAppDB(db);
    const data = await loadUserData(conn);
    expect(data.weekly).toHaveLength(1);
    expect(Object.keys(data.unknown).sort()).toEqual([...ids].sort());
    for (const id of ids) expect(data.cards[id]).toEqual(card); // FSRS değişmedi
    conn.close();

    fireEvent.click(screen.getByRole('button', { name: 'Ana sayfaya dön' }));
    expect(screen.queryByRole('button', { name: 'Değerlendirmeyi başlat' })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: '6 bilinmeyen kelime' }));
    expect(screen.getByRole('heading', { name: 'Bilinmeyen kelimeler' })).toBeInTheDocument();
    expect(screen.getAllByText('0/5 doğru')).toHaveLength(6);
  });
});

describe('geri tuşu', () => {
  it('çalışma ekranında geri tuşu ana sayfaya döner ve oturum devam ettirilebilir', async () => {
    const db = uniqueDbName();
    await seed(db);
    mountApp(db);
    fireEvent.click(await screen.findByRole('button', { name: 'Başla · 10 kart' }));
    expect(screen.getByText('New word')).toBeInTheDocument();
    await act(async () => {
      window.dispatchEvent(new PopStateEvent('popstate'));
    });
    await waitFor(() => expect(screen.getByRole('button', { name: /Devam et/ })).toBeInTheDocument());
  });
});

describe('ana ekrana ekle ipucu', () => {
  it('iPhone’da Safari talimatı gösterilir, "Gösterme" ile kalıcı olarak kapanır', async () => {
    const ua = Object.getOwnPropertyDescriptor(Navigator.prototype, 'userAgent')!;
    Object.defineProperty(navigator, 'userAgent', { value: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)', configurable: true });
    try {
      const db = uniqueDbName();
      await seed(db);
      const app = mountApp(db);
      expect(await screen.findByText('Uygulamayı ana ekrana ekle')).toBeInTheDocument();
      expect(screen.getByText(/Ana Ekrana Ekle/)).toBeInTheDocument();
      fireEvent.click(screen.getByRole('button', { name: 'Gösterme' }));
      expect(screen.queryByText('Uygulamayı ana ekrana ekle')).toBeNull();
      await new Promise((r) => setTimeout(r, 50));
      app.unmount();
      mountApp(db);
      await screen.findByRole('heading', { name: 'Hasret' });
      expect(screen.queryByText('Uygulamayı ana ekrana ekle')).toBeNull();
    } finally {
      Object.defineProperty(navigator, 'userAgent', ua);
      delete (navigator as unknown as Record<string, unknown>).userAgent;
    }
  });

  it('masaüstü tarayıcıda (yükleme isteği yokken) gösterilmez', async () => {
    const db = uniqueDbName();
    await seed(db);
    mountApp(db);
    await screen.findByRole('heading', { name: 'Hasret' });
    expect(screen.queryByText('Uygulamayı ana ekrana ekle')).toBeNull();
  });
});
