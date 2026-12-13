import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { installFakeSpeech, voice } from '../test/fakeSpeech';
import { SpeakButton } from './SpeakButton';
import { loadVoices, speak } from './speech';
import { SpeechProvider, useSpeech } from './SpeechProvider';

let fake: ReturnType<typeof installFakeSpeech>;
afterEach(() => {
  fake?.uninstall();
  vi.useRealTimers();
});

describe('loadVoices', () => {
  it('liste geç dolarsa (iOS) yeniden sorarak bekler', async () => {
    vi.useFakeTimers();
    fake = installFakeSpeech([]);
    const p = loadVoices(3000, 250);
    await vi.advanceTimersByTimeAsync(500);
    fake.synth.getVoices.mockReturnValue([voice('Daniel', 'en-GB')] as never);
    await vi.advanceTimersByTimeAsync(250);
    expect((await p).map((v) => v.name)).toEqual(['Daniel']);
  });

  it('liste hiç dolmazsa süre sonunda boş döner', async () => {
    vi.useFakeTimers();
    fake = installFakeSpeech([]);
    const p = loadVoices(1000, 250);
    await vi.advanceTimersByTimeAsync(1100);
    expect(await p).toEqual([]);
  });
});

describe('speak', () => {
  it('seçilen ses, dil ve hızla, önceki konuşmayı keserek seslendirir', async () => {
    fake = installFakeSpeech();
    const v = voice('Daniel', 'en-GB') as unknown as SpeechSynthesisVoice;
    const p = speak('deadline', { voice: v, rate: 0.8 });
    expect(fake.synth.cancel).toHaveBeenCalled();
    const u = fake.spoken[0]!;
    expect(u).toMatchObject({ text: 'deadline', lang: 'en-GB', rate: 0.8, voice: v });
    u.onend?.();
    expect(await p).toBe('ok');
  });

  it('ses nesnesi yoksa İngilizce dil koduyla dener', () => {
    fake = installFakeSpeech();
    void speak('hello', { voice: null, rate: 1 });
    expect(fake.spoken[0]?.lang).toBe('en-GB');
  });

  it('hata durumunu bildirir', async () => {
    fake = installFakeSpeech();
    const p = speak('x', { voice: null, rate: 1 });
    fake.spoken[0]!.onerror?.({ error: 'synthesis-failed' });
    expect(await p).toBe('error');
  });
});

function Status() {
  const { status, voice: v, canListen } = useSpeech();
  return <p data-testid="st">{`${status}|${v?.name ?? '-'}|${canListen}`}</p>;
}

describe('SpeechProvider ve SpeakButton', () => {
  it('İngilizce ses bulununca hazır olur ve buton kelimeyi okur', async () => {
    fake = installFakeSpeech([voice('Yelda', 'tr-TR'), voice('Daniel', 'en-GB')]);
    render(
      <SpeechProvider rate={0.9} voiceURI={null}>
        <Status />
        <SpeakButton text="deadline" />
      </SpeechProvider>,
    );
    await waitFor(() => expect(screen.getByTestId('st')).toHaveTextContent('ready|Daniel|true'));
    fireEvent.click(screen.getByRole('button', { name: 'Kelimeyi dinle' }));
    expect(fake.spoken.at(-1)).toMatchObject({ text: 'deadline', rate: 0.9 });
  });

  it('İngilizce ses yoksa buton yine görünür ve dokununca yükleme rehberini açar', async () => {
    fake = installFakeSpeech([voice('Yelda', 'tr-TR')]);
    render(
      <SpeechProvider rate={0.9} voiceURI={null}>
        <Status />
        <SpeakButton text="deadline" />
      </SpeechProvider>,
    );
    await waitFor(() => expect(screen.getByTestId('st')).toHaveTextContent('no-english|-|false'));
    fireEvent.click(screen.getByRole('button', { name: 'Kelimeyi dinle' }));
    expect(screen.getByRole('dialog', { name: 'İngilizce ses bulunamadı' })).toBeInTheDocument();
    expect(fake.spoken).toHaveLength(0);
  });

  it('ses çalınamazsa uyarı gösterir', async () => {
    fake = installFakeSpeech([voice('Daniel', 'en-GB')]);
    render(
      <SpeechProvider rate={1} voiceURI={null}>
        <Status />
        <SpeakButton text="deadline" />
      </SpeechProvider>,
    );
    await waitFor(() => expect(screen.getByTestId('st')).toHaveTextContent('ready'));
    fireEvent.click(screen.getByRole('button', { name: 'Kelimeyi dinle' }));
    await act(async () => fake.spoken.at(-1)!.onerror?.({ error: 'not-allowed' }));
    expect(await screen.findByRole('dialog')).toBeInTheDocument();
    expect(screen.getByTestId('st')).toHaveTextContent('false');
  });

  it('tarayıcı desteklemiyorsa buton gösterilmez', () => {
    render(
      <SpeechProvider rate={1} voiceURI={null}>
        <SpeakButton text="x" />
      </SpeechProvider>,
    );
    expect(screen.queryByRole('button')).toBeNull();
  });
});
