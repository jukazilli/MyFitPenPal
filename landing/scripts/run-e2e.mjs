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
const SCRATCH_DIR =
  'C:/Users/juliano.pedroso/.gemini/antigravity/brain/3b133223-88cc-4f48-bef3-53703c5a026b/scratch';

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
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(String(e)));

    await page.goto(`${BASE_URL}/`, { waitUntil: 'networkidle' });
    await page.waitForTimeout(400);

    // 1. Force scroll through page so lazy images & reveal animations settle cleanly
    await page.evaluate(async () => {
      document.querySelectorAll('.reveal').forEach((el) => el.classList.add('is-visible'));
      document.querySelectorAll('img[loading="lazy"]').forEach((img) => {
        img.loading = 'eager';
      });
      await Promise.all(
        [...document.images].map((img) =>
          img.complete
            ? Promise.resolve()
            : new Promise((resolve) => {
                img.addEventListener('load', resolve, { once: true });
                img.addEventListener('error', resolve, { once: true });
              }),
        ),
      );
    });

    // Save desktop screenshots for visual audit
    fs.mkdirSync(SCRATCH_DIR, { recursive: true });
    await page.screenshot({ path: path.join(SCRATCH_DIR, 'lp-v2-hero-desktop.png'), fullPage: false });
    await page.screenshot({ path: path.join(SCRATCH_DIR, 'lp-v2-desktop.png'), fullPage: true });

    // 2. Check all images loaded
    const imgStatus = await page.evaluate(() =>
      [...document.querySelectorAll('img')].map((img) => ({
        src: img.getAttribute('src'),
        complete: img.complete,
        width: img.naturalWidth,
      })),
    );
    assert.ok(imgStatus.length >= 6, 'Esperado screenshots + imagem editorial');
    for (const img of imgStatus) {
      assert.ok(img.complete && img.width > 0, `Imagem quebrada: ${img.src}`);
    }

    // 3. Verify checkout links point to official Kiwify URL
    const checkoutLinks = await page.locator('a[href="https://pay.kiwify.com.br/Ebt41AG"]').count();
    assert.ok(checkoutLinks >= 3, `Esperado >=3 links de checkout Kiwify, achados: ${checkoutLinks}`);

    // 4. Interactive checks: Hero phone switcher
    await page.getByRole('tab', { name: 'Diário TACO' }).click();
    await page.waitForTimeout(220);
    const swappedSrc = await page.locator('#hero-screen-img').getAttribute('src');
    assert.equal(swappedSrc, '/screens/diet.png', 'Troca de tela no Hero falhou');

    // 5. Interactive checks: TACO live simulator preset + stepper
    await page.getByRole('button', { name: 'Tapioca de frango' }).click();
    const kcalBefore = Number(await page.locator('#sim-total-kcal').innerText());
    assert.ok(kcalBefore >= 240 && kcalBefore <= 260, `Esperado ~248 kcal na tapioca, recebido ${kcalBefore}`);
    await page.locator('.lp-step-btn').nth(1).click(); // +10g
    const kcalAfter = Number(await page.locator('#sim-total-kcal').innerText());
    assert.ok(kcalAfter > kcalBefore, `Esperado kcal aumentar após +10g (${kcalBefore} -> ${kcalAfter})`);

    // 6. Interactive checks: PWA platform switcher
    await page.getByRole('tab', { name: 'Android (Chrome)' }).click();
    assert.equal(await page.locator('#pwa-android').isVisible(), true);
    assert.equal(await page.locator('#pwa-ios').isVisible(), false);

    // 7. JSON-LD schemas
    const schemas = await page.evaluate(() =>
      [...document.querySelectorAll('script[type="application/ld+json"]')].map((el) =>
        JSON.parse(el.textContent || '{}'),
      ),
    );
    assert.equal(schemas.length, 2);
    assert.equal(schemas[0]['@type'], 'SoftwareApplication');
    assert.equal(schemas[1]['@type'], 'FAQPage');

    // 8. Compliance check: zero forbidden claims / brand drug names / em-dash
    const text = (await page.evaluate(() => document.body.innerText)).toLowerCase();
    for (const forbidden of [
      'ozempic',
      'mounjaro',
      'wegovy',
      'saxenda',
      'garante emagrecimento',
      'evita flacidez',
      'acaba com o enjoo',
      'cura ',
      '\u2014',
    ]) {
      assert.equal(text.includes(forbidden), false, `Termo proibido encontrado: ${forbidden}`);
    }

    // 9. Responsive overflow check across breakpoints
    for (const width of [1440, 1280, 768, 390, 360, 320]) {
      await page.setViewportSize({ width, height: 844 });
      await page.waitForTimeout(120);
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
      );
      assert.equal(overflow, false, `Overflow horizontal na LP em ${width}px`);
    }

    // Save mobile screenshots for visual audit (390x844)
    await page.setViewportSize({ width: 390, height: 844 });
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.waitForTimeout(200);
    await page.screenshot({ path: path.join(SCRATCH_DIR, 'lp-v2-hero-mobile.png'), fullPage: false });
    await page.screenshot({ path: path.join(SCRATCH_DIR, 'lp-v2-mobile.png'), fullPage: true });

    // Axe WCAG 2.2 AA check (mobile + desktop)
    const mobResults = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag22aa'])
      .analyze();
    const mobSevere = mobResults.violations.filter(
      (v) => v.impact === 'critical' || v.impact === 'serious',
    );
    assert.equal(
      mobSevere.length,
      0,
      `Violações Axe mobile: ${mobSevere.map((v) => `${v.id}: ${v.help} (${v.nodes[0]?.html?.slice(0, 80)})`).join(' | ')}`,
    );

    await page.setViewportSize({ width: 1440, height: 900 });
    await page.waitForTimeout(200);
    const deskResults = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag22aa'])
      .analyze();
    const deskSevere = deskResults.violations.filter(
      (v) => v.impact === 'critical' || v.impact === 'serious',
    );
    assert.equal(
      deskSevere.length,
      0,
      `Violações Axe desktop: ${deskSevere.map((v) => `${v.id}: ${v.help} (${v.nodes[0]?.html?.slice(0, 80)})`).join(' | ')}`,
    );

    assert.equal(errors.length, 0, `Page errors: ${errors.join(' | ')}`);
    console.log(
      `LP V2 E2E PASS: ${imgStatus.length} imagens OK, checkout(${checkoutLinks}) OK, simulador TACO (${kcalBefore}->${kcalAfter} kcal) OK, hero tabs OK, PWA tabs OK, 0 overflow (320-1440px), 0 Axe severe violations.`,
    );
  } finally {
    if (browser) await browser.close();
    server.kill('SIGTERM');
  }
}

run().catch((err) => {
  console.error('LP E2E FAIL:', err);
  process.exit(1);
});
