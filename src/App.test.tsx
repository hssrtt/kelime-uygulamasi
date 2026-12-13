import { fireEvent, render, screen } from '@testing-library/react';
import { App } from './App';
import { resolveTheme } from './hooks/useTheme';

beforeAll(() => {
  window.matchMedia = vi.fn().mockImplementation((query: string) => ({
    matches: false,
    media: query,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  }));
});

describe('App iskeleti', () => {
  it('ana sayfayla açılır ve alt menüden ekran değiştirir', () => {
    render(<App />);
    expect(screen.getByRole('heading', { name: 'Ana sayfa' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Ayarlar/ }));
    expect(screen.getByRole('heading', { name: 'Ayarlar' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Ayarlar/ })).toHaveAttribute('aria-current', 'page');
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
