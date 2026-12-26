import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const landingDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const req = createRequire(import.meta.url);
const { chromium } = req('C:/projetos/7venbox/apps/painel/node_modules/@playwright/test');
const AxeBuilder = req('C:/projetos/7venbox/apps/painel/node_modules/@axe-core/playwright').default;

const PORT = 4182;
const BASE_URL = `http://127.0.0.1:${PORT}`;
const CHROME_EXEC =
  'C:/Users/juliano.pedroso/AppData/Local/ms-playwright/chromium-1260/chrome-win64/chrome.exe';

async function waitForServer(url, timeoutMs = 15000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(url);
      if (res.ok) return;
    } catch {
      // retry
    }
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error(`Preview server não respondeu em ${url}`);
}

async function run() {
  const server = spawn(
    process.platform === 'win32' ? 'npx.cmd' : 'npx',
    ['vite', 'preview', '--host', '127.0.0.1', '--port', String(PORT), '--strictPort'],
    {
      cwd: landingDir,
      shell: process.platform === 'win32',
      stdio: 'ignore',
    },
  );

  let browser;
  try {
    await waitForServer(`${BASE_URL}/`);
    browser = await chromium.launch({
      executablePath: fs.existsSync(CHROME_EXEC) ? CHROME_EXEC : undefined,
      args: ['--no-sandbox'],
    });
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(String(e)));

    await page.goto(`${BASE_URL}/`, { waitUntil: 'networkidle' });

    // 1. Check all screenshots load properly
    const imgStatus = await page.evaluate(() =>
      [...document.querySelectorAll('img')].map((img) => ({
        src: img.getAttribute('src'),
        complete: img.complete,
        width: img.naturalWidth,
      })),
    );
    assert.ok(imgStatus.length >= 6, 'Esperado screenshots no hero e na galeria');
    for (const img of imgStatus) {
      assert.ok(img.complete && img.width > 0, `Imagem quebrada: ${img.src}`);
    }

    // 2. Check JSON-LD schemas parse cleanly
    const schemas = await page.evaluate(() =>
      [...document.querySelectorAll('script[type="application/ld+json"]')].map((el) =>
        JSON.parse(el.textContent || '{}'),
      ),
    );
    assert.equal(schemas.length, 2);
    assert.equal(schemas[0]['@type'], 'SoftwareApplication');
    assert.equal(schemas[1]['@type'], 'FAQPage');

    // 3. Compliance check: zero forbidden claims / brand drug names / em-dash
    const text = (await page.evaluate(() => document.body.innerText)).toLowerCase();
    for (const forbidden of [
      'ozempic',
      'mounjaro',
      'wegovy',
      'garante emagrecimento',
      'evita flacidez',
      'acaba com o enjoo',
      'cura ',
      '\u2014',
    ]) {
      assert.equal(text.includes(forbidden), false, `Termo proibido encontrado: ${forbidden}`);
    }

    // 4. Responsive overflow + Axe WCAG 2.2 AA
    for (const width of [1280, 360, 320]) {
      await page.setViewportSize({ width, height: 800 });
      await page.waitForTimeout(100);
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
      );
      assert.equal(overflow, false, `Overflow horizontal na LP em ${width}px`);
    }

    await page.setViewportSize({ width: 1280, height: 800 });
    const results = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag22aa'])
      .analyze();
    const severe = results.violations.filter(
      (v) => v.impact === 'critical' || v.impact === 'serious',
    );
    assert.equal(
      severe.length,
      0,
      `Violações Axe LP: ${severe.map((v) => `${v.id}: ${v.help}`).join(' | ')}`,
    );

    assert.equal(errors.length, 0, `Page errors: ${errors.join(' | ')}`);
    console.log('LP E2E PASS: imagens OK, JSON-LD OK, compliance OK, 0 overflow (320/360/1280), 0 Axe severe violations.');
  } finally {
    if (browser) await browser.close();
    server.kill('SIGTERM');
  }
}

run().catch((err) => {
  console.error('LP E2E FAIL:', err);
  process.exit(1);
});
