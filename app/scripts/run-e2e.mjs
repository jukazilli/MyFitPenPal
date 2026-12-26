import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const appDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const screensDir = path.resolve(appDir, '../landing/public/screens');
const req = createRequire(import.meta.url);
const { chromium } = req('C:/projetos/7venbox/apps/painel/node_modules/@playwright/test');
const AxeBuilder = req('C:/projetos/7venbox/apps/painel/node_modules/@axe-core/playwright').default;

const PORT = 4179;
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

async function checkNoOverflow(page, label) {
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
  );
  assert.equal(overflow, false, `Overflow horizontal detectado em: ${label}`);
}

async function checkNoEmDash(page, label) {
  const text = await page.evaluate(() => document.body.innerText);
  assert.equal(text.includes('\u2014'), false, `Travessão encontrado em: ${label}`);
}

async function checkNoSevereA11y(page, label) {
  await page.waitForTimeout(300);
  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag22aa'])
    .analyze();
  const severe = results.violations.filter(
    (v) => v.impact === 'critical' || v.impact === 'serious',
  );
  assert.equal(
    severe.length,
    0,
    `Violações Axe em ${label}: ${severe
      .map(
        (v) =>
          `${v.id}: ${v.help} -> ${v.nodes
            .map((n) => `${n.target.join(',')} (${n.failureSummary?.replace(/\s+/g, ' ')})`)
            .join(' ; ')}`,
      )
      .join(' | ')}`,
  );
}

