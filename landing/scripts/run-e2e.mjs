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

async function assertNoOverlap(page, label) {
  const issues = await page.evaluate(() => {
    const out = [];
    const containers = document.querySelectorAll('.hair-list li, .monolith__list li, .plain-list li, .num-steps li');
    for (const li of containers) {
      if (li.closest('[hidden]') || li.getBoundingClientRect().width === 0) continue;
      const kids = [...li.children].filter((el) => {
        const st = window.getComputedStyle(el);
        return st.display !== 'none' && st.visibility !== 'hidden';
      });
      for (let i = 0; i < kids.length; i++) {
        const a = kids[i].getBoundingClientRect();
        if (a.width === 0 || a.height === 0) continue;
        for (let j = i + 1; j < kids.length; j++) {
          const b = kids[j].getBoundingClientRect();
          if (b.width === 0 || b.height === 0) continue;
          const overlapX = a.right > b.left + 1 && a.left < b.right - 1;
          const overlapY = a.bottom > b.top + 1 && a.top < b.bottom - 1;
          if (overlapX && overlapY) {
            out.push(`overlap in ${li.closest('section')?.id || 'unknown'}: "${(li.innerText || '').slice(0, 45)}"`);
          }
        }
      }
      // Check text container did not collapse into icon track
      const textKid = kids[kids.length - 1];
      if (textKid && textKid.getBoundingClientRect().width < 120 && (li.innerText || '').trim().length > 10) {
        out.push(`narrow col (${Math.round(textKid.getBoundingClientRect().width)}px) in ${li.closest('section')?.id || 'unknown'}: "${(li.innerText || '').slice(0, 40)}"`);
      }
    }
    // Check image aspect ratio distortion
    for (const img of document.querySelectorAll('img')) {
      const r = img.getBoundingClientRect();
      if (r.width === 0 || r.height === 0 || !img.naturalWidth || !img.naturalHeight) continue;
      const nat = img.naturalWidth / img.naturalHeight;
      const ren = r.width / r.height;
      const diff = Math.abs(nat - ren) / nat;
      if (diff > 0.15) {
        out.push(`aspect mismatch (${(diff * 100).toFixed(1)}%) on ${img.getAttribute('src')}`);
      }
    }
    return out;
  });
  assert.equal(issues.length, 0, `[${label}] Problemas de layout: ${issues.join(' | ')}`);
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

    fs.mkdirSync(SCRATCH_DIR, { recursive: true });
    await page.screenshot({ path: path.join(SCRATCH_DIR, 'lp-v5-hero-desktop.png'), fullPage: false });
    await page.locator('#para-quem').scrollIntoViewIfNeeded();
    await page.waitForTimeout(200);
    await page.screenshot({ path: path.join(SCRATCH_DIR, 'lp-v5-audience-desktop.png'), fullPage: false });
    await page.locator('#no-pacote .pkg-row').first().scrollIntoViewIfNeeded();
    await page.waitForTimeout(200);
    await page.screenshot({ path: path.join(SCRATCH_DIR, 'lp-v5-package-desktop.png'), fullPage: false });
    await page.locator('#preco .offer-card').scrollIntoViewIfNeeded();
    await page.waitForTimeout(200);
    await page.screenshot({ path: path.join(SCRATCH_DIR, 'lp-v5-offer-desktop.png'), fullPage: false });
    await page.evaluate(() => window.scrollTo(0, 0));

    // 1. Images
    const imgStatus = await page.evaluate(() =>
      [...document.querySelectorAll('img')].map((img) => ({
        src: img.getAttribute('src'),
        complete: img.complete,
        width: img.naturalWidth,
      })),
    );
    assert.ok(imgStatus.length >= 10, `Esperado >=10 imagens, achadas: ${imgStatus.length}`);
    for (const img of imgStatus) {
      assert.ok(img.complete && img.width > 0, `Imagem quebrada: ${img.src}`);
    }

    // 2. Checkout links
    const checkoutLinks = await page.locator('a[href="https://pay.kiwify.com.br/Ebt41AG"]').count();
    assert.ok(checkoutLinks >= 5, `Esperado >=5 links de checkout Kiwify, achados: ${checkoutLinks}`);

    // 3. Hero tabs (Doses, Treinos, Diário)
    await page.getByRole('tab', { name: 'Doses' }).click();
    await page.waitForTimeout(220);
    assert.equal(await page.locator('#hero-screen-img').getAttribute('src'), '/screens/doses.png');
    await page.getByRole('tab', { name: 'Treinos' }).click();
    await page.waitForTimeout(220);
    assert.equal(await page.locator('#hero-screen-img').getAttribute('src'), '/screens/exercise.png');
    await page.getByRole('tab', { name: 'Diário' }).click();
    await page.waitForTimeout(220);
    assert.equal(await page.locator('#hero-screen-img').getAttribute('src'), '/screens/diet.png');

    // 3b. Price anchor check
    const offerText = await page.locator('#preco').innerText();
    assert.ok(offerText.includes('129,90'), 'Ancoragem R$ 129,90 ausente na oferta');
    assert.ok(offerText.includes('24,90'), 'Preço R$ 24,90 ausente na oferta');
    assert.ok(offerText.includes('81% OFF'), 'Selo 81% OFF ausente na oferta');

    // 4. Meal simulator
    await page.getByRole('button', { name: 'Tapioca' }).click();
    const kcalBefore = Number(await page.locator('#sim-total-kcal').innerText());
    assert.ok(kcalBefore >= 240 && kcalBefore <= 260, `Esperado ~248 kcal na tapioca, recebido ${kcalBefore}`);
    await page.locator('.step-btn').nth(1).click();
    const kcalAfter = Number(await page.locator('#sim-total-kcal').innerText());
    assert.ok(kcalAfter > kcalBefore, `Esperado kcal aumentar após +10g (${kcalBefore} -> ${kcalAfter})`);

    // 5. PWA tabs
    await page.getByRole('tab', { name: 'Android (Chrome)' }).click();
    assert.equal(await page.locator('#pwa-android').isVisible(), true);
    assert.equal(await page.locator('#pwa-ios').isVisible(), false);

    // 6. JSON-LD schemas
    const schemas = await page.evaluate(() =>
      [...document.querySelectorAll('script[type="application/ld+json"]')].map((el) =>
        JSON.parse(el.textContent || '{}'),
      ),
    );
    assert.equal(schemas.length, 2);
    assert.equal(schemas[0]['@type'], 'SoftwareApplication');
    assert.equal(schemas[1]['@type'], 'FAQPage');

    // 7. Compliance + no technical jargon above footer
    const mainText = (await page.evaluate(() => document.querySelector('main')?.innerText || '')).toLowerCase();
    for (const jargon of ['taco', 'tbca', 'rls', 'pwa', 'json', 'nepa', 'unicamp', 'forc', 'tabelas oficiais']) {
      assert.equal(
        new RegExp(`\\b${jargon}\\b`).test(mainText),
        false,
        `Jargão técnico visível ao usuário em <main>: ${jargon}`,
      );
    }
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

    // 8. Responsive overflow + overlap + aspect ratio across breakpoints
    for (const width of [1440, 1280, 768, 390, 360, 320]) {
      await page.setViewportSize({ width, height: 844 });
      await page.waitForTimeout(120);
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
      );
      assert.equal(overflow, false, `Overflow horizontal na LP V5 em ${width}px`);
      await assertNoOverlap(page, `Viewport ${width}px`);
    }

    // Mobile screenshots
    await page.setViewportSize({ width: 390, height: 844 });
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.waitForTimeout(200);
    await page.screenshot({ path: path.join(SCRATCH_DIR, 'lp-v5-hero-mobile.png'), fullPage: false });
    await page.locator('#para-quem').scrollIntoViewIfNeeded();
    await page.waitForTimeout(200);
    await page.screenshot({ path: path.join(SCRATCH_DIR, 'lp-v5-audience-mobile.png'), fullPage: false });
    await page.locator('#preco .offer-card').scrollIntoViewIfNeeded();
    await page.waitForTimeout(200);
    await page.screenshot({ path: path.join(SCRATCH_DIR, 'lp-v5-offer-mobile.png'), fullPage: false });
    await page.evaluate(() => window.scrollTo(0, 0));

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
      `Violações Axe mobile: ${mobSevere.map((v) => `${v.id}: ${v.help} (${v.nodes[0]?.html?.slice(0, 100)})`).join(' | ')}`,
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
      `Violações Axe desktop: ${deskSevere.map((v) => `${v.id}: ${v.help} (${v.nodes[0]?.html?.slice(0, 100)})`).join(' | ')}`,
    );

    assert.equal(errors.length, 0, `Page errors: ${errors.join(' | ')}`);
    console.log(
      `LP V5 E2E PASS: ${imgStatus.length} imagens OK, checkout(${checkoutLinks}) OK, ancoragem 129,90->24,90 OK, simulador (${kcalBefore}->${kcalAfter} kcal) OK, 0 overlap, 0 aspect mismatch, 0 jargon, 0 overflow (320-1440px), 0 Axe severe violations.`,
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
