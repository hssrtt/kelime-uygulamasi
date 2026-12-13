import { act, fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { WORDS } from '../data/words';
import { openAppDB } from '../db/db';
import { applyUnknownUpdate } from '../db/repository';
import { loadVisual } from '../images/wordVisuals';
import { installBrowserStubs, mountApp, seed, uniqueDbName } from '../test/appHarness';

/** jsdom'da tuval yok: çizim çağrılarını yutan sahte bir bağlam. */
function installFakeCanvas() {
  const ctx = new Proxy(
    {
      measureText: (text: string) => ({ width: text.length * 20 }),
      createLinearGradient: () => ({ addColorStop: () => {} }),
    } as Record<string, unknown>,
    { get: (target, key) => (key in target ? target[key as string] : () => {}), set: () => true },
  );
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(ctx as unknown as CanvasRenderingContext2D);
  vi.spyOn(HTMLCanvasElement.prototype, 'toBlob').mockImplementation(function (cb: BlobCallback, type?: string) {
    cb(new Blob(['x'], { type: type ?? 'image/png' }));
  });
}

beforeAll(() => {
  installBrowserStubs();
});
afterEach(() => vi.restoreAllMocks());

const verb = WORDS.find((w) => w.pos === 'verb')!;
const adjective = WORDS.find((w) => w.pos === 'adjective')!;

async function seedUnknown(db: string, ids: string[]) {
  await seed(db, {}, async (conn) => {
    for (const [i, wordId] of ids.entries()) {
      // İlk kelime en çok yanlış yapılan olsun: sıralama sabit.
      await applyUnknownUpdate(conn, {
        kind: 'put',
        entry: { wordId, addedAt: 1, wrongCount: ids.length - i, correctStreak: 0, lastWrongAt: 1 },
      });
    }
  });
}

describe('duvar kağıdı', () => {
  it('liste boşken Türkçe ve İngilizce mesaj gösterilir', async () => {
    const db = uniqueDbName();
    await seed(db);
    mountApp(db);
    fireEvent.click(await screen.findByRole('button', { name: 'Duvar kağıdı yap' }));
    expect(screen.getByText('Henüz bilinmeyen kelime yok')).toBeInTheDocument();
    expect(screen.getByText('No unknown words yet')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Geri' }));
    expect(await screen.findByRole('heading', { name: 'Hasret' })).toBeInTheDocument();
  });

  it('bilinmeyenlerden açılır; sade tasarım, kelime değiştirme, tasarım seçimi ve kaydetme', async () => {
    installFakeCanvas();
    const fetchMock = vi.fn(async () => new Response(JSON.stringify({ error: 'not_configured' }), { status: 503 }));
    vi.stubGlobal('fetch', fetchMock);
    URL.createObjectURL = () => 'blob:x';
    URL.revokeObjectURL = () => {};

    const db = uniqueDbName();
    await seedUnknown(db, [verb.id, adjective.id]);
    mountApp(db);
    fireEvent.click(await screen.findByRole('button', { name: '2 bilinmeyen kelime' }));
    fireEvent.click(screen.getByRole('button', { name: 'Duvar kağıdı yap' }));

    expect(screen.getByRole('heading', { name: 'Duvar kağıdı' })).toBeInTheDocument();
    expect(screen.getByText('1/2')).toBeInTheDocument();
    // Fiil: varsayılan sade tasarım, fotoğraf aranmaz.
    expect(await screen.findByRole('img', { name: `${verb.word} için duvar kağıdı önizlemesi` })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Sade' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('button', { name: 'Başka görsel' })).toBeDisabled();
    expect(fetchMock).not.toHaveBeenCalled();

    // Kaydet: dosya hazır olunca etkin; paylaşım yoksa indirilir.
    const save = screen.getByRole('button', { name: 'Kaydet / Paylaş' });
    await waitFor(() => expect(save).toBeEnabled());
    await act(async () => fireEvent.click(save));
    expect(await screen.findByText(/Görsel hazır/)).toBeInTheDocument();

    // Fotoğraflıya geçiş: servis ayarlı değil → bilgi ve sade tasarım; seçim kaydedilir.
    await act(async () => fireEvent.click(screen.getByRole('button', { name: 'Fotoğraflı' })));
    expect(await screen.findByText(/Görsel servisi henüz ayarlanmadı/)).toBeInTheDocument();
    expect(screen.getByText(/sade tasarım gösteriliyor/)).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledWith(expect.stringContaining('/api/images?q='));
    const conn = await openAppDB(db);
    await waitFor(async () => expect((await loadVisual(conn, verb.id))?.mode).toBe('photo'));
    conn.close();

    fireEvent.click(screen.getByRole('button', { name: 'Sonraki kelime' }));
    expect(screen.getByText('2/2')).toBeInTheDocument();
    expect(await screen.findByRole('img', { name: `${adjective.word} için duvar kağıdı önizlemesi` })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Sonraki kelime' }));
    expect(screen.getByText('1/2')).toBeInTheDocument();

    // Geri: açıldığı ekrana döner.
    fireEvent.click(screen.getByRole('button', { name: 'Geri' }));
    expect(screen.getByRole('heading', { name: 'Bilinmeyen kelimeler' })).toBeInTheDocument();
  });
});

describe('duvar kağıdı rehberi', () => {
  it('iPhone’da önce Kestirmeler adımları, sonra Android gösterilir', async () => {
    vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue('Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X)');
    const db = uniqueDbName();
    await seedUnknown(db, [verb.id]);
    mountApp(db);
    fireEvent.click(await screen.findByRole('button', { name: 'Duvar kağıdı yap' }));
    fireEvent.click(screen.getByRole('button', { name: 'Kilit ekranına nasıl koyarım?' }));
    const dialog = screen.getByRole('dialog', { name: 'Duvar kağıdı nasıl ayarlanır?' });
    const headings = [...dialog.querySelectorAll('h2')].map((h) => h.textContent);
    expect(headings).toEqual(['iPhone (Kestirmeler)', 'Android']);
    expect(dialog.textContent).toContain('“Kelimeyi duvar kağıdı yap”');
    expect(dialog.textContent).toContain('Kelime Atölyesi');
    fireEvent.click(screen.getByRole('button', { name: 'Kapat' }));
    expect(screen.queryByRole('dialog')).toBeNull();
  });
});
