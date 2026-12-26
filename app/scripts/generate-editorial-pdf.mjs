import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import {
  EDITORIAL_COLLECTION_META,
  EDITORIAL_RECIPE_CANDIDATES,
  computeRecipeNutrition,
} from '../src/editorial-recipes.mjs';
import { format, getFood } from '../src/model.mjs';

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const appDir = path.resolve(scriptDir, '..');
const repoDir = path.resolve(appDir, '..');
const outPath = path.join(repoDir, 'docs', 'commercial', 'rascunho-revisao-10-cafes-da-manha-glp1.pdf');

const req = createRequire(import.meta.url);
const { chromium } = req('C:/projetos/7venbox/apps/painel/node_modules/@playwright/test');
const CHROME_EXEC =
  'C:/Users/juliano.pedroso/AppData/Local/ms-playwright/chromium-1260/chrome-win64/chrome.exe';

const esc = (value) =>
  String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

const allApproved =
  EDITORIAL_RECIPE_CANDIDATES.length > 0 &&
  EDITORIAL_RECIPE_CANDIDATES.every(
    (r) =>
      r.status === 'approved' &&
      r.testedInKitchen === true &&
      typeof r.reviewedBy === 'string' &&
      r.reviewedBy.trim().length > 0 &&
      typeof r.yieldPortions === 'number' &&
      r.yieldPortions > 0,
  );

