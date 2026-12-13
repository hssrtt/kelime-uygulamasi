/**
 * Çevrimdışı kabul testi (gerçek Chromium, gerçek service worker).
 * 1) Uygulamayı internetle bir kez aç, adı gir, service worker'ın kurulmasını bekle.
 * 2) İnterneti kes; yeni bir sekmede uygulamayı SIFIRDAN aç.
 * 3) Ad, ana sayfa, yazı tipi ve çalışma oturumu çalışıyor mu? Veriler duruyor mu?
 *
 * Kullanım: npm run build && npm run test:offline
 */
const { chromium, devices } = require('playwright');
const { spawn } = require('node:child_process');

const PORT = 4179;
const URL = `http://localhost:${PORT}/`;
const ok = (msg) => console.log('  ✓', msg);
const withTimeout = (p, ms, what) =>
  Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(new Error(`Zaman aşımı: ${what}`)), ms))]);

async function main() {
  const server = spawn('npx', ['vite', 'preview', '--port', String(PORT), '--strictPort'], { stdio: 'ignore', detached: true });
  try {
    for (let i = 0; i < 50; i++) {
      try {
        if ((await fetch(URL)).ok) break;
      } catch {}
      await new Promise((r) => setTimeout(r, 200));
    }
    const browser = await chromium.launch();
    const ctx = await browser.newContext({ ...devices['Pixel 7'], deviceScaleFactor: 1 });
    const errors = [];

    // 1) İlk açılış (internet var)
    let page = await ctx.newPage();
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto(URL);
    await page.getByLabel('Adın ne?').fill('Hasret');
    await page.getByRole('button', { name: 'Başla' }).click();
    await page.getByRole('heading', { name: 'Hasret' }).waitFor();
    // Önbelleğe alma bitene (SW etkinleşene) kadar bekle. İlk açılışta SW sayfayı
    // kontrol etmez; önbellek hazır olduğu için bu bir sonraki açılışta önemli değildir.
    const state = await page.evaluate(() => navigator.serviceWorker.ready.then((r) => r.active?.state), null);
    if (state !== 'activated' && state !== 'activating') throw new Error('SW etkin değil: ' + state);
    ok('service worker kuruldu, uygulama önbelleğe alındı');
    const manifest = await page.evaluate(async () => (await fetch('/manifest.webmanifest')).json());
    if (manifest.display !== 'standalone' || manifest.icons.length < 3) throw new Error('manifest eksik');
    ok(`manifest geçerli (${manifest.name}, ${manifest.icons.length} ikon)`);
    // Bir kelime çalış: ilerleme kaydı oluşsun
    await page.getByRole('button', { name: /Başla ·/ }).click();
    await page.getByRole('button', { name: 'Got it' }).click();
    await page.getByRole('button', { name: "I don't know" }).click();
    await page.getByRole('button', { name: 'Next' }).click();
    await page.getByRole('button', { name: 'Exit' }).click();
    await page.close();

    // 2) İnternet yok, sıfırdan açılış
    await ctx.setOffline(true);
    page = await ctx.newPage();
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto(URL);
    await page.getByRole('heading', { name: 'Hasret' }).waitFor({ timeout: 5000 });
    ok('internetsiz sıfırdan açıldı, ad hatırlandı (giriş istenmedi)');
    await page.getByRole('button', { name: /Devam et · 10 kart kaldı/ }).waitFor();
    await page.getByRole('button', { name: '1 bilinmeyen kelime' }).waitFor();
    ok('ilerleme ve bilinmeyen kelimeler duruyor');
    const font = await page.evaluate(async () => {
      await document.fonts.ready;
      return document.fonts.check('700 16px Figtree');
    });
    if (!font) throw new Error('Figtree yüklenmedi');
    ok('Figtree yazı tipi çevrimdışı yüklendi');
    await page.getByRole('button', { name: /Devam et/ }).click();
    await page.locator('.word, .prompt').first().waitFor();
    ok('çalışma oturumu çevrimdışı açıldı');
    await page.getByRole('button', { name: 'Exit' }).click();
    for (const tab of ['Test', 'Kelimeler', 'İstatistik', 'Ayarlar']) {
      await page.locator('nav').getByRole('button', { name: tab, exact: true }).click();
      await page.locator('h1').first().waitFor();
    }
    ok('tüm sekmeler çevrimdışı açılıyor');
    if (errors.length) throw new Error('Sayfa hataları: ' + errors.join(' | '));
    await browser.close();
    console.log('Çevrimdışı kabul testi geçti.');
  } finally {
    process.kill(-server.pid); // npx ve altındaki vite süreci birlikte kapanır
  }
}

withTimeout(main(), 90_000, 'test').then(() => process.exit(0)).catch((e) => {
  console.error('✗', e.message);
  process.exit(1);
});
