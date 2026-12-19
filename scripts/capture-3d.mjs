// Render clean 960×720 poster frames from the real WebGL gallery.
// Usage: node scripts/capture-3d.mjs [baseUrl]   (default http://127.0.0.1:8130/3d/)
// The PNG masters land in tools/models/raw/posters; tools/models/optimize_posters.py turns them into WebP.
import { chromium } from 'playwright-core';
import { mkdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const url = process.argv[2] || 'http://127.0.0.1:8130/3d/';
const outDir = path.join(root, 'tools', 'models', 'raw', 'posters');
await mkdir(outDir, { recursive: true });
const browser = await chromium.launch({
  executablePath: process.env.PSN_BROWSER || 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  headless: true,
  args: ['--no-sandbox', '--enable-webgl', '--ignore-gpu-blocklist'],
});
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 }, deviceScaleFactor: 1 });
  await page.goto(url, { waitUntil: 'networkidle' });
  await page.waitForFunction(() => window.__PSN_VIEWER__?.state.loaded, null, { timeout: 30000 });
  await page.addStyleTag({
    content: `
      body.poster-mode .site-header, body.poster-mode .hero, body.poster-mode .section-head,
      body.poster-mode .details, body.poster-mode .viewer-caption, body.poster-mode .tabs-heading,
      body.poster-mode .model-tabs, body.poster-mode .collection, body.poster-mode .process,
      body.poster-mode .site-footer, body.poster-mode .stage__topbar, body.poster-mode .stage__tools,
      body.poster-mode .stage__hint, body.poster-mode .viewer-toast, body.poster-mode .skip-link { display: none !important; }
      body.poster-mode { background: #0a1a2a !important; overflow: hidden !important; }
      body.poster-mode main { display: block !important; }
      body.poster-mode .showroom { padding: 0 !important; border: 0 !important; background: #0a1a2a !important; }
      body.poster-mode .showroom > .container { width: 960px !important; max-width: none !important; margin: 0 !important; }
      body.poster-mode .showroom__layout { display: block !important; }
      body.poster-mode .viewer-column { display: block !important; }
      body.poster-mode .stage { width: 960px !important; height: 720px !important; flex: none !important; border-radius: 0 !important; border: 0 !important; box-shadow: none !important; background: radial-gradient(ellipse at 50% 41%, #344e63 0%, #1c3b52 33%, #0f283c 59%, #0a1b2c 83%, #081624 100%) !important; }
      body.poster-mode .stage::before { opacity: .28 !important; }
      body.poster-mode .stage::after { opacity: .8 !important; }
      body.poster-mode .loading { display: none !important; }
      body.poster-mode #model-canvas { opacity: 1 !important; }
    `,
  });
  await page.evaluate(() => document.body.classList.add('poster-mode'));
  await page.evaluate(() => window.__PSN_VIEWER__.setAutoRotate(false));
  const ids = await page.evaluate(() => window.__PSN_VIEWER__.models.map((m) => m.id));
  for (const id of ids) {
    await page.evaluate((modelId) => window.__PSN_VIEWER__.select(modelId), id);
    await page.waitForFunction((modelId) => { const s = window.__PSN_VIEWER__.state; return s.loaded && s.id === modelId; }, id, { timeout: 30000 });
    await page.waitForTimeout(700);
    const out = path.join(outDir, `${id}.png`);
    await page.locator('#stage').screenshot({ path: out, type: 'png' });
    console.log('poster', id, out);
  }
} finally {
  await browser.close();
}