function buildHtml() {
  const summaryRows = EDITORIAL_RECIPE_CANDIDATES.map((r) => {
    const n = computeRecipeNutrition(r);
    const totalGrams = r.ingredients.reduce((acc, i) => acc + i.grams, 0);
    return `
      <tr>
        <td><strong>${esc(r.id)}</strong></td>
        <td>${esc(r.name)}</td>
        <td class="num">${format(totalGrams, 0)} g</td>
        <td class="num">${format(n.energy_kcal, 0)}</td>
        <td class="num"><strong>${format(n.protein_g, 1)} g</strong></td>
        <td class="num">${format(n.carbs_g, 1)} g</td>
        <td class="num">${format(n.fat_g, 1)} g</td>
      </tr>`;
  }).join('');

  const recipePages = EDITORIAL_RECIPE_CANDIDATES.map((r) => {
    const n = computeRecipeNutrition(r);
    const totalGrams = r.ingredients.reduce((acc, i) => acc + i.grams, 0);
    const ingredientRows = r.ingredients
      .map((ing) => {
        const food = getFood(ing.foodId);
        const kcal = (food.energy_kcal * ing.grams) / 100;
        const prot = (food.protein_g * ing.grams) / 100;
        const carb = (food.carbs_g * ing.grams) / 100;
        const fat = (food.fat_g * ing.grams) / 100;
        return `
          <tr>
            <td>${esc(food.name)}<div class="sub">${esc(ing.note)}</div></td>
            <td class="num">${format(ing.grams, 0)} g</td>
            <td class="num">${format(kcal, 0)}</td>
            <td class="num">${format(prot, 1)} g</td>
            <td class="num">${format(carb, 1)} g</td>
            <td class="num">${format(fat, 1)} g</td>
          </tr>`;
      })
      .join('');

    const tags = r.glp1Profile.focusTags.map((t) => `<span class="tag">${esc(t)}</span>`).join('');
    const draftBanner = allApproved
      ? ''
      : `<span class="draft-pill">Rascunho de revisão · não testado fisicamente</span>`;

    return `
      <section class="page recipe-page">
        <header class="recipe-head">
          <div class="recipe-meta">
            <span class="id-badge">${esc(r.id)}</span>
            ${draftBanner}
          </div>
          <h2>${esc(r.name)}</h2>
          <p class="desc">${esc(r.description)}</p>
          <div class="tags">${tags}</div>
        </header>

        <div class="macro-strip">
          <div><small>Peso bruto</small><strong>${format(totalGrams, 0)} g</strong></div>
          <div><small>Energia</small><strong>${format(n.energy_kcal, 0)} kcal</strong></div>
          <div><small>Proteína</small><strong class="accent">${format(n.protein_g, 1)} g</strong></div>
          <div><small>Carboidratos</small><strong>${format(n.carbs_g, 1)} g</strong></div>
          <div><small>Gorduras</small><strong>${format(n.fat_g, 1)} g</strong></div>
        </div>

        <h3 class="sec-title">Ingredientes e composição estimada (lote)</h3>
        <table class="data-table">
          <thead>
            <tr>
              <th>Ingrediente (TACO / TBCA)</th>
              <th class="num">Peso</th>
              <th class="num">kcal</th>
              <th class="num">Prot.</th>
              <th class="num">Carb.</th>
              <th class="num">Gord.</th>
            </tr>
          </thead>
          <tbody>
            ${ingredientRows}
            <tr class="total-row">
              <td>Total estimado dos ingredientes</td>
              <td class="num">${format(totalGrams, 0)} g</td>
              <td class="num">${format(n.energy_kcal, 0)}</td>
              <td class="num">${format(n.protein_g, 1)} g</td>
              <td class="num">${format(n.carbs_g, 1)} g</td>
              <td class="num">${format(n.fat_g, 1)} g</td>
            </tr>
          </tbody>
        </table>

        <h3 class="sec-title">Modo de preparo</h3>
        <p class="body-copy">${esc(r.method)}</p>

        <div class="glp1-grid">
          <div class="info-box">
            <h4>Quando usar na rotina</h4>
            <p>${esc(r.glp1Profile.scenario)}</p>
          </div>
          <div class="info-box">
            <h4>Porção e ritmo</h4>
            <p>${esc(r.glp1Profile.portionGuidance)}</p>
          </div>
          <div class="info-box wide">
            <h4>Tolerância e observações</h4>
            <p>${esc(r.glp1Profile.toleranceNotes)}</p>
          </div>
        </div>

        <div class="foot-notes">
          <p><strong>Alergênicos:</strong> ${esc(r.allergens.join(' · '))}</p>
          <p><strong>Referência:</strong> ${esc(r.sourceRef)}</p>
          ${
            allApproved
              ? `<p><strong>Revisão:</strong> ${esc(r.reviewedBy)} (${esc(r.reviewedAt)}) · Rendimento: ${esc(r.yieldPortions)} porção(ões)</p>`
              : `<p><strong>Status de validação:</strong> Peso final cozido, rendimento em porções, foto própria e assinatura de nutricionista (CRN) pendentes antes de comercializar.</p>`
          }
        </div>
      </section>`;
  }).join('');

  return `<!doctype html>
<html lang="pt-BR">
<head>
  <meta charset="utf-8" />
  <title>${esc(EDITORIAL_COLLECTION_META.title)}</title>
  <style>
    @page { size: A4; margin: 14mm 14mm 16mm 14mm; }
    * { box-sizing: border-box; }
    body {
      font-family: 'Poppins', 'Segoe UI', Arial, sans-serif;
      color: #0f172a;
      margin: 0;
      font-size: 9.5pt;
      line-height: 1.45;
      background: #fff;
    }
    .page { page-break-after: always; }
    .page:last-child { page-break-after: auto; }
    .cover {
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      min-height: 262mm;
      padding: 12mm 8mm 6mm 8mm;
      border-top: 6px solid #2859D6;
    }
    .brand { font-size: 13pt; font-weight: 700; letter-spacing: -0.02em; color: #0f172a; }
    .brand span { color: #2859D6; }
    .status-banner {
      display: inline-block;
      margin-top: 10mm;
      padding: 5px 11px;
      border-radius: 6px;
      background: #fef3c7;
      border: 1px solid #f59e0b;
      color: #92400e;
      font-size: 8.5pt;
      font-weight: 600;
      text-transform: uppercase;
      letter-spacing: 0.04em;
    }
    .cover h1 { font-size: 28pt; line-height: 1.12; margin: 8mm 0 4mm 0; letter-spacing: -0.03em; color: #0f172a; }
    .cover .subtitle { font-size: 13pt; color: #2859D6; font-weight: 600; margin: 0 0 5mm 0; }
    .cover .audience { font-size: 10.5pt; color: #334155; max-width: 155mm; margin: 0 0 8mm 0; }
    .summary-table { width: 100%; border-collapse: collapse; font-size: 8.5pt; margin-top: 4mm; }
    .summary-table th {
      background: #0f172a; color: #fff; text-align: left; padding: 6px 7px; font-weight: 600;
    }
    .summary-table td { padding: 5px 7px; border-bottom: 1px solid #e2e8f0; }
    .summary-table tr:nth-child(even) td { background: #f8fafc; }
    .safety {
      margin-top: 8mm;
      padding: 9px 12px;
      border-left: 3px solid #2859D6;
      background: #eff6ff;
      color: #1e293b;
      font-size: 8.2pt;
    }
    .refs { font-size: 7.5pt; color: #475569; margin-top: 6mm; }
    .refs ul { margin: 3px 0 0 14px; padding: 0; }
    .recipe-head { border-bottom: 2px solid #2859D6; padding-bottom: 6px; margin-bottom: 8px; }
    .recipe-meta { display: flex; align-items: center; gap: 8px; margin-bottom: 4px; }
    .id-badge {
      display: inline-block; background: #2859D6; color: #fff; font-weight: 700;
      font-size: 8.5pt; padding: 2px 8px; border-radius: 4px;
    }
    .draft-pill {
      display: inline-block; background: #fef3c7; color: #92400e; border: 1px solid #f59e0b;
      font-size: 7.2pt; font-weight: 600; padding: 2px 7px; border-radius: 4px;
      text-transform: uppercase; letter-spacing: 0.03em;
    }
    .recipe-head h2 { margin: 3px 0; font-size: 17pt; line-height: 1.2; color: #0f172a; }
    .desc { margin: 2px 0 6px 0; color: #475569; font-size: 9.2pt; }
    .tags { display: flex; flex-wrap: wrap; gap: 5px; }
    .tag {
      background: #eff6ff; color: #1d4ed8; border: 1px solid #bfdbfe;
      font-size: 7.5pt; font-weight: 600; padding: 2px 7px; border-radius: 999px;
    }
    .macro-strip {
      display: grid; grid-template-columns: repeat(5, 1fr); gap: 6px; margin: 10px 0;
    }
    .macro-strip > div {
      background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 6px; padding: 7px 8px;
      text-align: center;
    }
    .macro-strip small { display: block; font-size: 7pt; color: #64748b; text-transform: uppercase; }
    .macro-strip strong { font-size: 11.5pt; color: #0f172a; }
    .macro-strip strong.accent { color: #2859D6; }
    .sec-title { font-size: 10pt; font-weight: 700; margin: 10px 0 4px 0; color: #0f172a; }
    .data-table { width: 100%; border-collapse: collapse; font-size: 8.6pt; }
    .data-table th {
      background: #2859D6; color: #fff; text-align: left; padding: 5px 7px; font-weight: 600;
    }
    .data-table td { padding: 5px 7px; border-bottom: 1px solid #e2e8f0; vertical-align: top; }
    .data-table .sub { font-size: 7.2pt; color: #64748b; }
    .data-table .total-row td { background: #f1f5f9; font-weight: 700; border-top: 1px solid #94a3b8; }
    .num { text-align: right; white-space: nowrap; }
    .body-copy { margin: 2px 0 8px 0; color: #1e293b; font-size: 9.2pt; }
    .glp1-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; margin-top: 10px; }
    .info-box {
      border: 1px solid #e2e8f0; border-radius: 6px; padding: 8px 10px; background: #f8fafc;
    }
    .info-box.wide { grid-column: 1 / -1; }
    .info-box h4 { margin: 0 0 3px 0; font-size: 8pt; text-transform: uppercase; color: #2859D6; }
    .info-box p { margin: 0; font-size: 8.5pt; color: #334155; }
    .foot-notes {
      margin-top: 12px; padding-top: 8px; border-top: 1px solid #cbd5e1;
      font-size: 7.8pt; color: #475569;
    }
    .foot-notes p { margin: 2px 0; }
  </style>
</head>
<body>
  <section class="page cover">
    <div>
      <div class="brand">MyFit<span>PenPal</span> · satortenet</div>
      ${
        allApproved
          ? ''
          : '<div class="status-banner">Rascunho de revisão · Teste físico e assinatura CRN pendentes</div>'
      }
      <h1>${esc(EDITORIAL_COLLECTION_META.title)}</h1>
      <p class="subtitle">${esc(EDITORIAL_COLLECTION_META.subtitle)}</p>
      <p class="audience">${esc(EDITORIAL_COLLECTION_META.audience)} Valores abaixo calculados diretamente dos códigos TACO 4ª ed. e TBCA (USP/FoRC) por soma dos ingredientes antes do preparo.</p>

      <table class="summary-table">
        <thead>
          <tr>
            <th>ID</th>
            <th>Preparação</th>
            <th class="num">Peso</th>
            <th class="num">kcal</th>
            <th class="num">Proteína</th>
            <th class="num">Carb.</th>
            <th class="num">Gord.</th>
          </tr>
        </thead>
        <tbody>${summaryRows}</tbody>
      </table>
    </div>

    <div>
      <div class="safety">
        <strong>Aviso importante:</strong> ${esc(EDITORIAL_COLLECTION_META.safetyNote)}
      </div>
      <div class="refs">
        <strong>Fontes técnicas e culinárias:</strong>
        <ul>${EDITORIAL_COLLECTION_META.references.map((ref) => `<li>${esc(ref)}</li>`).join('')}</ul>
      </div>
    </div>
  </section>

  ${recipePages}
</body>
</html>`;
}

async function main() {
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  const browser = await chromium.launch({
    executablePath: fs.existsSync(CHROME_EXEC) ? CHROME_EXEC : undefined,
    args: ['--no-sandbox'],
  });
  try {
    const page = await browser.newPage();
    await page.setContent(buildHtml(), { waitUntil: 'load' });
    await page.pdf({
      path: outPath,
      format: 'A4',
      printBackground: true,
      displayHeaderFooter: true,
      headerTemplate: '<div></div>',
      footerTemplate:
        '<div style="font-size:7px;color:#64748b;width:100%;padding:0 14mm;display:flex;justify-content:space-between;font-family:Arial,sans-serif;"><span>MyFitPenPal · 10 cafés da manhã práticos</span><span>Página <span class="pageNumber"></span> de <span class="totalPages"></span></span></div>',
      margin: { top: '12mm', right: '12mm', bottom: '15mm', left: '12mm' },
    });
    const stat = fs.statSync(outPath);
    console.log(`PDF gerado: ${outPath} (${Math.round(stat.size / 1024)} KB, allApproved=${allApproved})`);
  } finally {
    await browser.close();
  }
}

main().catch((err) => {
  console.error('Erro ao gerar PDF editorial:', err);
  process.exit(1);
});
