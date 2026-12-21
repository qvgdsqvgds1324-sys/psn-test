// Покадровая съёмка мини-ролика «Сборка модуля ПВР» из Three.js-сцены.
// Сервер: PORT=8131 node scripts/serve.mjs. Нужен исходный tools/models/raw/psn-foldhouse.glb.
// Запуск: node scripts/render-module-animation.mjs http://127.0.0.1:8131
// Кадры складываются в tools/models/raw/module-assembly-frames (игнорируется git),
// затем tools/models/encode_module_animation.py собирает MP4 и постер.
import { chromium } from 'playwright-core';
import { mkdir, rm } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const base = (process.argv.find((a) => a.startsWith('http')) || 'http://127.0.0.1:8131').replace(/\/$/, '');
const out = path.join(root, 'tools', 'models', 'raw', 'module-assembly-frames');
await rm(out, { recursive: true, force: true });
await mkdir(out, { recursive: true });
const browser = await chromium.launch({
  executablePath: process.env.PSN_BROWSER || 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  headless: true,
  args: ['--no-sandbox', '--enable-webgl', '--ignore-gpu-blocklist', '--disable-gpu-sandbox'],
});
const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
page.on('pageerror', (e) => console.error('PAGE ERROR', e.message));
await page.goto(`${base}/tools/models/viewer/assembly.html?capture=1&t=0`, { waitUntil: 'networkidle' });
await page.waitForFunction(() => window.__MODULE_ASSEMBLY__?.ready === true, null, { timeout: 30000 });
await page.addStyleTag({ content: '*{transition:none!important;animation:none!important}' });
const { duration, fps, counts } = await page.evaluate(() => ({
  duration: window.__MODULE_ASSEMBLY__.duration,
  fps: window.__MODULE_ASSEMBLY__.fps,
  counts: window.__MODULE_ASSEMBLY__.counts,
}));
const frames = Math.round(duration * fps);
console.log('module parts', JSON.stringify(counts), 'frames', frames, `${duration}s @ ${fps}fps`);
for (let i = 0; i < frames; i++) {
  const t = i / fps;
  await page.evaluate((time) => window.__setAssemblyTime(time), t);
  await page.screenshot({ path: path.join(out, `frame_${String(i).padStart(4, '0')}.png`) });
  if (i % 48 === 0 || i === frames - 1) console.log(`frame ${i + 1}/${frames}  t=${t.toFixed(2)}s`);
}
await browser.close();
console.log('frames written to', out);
