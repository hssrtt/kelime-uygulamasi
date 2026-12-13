/**
 * public/icons/icon.svg dosyasından PNG ikonları üretir (Playwright + Chromium).
 * Kullanım: node scripts/render-icons.cjs
 * maskable: Android'in yuvarlak/kare maskesi için içerik %80 güvenli alanda kalacak şekilde küçültülür.
 */
const { chromium } = require('playwright');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const svg = fs.readFileSync(path.join(root, 'public/icons/icon.svg'), 'utf8');
const font = path.join(root, 'node_modules/@fontsource/figtree/files/figtree-latin-700-normal.woff2');
const fontCss = `@font-face{font-family:Figtree;font-weight:700;src:url(data:font/woff2;base64,${fs.readFileSync(font).toString('base64')})}`;

const targets = [
  { file: 'icon-192.png', size: 192, scale: 1 },
  { file: 'icon-512.png', size: 512, scale: 1 },
  { file: 'icon-maskable-512.png', size: 512, scale: 0.8 },
  { file: 'apple-touch-icon-180.png', size: 180, scale: 0.9 },
];

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage();
  for (const t of targets) {
    await page.setViewportSize({ width: t.size, height: t.size });
    const inner = t.size * t.scale;
    await page.setContent(
      `<style>${fontCss}html,body{margin:0;background:#0B7A7A}div{width:${t.size}px;height:${t.size}px;display:grid;place-items:center}svg{width:${inner}px;height:${inner}px}</style><div>${svg}</div>`,
    );
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: path.join(root, 'public/icons', t.file) });
    console.log('✓', t.file);
  }
  await browser.close();
})();