async function run() {
  fs.mkdirSync(screensDir, { recursive: true });
  const server = spawn(
    process.platform === 'win32' ? 'npx.cmd' : 'npx',
    ['vite', 'preview', '--host', '127.0.0.1', '--port', String(PORT), '--strictPort'],
    {
      cwd: appDir,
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

    // 1. Offline/local mode checks: zero dev banner, 320px/360px overflow, Axe WCAG 2.2 AA, TACO recipe flow
    const ctx = await browser.newContext({
      viewport: { width: 390, height: 844 },
      deviceScaleFactor: 2,
      acceptDownloads: true,
    });
    const page = await ctx.newPage();
    const pageErrors = [];
    page.on('pageerror', (e) => pageErrors.push(String(e)));
    page.on('dialog', (d) => d.accept());

    // Simulate unauthenticated local mode so /api/v1/me cleanly returns 401
    await page.route('**/api/v1/**', (route) =>
      route.fulfill({ status: 401, contentType: 'application/json', body: '{}' }),
    );

    await page.goto(`${BASE_URL}/`, { waitUntil: 'networkidle' });
    await page.locator('h1').filter({ hasText: 'Minha rotina' }).waitFor();

    // Ensure dev banner was removed
    const bodyText = await page.evaluate(() => document.body.innerText);
    assert.equal(bodyText.includes('Prévia de desenvolvimento'), false, 'Faixa de dev ainda visível');
    await checkNoEmDash(page, 'Home');
    await checkNoSevereA11y(page, 'Home');

    // Check 320px and 360px across all 5 tabs
    for (const width of [360, 320]) {
      await page.setViewportSize({ width, height: 800 });
      for (const tabName of ['Home', 'Alimentação', 'Exercícios', 'Receitas', 'Config.']) {
        await page.locator('nav').getByRole('button', { name: tabName, exact: true }).click();
        await page.waitForTimeout(120);
        await checkNoOverflow(page, `${tabName}@${width}px`);
        await checkNoEmDash(page, `${tabName}@${width}px`);
      }
    }

    // Back to 390x844 for TACO flow + PWA install check + Axe on key screens
    await page.setViewportSize({ width: 390, height: 844 });
    await page.locator('nav').getByRole('button', { name: 'Receitas', exact: true }).click();
    await page.getByRole('tab', { name: 'Alimentos' }).click();
    await page.getByRole('searchbox').fill('banana prata');
    await page.locator('button[data-value="a182"]').click();
    await page.getByRole('searchbox').fill('aveia flocos');
    await page.locator('button[data-value="a7"]').click();
    await page.getByRole('searchbox').fill('ovo galinha inteiro cru');
    await page.locator('button[data-value="a489"]').click();
    await page.getByRole('button', { name: 'Criar receita com selecionados' }).click();
    await page.locator('[name=name]').fill('Panqueca de banana e aveia');
    await page.locator('[name=grams-a182]').fill('80');
    await page.locator('[name=grams-a7]').fill('20');
    await page.locator('[name=grams-a489]').fill('50');
    await page.getByRole('button', { name: 'Salvar receita' }).click();
    await page.locator('button[data-action=choose]').filter({ hasText: 'Panqueca de banana e aveia' }).click();
    await page.getByRole('button', { name: 'Adicionar 1 item(ns) à refeição' }).click();
    await page.getByRole('switch', { name: 'Consumido', exact: true }).click();
    await page.getByRole('button', { name: 'Salvar na Dieta' }).click();
    await page.getByText('Panqueca de banana e aveia', { exact: true }).waitFor();
    await page.getByRole('button', { name: 'Dieta', exact: true }).click();
    const dietText = await page.locator('.large-number').innerText();
    assert.ok(dietText.includes('229 kcal'), `Esperado 229 kcal, obtido: ${dietText}`);

    // Reload persistence check
    await page.reload({ waitUntil: 'networkidle' });
    await page.locator('nav').getByRole('button', { name: 'Alimentação', exact: true }).click();
    assert.ok((await page.locator('.large-number').innerText()).includes('229 kcal'));

    // Screenshots for landing page (using clean illustrative fictional state)
    await page.locator('nav').getByRole('button', { name: 'Home', exact: true }).click();
    await page.waitForTimeout(200);
    await page.screenshot({ path: path.join(screensDir, 'home.png') });

    await page.locator('nav').getByRole('button', { name: 'Alimentação', exact: true }).click();
    await page.waitForTimeout(200);
    await checkNoSevereA11y(page, 'Alimentação');
    await page.screenshot({ path: path.join(screensDir, 'diet.png') });

    await page.locator('nav').getByRole('button', { name: 'Exercícios', exact: true }).click();
    await page.waitForTimeout(200);
    await checkNoSevereA11y(page, 'Exercícios');
    await page.screenshot({ path: path.join(screensDir, 'exercise.png') });

    await page.locator('nav').getByRole('button', { name: 'Receitas', exact: true }).click();
    await page.waitForTimeout(200);
    await checkNoSevereA11y(page, 'Receitas');
    await page.screenshot({ path: path.join(screensDir, 'recipes.png') });

    // PWA install screen check
    await page.locator('nav').getByRole('button', { name: 'Config.', exact: true }).click();
    await page.getByRole('button', { name: /Instalar aplicativo/ }).click();
    await page.getByRole('heading', { name: 'iPhone (Safari)' }).waitFor();
    await page.getByRole('heading', { name: 'Android (Chrome)' }).waitFor();
    await page.waitForTimeout(300);
    await checkNoSevereA11y(page, 'Instalar aplicativo');
    await checkNoOverflow(page, 'Instalar aplicativo@390px');
    assert.equal(pageErrors.length, 0, `Page errors: ${pageErrors.join(' | ')}`);
    await ctx.close();

    // 2. Authenticated Cloud Sync + LGPD flow (intercepted backend routes)
    const cloudCtx = await browser.newContext({
      viewport: { width: 390, height: 844 },
      deviceScaleFactor: 2,
    });
    const cPage = await cloudCtx.newPage();
    const cloudErrors = [];
    cPage.on('pageerror', (e) => cloudErrors.push(String(e)));

    let serverRevision = 1;
    let deletedCalled = false;
    let serverState = {
      dose: [],
      reminders: [],
      appointments: [],
      measurements: [],
      symptoms: [],
      notes: [{ id: 'cloud-1', date: '2026-12-26', note: 'Nota sincronizada na nuvem' }],
      planned: [],
      consumed: [],
      custom: [],
      workouts: [],
      bodyMeasurements: [],
      mealPlanVersions: [],
      mealRepeatVersions: [],
      mealPlanExceptions: [],
      applicationSchedules: [],
      supplements: [],
      preferences: { applicationsEnabled: true },
      workoutDraft: null,
      trainingRoutines: [],
    };

    await cPage.route('**/api/v1/**', async (route) => {
      const reqUrl = new URL(route.request().url());
      const method = route.request().method();

      if (reqUrl.pathname === '/api/v1/me') {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            user: { id: '11111111-1111-4111-8111-111111111111', email: 'ana@exemplo.com', displayName: 'Ana' },
            entitlement: { status: 'active', provider: 'kiwify' },
            syncEnabled: true,
            accountUrl: 'https://account.satortenet.com',
            hubUrl: 'https://satortenet.com',
          }),
        });
        return;
      }
      if (reqUrl.pathname === '/api/v1/me/state' && method === 'GET') {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            exists: serverState !== null,
            schemaVersion: 1,
            revision: serverRevision,
            state: serverState,
            updatedAt: '2026-12-26T18:00:00.000Z',
          }),
        });
        return;
      }
      if (reqUrl.pathname === '/api/v1/me/state' && method === 'PUT') {
        const body = route.request().postDataJSON();
        serverRevision += 1;
        serverState = body.state;
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({ ok: true, revision: serverRevision, updatedAt: '2026-12-26T18:05:00.000Z' }),
        });
        return;
      }
      if (reqUrl.pathname === '/api/v1/me/data' && method === 'DELETE') {
        const body = route.request().postDataJSON();
        assert.equal(body.confirm, 'EXCLUIR');
        deletedCalled = true;
        serverState = null;
        serverRevision = 0;
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({ ok: true, deleted: true }),
        });
        return;
      }
      await route.fulfill({ status: 404, contentType: 'application/json', body: '{}' });
    });

    await cPage.goto(`${BASE_URL}/`, { waitUntil: 'networkidle' });
    await cPage.locator('nav').getByRole('button', { name: 'Config.', exact: true }).click();
    await cPage.getByText('ana@exemplo.com').waitFor();
    await cPage.getByRole('heading', { name: 'Conta e sincronização' }).waitFor();
    await checkNoSevereA11y(cPage, 'Configurações autenticada');
    await checkNoOverflow(cPage, 'Configurações@390px');

    await cPage.getByRole('button', { name: /Privacidade/ }).click();
    await cPage.getByRole('heading', { name: 'Privacidade e dados' }).waitFor();
    await cPage.getByRole('button', { name: 'Excluir todos os meus dados (LGPD)' }).click();
    await cPage.getByLabel('Digite EXCLUIR para confirmar').fill('EXCLUIR');
    await cPage.getByRole('button', { name: 'Excluir permanentemente' }).click();
    await cPage.getByRole('status').filter({ hasText: 'Todos os dados foram excluídos' }).waitFor();
    assert.equal(deletedCalled, true, 'Endpoint DELETE /api/v1/me/data deve ser chamado');
    assert.equal(cloudErrors.length, 0, `Cloud page errors: ${cloudErrors.join(' | ')}`);
    await cloudCtx.close();

    console.log('E2E PASS: 0 dev banner, 0 em-dash, 0 overflow (320/360px), 0 Axe severe violations, TACO 229 kcal + reload, PWA install, Cloud Sync + LGPD EXCLUIR, 4 screenshots saved.');
  } finally {
    if (browser) await browser.close();
    server.kill('SIGTERM');
  }
}

run().catch((err) => {
  console.error('E2E FAIL:', err);
  process.exit(1);
});
