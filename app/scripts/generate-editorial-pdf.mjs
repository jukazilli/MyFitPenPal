import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';
import {
  EDITORIAL_COLLECTIONS,
  getEditorialCollection,
} from '../src/editorial-collections.mjs';
import { computeRecipeNutrition } from '../src/editorial-recipes.mjs';
import { format, getFood } from '../src/model.mjs';

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const appDir = path.resolve(scriptDir, '..');
const repoDir = path.resolve(appDir, '..');
const defaultOutDir = path.join(repoDir, 'docs', 'commercial', 'pdfs');
const overridePhotosDir = path.join(repoDir, 'docs', 'commercial', 'photos');
const poppinsDir = path.join(appDir, 'node_modules', '@fontsource', 'poppins', 'files');

const CHROME_EXEC =
  'C:/Users/juliano.pedroso/AppData/Local/ms-playwright/chromium-1260/chrome-win64/chrome.exe';

const esc = (value) =>
  String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

const MIME_BY_EXT = {
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
};

function fileToDataUri(filePath) {
  const ext = path.extname(filePath).toLowerCase();
  const mime = MIME_BY_EXT[ext] || 'application/octet-stream';
  const buf = fs.readFileSync(filePath);
  return `data:${mime};base64,${buf.toString('base64')}`;
}

function loadRecipePhoto(id, assetsDir) {
  const exts = ['.jpg', '.jpeg', '.png', '.webp'];
  for (const ext of exts) {
    const candidate = path.join(overridePhotosDir, `${id}${ext}`);
    if (fs.existsSync(candidate)) {
      return { src: fileToDataUri(candidate), isIllustrative: false };
    }
  }
  for (const ext of exts) {
    const previewPath = path.join(assetsDir, `${id.toLowerCase()}${ext}`);
    if (fs.existsSync(previewPath)) {
      return { src: fileToDataUri(previewPath), isIllustrative: true };
    }
  }
  return null;
}

function buildFontFacesCss() {
  const specs = [
    { weight: 300, style: 'normal', subset: 'latin' },
    { weight: 300, style: 'normal', subset: 'latin-ext' },
    { weight: 400, style: 'normal', subset: 'latin' },
    { weight: 400, style: 'normal', subset: 'latin-ext' },
    { weight: 400, style: 'italic', subset: 'latin' },
    { weight: 400, style: 'italic', subset: 'latin-ext' },
    { weight: 500, style: 'normal', subset: 'latin' },
    { weight: 500, style: 'normal', subset: 'latin-ext' },
    { weight: 600, style: 'normal', subset: 'latin' },
    { weight: 600, style: 'normal', subset: 'latin-ext' },
    { weight: 700, style: 'normal', subset: 'latin' },
    { weight: 700, style: 'normal', subset: 'latin-ext' },
  ];

  const ranges = {
    latin:
      'U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD',
    'latin-ext':
      'U+0100-02BA, U+02BD-02C5, U+02C7-02CC, U+02CE-02D7, U+02DD-02FF, U+0304, U+0308, U+0329, U+1D00-1DBF, U+1E00-1E9F, U+1EF2-1EFF, U+2020, U+20A0-20AB, U+20AD-20C0, U+2113, U+2C60-2C7F, U+A720-A7FF',
  };

  return specs
    .map(({ weight, style, subset }) => {
      const file = path.join(poppinsDir, `poppins-${subset}-${weight}-${style}.woff2`);
      const base64 = fs.readFileSync(file).toString('base64');
      return `@font-face{font-family:'Poppins';font-style:${style};font-weight:${weight};font-display:block;src:url(data:font/woff2;base64,${base64}) format('woff2');unicode-range:${ranges[subset]};}`;
    })
    .join('\n');
}

export function cleanCulinaryNote(note, fallbackName) {
  let text = String(note || fallbackName || '').trim();
  text = text
    .replace(/\s*\(\s*refer[êe]ncia\s+TBCA[^)]*\)/gi, '')
    .replace(/\s*\(\s*confirmar\s+r[óo]tulo\s*\)/gi, '')
    .replace(/\s*,\s*cru[ao]\b/gi, '')
    .replace(/\s+\bcru[ao]\b/gi, '')
    .replace(/\s{2,}/g, ' ')
    .replace(/\s+([,.;])/g, '$1')
    .trim();
  if (!text) text = String(fallbackName || '').trim();
  return text.charAt(0).toUpperCase() + text.slice(1);
}

function splitMethodSteps(method) {
  return String(method || '')
    .split(/(?<=\.)\s+/)
    .map((s) => s.trim())
    .filter(Boolean);
}

function pad2(num) {
  return String(num).padStart(2, '0');
}

const ICONS = {
  brand: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/><path d="M3.22 12H9.5l.5-1 2 4.5 2-7 1.5 3.5h5.27"/></svg>`,
  alert: `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>`,
  shield: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/><path d="m9 12 2 2 4-4"/></svg>`,
  smartphone: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect width="14" height="20" x="5" y="2" rx="2" ry="2"/><path d="M12 18h.01"/></svg>`,
  checkSquare: `<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect width="18" height="18" x="3" y="3" rx="2"/></svg>`,
};

function renderBrandLockup({ light = false } = {}) {
  const accentClass = light ? 'brand-lockup--light' : 'brand-lockup--dark';
  return `<div class="brand-lockup ${accentClass}"><span class="brand-mark">${ICONS.brand}</span><span class="brand-name">MyFit<strong>PenPal</strong></span></div>`;
}

export function buildCollectionHtml(collection, { edition = 'consumer' } = {}) {
  if (edition !== 'consumer' && edition !== 'review') {
    throw new Error(`Edição inválida: "${edition}". Use "consumer" ou "review".`);
  }

  const isReview = edition === 'review';
  const recipes = collection.recipes;
  const meta = collection.meta;
  const assetsDir = path.join(scriptDir, collection.assetsSubdir);
  const coverHeroPath = path.join(repoDir, collection.coverHeroRelPath);
  const fontCss = buildFontFacesCss();
  const coverHeroUri = fs.existsSync(coverHeroPath) ? fileToDataUri(coverHeroPath) : '';

  const allApproved =
    recipes.length > 0 &&
    recipes.every(
      (r) =>
        r.status === 'approved' &&
        r.testedInKitchen === true &&
        typeof r.reviewedBy === 'string' &&
        r.reviewedBy.trim().length > 0 &&
        typeof r.yieldPortions === 'number' &&
        r.yieldPortions > 0,
    );

  const renderFooter = (pageNum) => {
    const statusTag = isReview && !allApproved ? ' · Edição de revisão interna' : '';
    return `
      <footer class="folio-footer">
        <span>MyFitPenPal · ${esc(collection.title)}${statusTag}</span>
        <span class="folio-num">${pad2(pageNum)}</span>
      </footer>`;
  };

  const tocRows = recipes
    .map((r, idx) => {
      const n = computeRecipeNutrition(r);
      const chapter = pad2(idx + 1);
      const pageNum = pad2(idx + 3);
      const kicker = collection.categoryKickers?.[r.id] || 'Preparo prático';
      return `
        <div class="toc-row">
          <div class="toc-ch">${chapter}</div>
          <div class="toc-main">
            <div class="toc-title">${esc(r.name)}</div>
            <div class="toc-kicker">${esc(kicker)}</div>
          </div>
          <div class="toc-metric">${format(n.energy_kcal, 0)} <span>kcal</span></div>
          <div class="toc-metric toc-metric--prot">${format(n.protein_g, 1)} <span>g prot</span></div>
          <div class="toc-pg">p. ${pageNum}</div>
        </div>`;
    })
    .join('');

  const quickGuideCards = (collection.quickGuideGroups ?? [])
    .map(
      (g) => `
        <div class="guide-card">
          <div class="guide-nums">${g.items.map((num) => `<span>${esc(num)}</span>`).join('')}</div>
          <h4>${esc(g.label)}</h4>
          <p>${esc(g.desc)}</p>
        </div>`,
    )
    .join('');

  const recipePages = recipes
    .map((r, idx) => {
      const n = computeRecipeNutrition(r);
      const totalGrams = r.ingredients.reduce((acc, i) => acc + i.grams, 0);
      const chapter = pad2(idx + 1);
      const pageNum = idx + 3;
      const kicker = collection.categoryKickers?.[r.id] || 'Preparo prático';
      const photo = loadRecipePhoto(r.id, assetsDir);

      const ingredientItems = r.ingredients
        .map((ing) => {
          const food = getFood(ing.foodId);
          const kcal = (food.energy_kcal * ing.grams) / 100;
          const prot = (food.protein_g * ing.grams) / 100;
          const label = cleanCulinaryNote(ing.note, food.name);
          return `
            <li class="ing-item">
              <div class="ing-weight">${format(ing.grams, 0)} g</div>
              <div class="ing-copy">
                <div class="ing-name">${esc(label)}</div>
                <div class="ing-sub">${format(kcal, 0)} kcal · ${format(prot, 1)} g prot</div>
              </div>
            </li>`;
        })
        .join('');

      const steps = splitMethodSteps(r.method);
      const stepItems = steps
        .map(
          (step, sIdx) => `
            <li class="step-item">
              <span class="step-num">${pad2(sIdx + 1)}</span>
              <p>${esc(step)}</p>
            </li>`,
        )
        .join('');

      const tags = (r.glp1Profile?.focusTags ?? [])
        .slice(0, 4)
        .map((t) => `<span class="tag">${esc(t)}</span>`)
        .join('');

      const photoBlock = photo
        ? `
          <figure class="hero-figure">
            <div class="hero-frame">
              <img src="${photo.src}" alt="${esc(r.name)}" />
            </div>
            <figcaption>${photo.isIllustrative ? 'Imagem ilustrativa editorial' : 'Foto real do preparo'}</figcaption>
          </figure>`
        : `<div class="hero-figure hero-figure--empty">Imagem editorial em preparação</div>`;

      const bottomNote =
        isReview && !allApproved
          ? `<div class="review-note">Em revisão editorial · peso final cozido, rendimento em porções, foto própria e assinatura CRN pendentes antes da venda.</div>`
          : `<div class="consumer-note">Valores estimados pela soma dos ingredientes base (TACO/TBCA). Ajuste porções conforme orientação do seu médico ou nutricionista.</div>`;

      return `
        <section class="page recipe-page">
          <div class="page-inner">
            <div class="recipe-topbar">
              <span class="eyebrow">${esc(collection.topbarLabel)}</span>
              <span class="recipe-code">${esc(r.id)}</span>
            </div>

            <header class="recipe-hero">
              <div class="recipe-hero-text">
                <div class="chapter-num">${chapter}</div>
                <div class="kicker">${esc(kicker)}</div>
                <h2>${esc(r.name)}</h2>
                <p class="recipe-desc">${esc(r.description)}</p>
                <div class="tags">${tags}</div>
              </div>
              ${photoBlock}
            </header>

            <div class="macro-strip">
              <div class="macro-cell">
                <span class="macro-label">Porção base</span>
                <span class="macro-val">${format(totalGrams, 0)}<small>g</small></span>
              </div>
              <div class="macro-cell">
                <span class="macro-label">Energia</span>
                <span class="macro-val">${format(n.energy_kcal, 0)}<small>kcal</small></span>
              </div>
              <div class="macro-cell macro-cell--accent">
                <span class="macro-label">Proteína</span>
                <span class="macro-val">${format(n.protein_g, 1)}<small>g</small></span>
              </div>
              <div class="macro-cell">
                <span class="macro-label">Carboidratos</span>
                <span class="macro-val">${format(n.carbs_g, 1)}<small>g</small></span>
              </div>
              <div class="macro-cell">
                <span class="macro-label">Gorduras</span>
                <span class="macro-val">${format(n.fat_g, 1)}<small>g</small></span>
              </div>
            </div>

            <div class="editorial-cols">
              <aside class="col-ingredients">
                <h3 class="sec-kicker">Ingredientes</h3>
                <ul class="ing-list">${ingredientItems}</ul>
                <div class="ing-total">
                  <span>Total estimado</span>
                  <strong>${format(totalGrams, 0)} g · ${format(n.energy_kcal, 0)} kcal</strong>
                </div>
                <p class="ing-disclaimer">Cálculo pela soma dos ingredientes antes do preparo, sem gordura de untamento não pesada.</p>

                <div class="allergen-box">
                  <div class="allergen-head">${ICONS.alert}<span>Alergênicos</span></div>
                  <p>${esc(r.allergens.join(' · '))}</p>
                </div>
              </aside>

              <div class="col-method">
                <h3 class="sec-kicker">Modo de preparo</h3>
                <ol class="step-list">${stepItems}</ol>

                <div class="routine-panel">
                  <div class="routine-panel-kicker">Na rotina com canetas</div>
                  <div class="routine-entry">
                    <h4>Quando usar</h4>
                    <p>${esc(r.glp1Profile.scenario)}</p>
                  </div>
                  <div class="routine-entry">
                    <h4>Porção e ritmo</h4>
                    <p>${esc(r.glp1Profile.portionGuidance)}</p>
                  </div>
                  <div class="routine-entry">
                    <h4>Tolerância e observações</h4>
                    <p>${esc(r.glp1Profile.toleranceNotes)}</p>
                  </div>
                </div>

                ${bottomNote}
              </div>
            </div>
          </div>
          ${renderFooter(pageNum)}
        </section>`;
    })
    .join('');

  const recipeRefRows = recipes
    .map(
      (r, idx) => `
        <tr>
          <td class="ref-num">${pad2(idx + 1)} · ${esc(r.id)}</td>
          <td><strong>${esc(r.name)}</strong><div class="ref-src">${esc(r.sourceRef)}</div></td>
        </tr>`,
    )
    .join('');

  const colophonCard = isReview
    ? allApproved
      ? ''
      : `
        <div class="checklist-card">
          <div class="checklist-kicker">Checklist de validação pré-venda</div>
          <div class="checklist-grid">
            <div class="chk-item">${ICONS.checkSquare}<span>Executar teste físico das ${recipes.length} receitas e pesar o rendimento pronto</span></div>
            <div class="chk-item">${ICONS.checkSquare}<span>Registrar óleo/gordura de untamento se utilizado na frigideira</span></div>
            <div class="chk-item">${ICONS.checkSquare}<span>Substituir imagens ilustrativas em <code>docs/commercial/photos/${esc(recipes[0]?.id ?? '')}–${esc(recipes[recipes.length - 1]?.id ?? '')}</code></span></div>
            <div class="chk-item">${ICONS.checkSquare}<span>Revisão e assinatura de nutricionista (CRN) antes de publicar</span></div>
          </div>
        </div>`
    : `
      <div class="checklist-card checklist-card--reader">
        <div class="checklist-kicker">${esc(collection.readerChecklistTitle || 'Como aproveitar melhor na rotina com canetas')}</div>
        <div class="checklist-grid">
          ${(collection.readerChecklist ?? [])
            .map((tip) => `<div class="chk-item">${ICONS.shield}<span>${esc(tip)}</span></div>`)
            .join('')}
        </div>
      </div>`;

  const coverMetaItems = (collection.coverMetaHighlights ?? [])
    .map((m) => `<div><strong>${esc(m.strong)}</strong><span>${esc(m.span)}</span></div>`)
    .join('');

  const coverFootline = isReview
    ? allApproved
      ? 'Edição comercial revisada'
      : '<span class="cover-status-dot"></span>Edição de revisão interna · Teste físico e assinatura CRN pendentes'
    : '<span class="cover-status-dot"></span>Guia culinário educativo · Base nutricional TACO/TBCA';

  const colophonPageNum = recipes.length + 3;

  return `<!doctype html>
<html lang="pt-BR">
<head>
  <meta charset="utf-8" />
  <title>${esc(collection.title)} · MyFitPenPal</title>
  <style>
    ${fontCss}

    @page { size: A4; margin: 0; }
    * { box-sizing: border-box; }
    html, body {
      margin: 0;
      padding: 0;
      background: #FFFFFF;
      color: #0D1526;
      font-family: 'Poppins', sans-serif;
      font-size: 9.2pt;
      line-height: 1.55;
      -webkit-font-smoothing: antialiased;
    }

    .page {
      width: 210mm;
      height: 297mm;
      position: relative;
      overflow: hidden;
      page-break-after: always;
      display: flex;
      flex-direction: column;
      background: #FFFFFF;
    }
    .page:last-child { page-break-after: auto; }

    .page-inner {
      flex: 1;
      display: flex;
      flex-direction: column;
      padding: 15mm 16mm 0 16mm;
      min-height: 0;
    }

    /* Brand Lockup */
    .brand-lockup {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      font-size: 11.5pt;
      letter-spacing: -0.025em;
    }
    .brand-lockup--light { color: #FFFFFF; }
    .brand-lockup--dark { color: #0D1526; }
    .brand-mark {
      width: 26px;
      height: 26px;
      border-radius: 7px;
      background: #1E4ED8;
      color: #FFFFFF;
      display: inline-flex;
      align-items: center;
      justify-content: center;
    }
    .brand-name { font-weight: 500; }
    .brand-name strong { font-weight: 700; }
    .brand-lockup--dark .brand-name strong { color: #1E4ED8; }

    /* Cover */
    .cover-photo {
      position: relative;
      width: 100%;
      height: 158mm;
      overflow: hidden;
      background: #EAE6DF;
    }
    .cover-photo img {
      width: 100%;
      height: 100%;
      object-fit: cover;
      object-position: center 46%;
      display: block;
    }
    .cover-scrim {
      position: absolute;
      inset: 0;
      background: linear-gradient(180deg, rgba(13,21,38,0.52) 0%, rgba(13,21,38,0.16) 28%, rgba(13,21,38,0) 56%);
    }
    .cover-topbar {
      position: absolute;
      top: 13mm;
      left: 16mm;
      right: 16mm;
      display: flex;
      align-items: center;
      justify-content: space-between;
      color: #FFFFFF;
    }
    .cover-edition {
      font-size: 7pt;
      font-weight: 500;
      letter-spacing: 0.16em;
      text-transform: uppercase;
      color: rgba(255,255,255,0.92);
    }

    .cover-body {
      flex: 1;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      padding: 13mm 16mm 13mm 16mm;
    }
    .cover-kicker {
      font-size: 7.4pt;
      font-weight: 600;
      letter-spacing: 0.15em;
      text-transform: uppercase;
      color: #1E4ED8;
      margin-bottom: 4mm;
    }
    .cover-body h1 {
      font-size: 35pt;
      font-weight: 700;
      line-height: 1.07;
      letter-spacing: -0.035em;
      margin: 0 0 3.5mm 0;
      color: #0D1526;
      max-width: 164mm;
    }
    .cover-subtitle {
      font-size: 13.5pt;
      font-weight: 400;
      color: #526075;
      margin: 0 0 5mm 0;
      letter-spacing: -0.015em;
    }
    .cover-lead {
      font-size: 9.8pt;
      line-height: 1.62;
      color: #334155;
      max-width: 148mm;
      margin: 0;
    }

    .cover-meta-bar {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 6mm;
      border-top: 0.75pt solid #DCE3EE;
      border-bottom: 0.75pt solid #DCE3EE;
      padding: 4.5mm 0;
      margin-bottom: 4mm;
    }
    .cover-meta-bar strong {
      display: block;
      font-size: 9pt;
      font-weight: 600;
      color: #0D1526;
    }
    .cover-meta-bar span {
      display: block;
      font-size: 7.4pt;
      color: #526075;
      margin-top: 1px;
    }
    .cover-footline {
      display: flex;
      justify-content: space-between;
      align-items: center;
      font-size: 7.1pt;
      color: #64748B;
      letter-spacing: 0.03em;
    }
    .cover-status-dot {
      display: inline-block;
      width: 6px;
      height: 6px;
      border-radius: 999px;
      background: #1E4ED8;
      margin-right: 6px;
      vertical-align: middle;
    }

    /* Running headers & footers */
    .recipe-topbar {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding-bottom: 4mm;
      border-bottom: 0.75pt solid #DCE3EE;
      margin-bottom: 7mm;
    }
    .eyebrow {
      font-size: 6.9pt;
      font-weight: 600;
      letter-spacing: 0.14em;
      text-transform: uppercase;
      color: #526075;
    }
    .recipe-code {
      font-size: 7pt;
      font-weight: 600;
      letter-spacing: 0.1em;
      color: #1E4ED8;
      font-variant-numeric: tabular-nums;
    }
    .folio-footer {
      height: 14mm;
      margin: 0 16mm;
      border-top: 0.75pt solid #DCE3EE;
      display: flex;
      align-items: center;
      justify-content: space-between;
      font-size: 7.1pt;
      color: #64748B;
      flex: none;
    }
    .folio-num {
      font-weight: 600;
      color: #0D1526;
      font-variant-numeric: tabular-nums;
      letter-spacing: 0.06em;
    }

    /* Page 2 — TOC */
    .toc-page .page-inner { padding-top: 13mm; }
    .toc-page .recipe-topbar { padding-bottom: 3mm; margin-bottom: 4.5mm; }
    .toc-header { margin-bottom: 4mm; text-align: left; }
    .toc-header h2 {
      font-size: 22pt;
      font-weight: 700;
      letter-spacing: -0.03em;
      line-height: 1.1;
      margin: 0 0 1.6mm 0;
    }
    .toc-header p {
      font-size: 8.6pt;
      color: #526075;
      margin: 0;
      max-width: 152mm;
      line-height: 1.46;
    }
    .toc-list {
      border-top: 0.75pt solid #0D1526;
      margin-bottom: 4.8mm;
    }
    .toc-row {
      display: grid;
      grid-template-columns: 11mm 1fr 19mm 22mm 13mm;
      align-items: center;
      gap: 3mm;
      padding: 2.15mm 0;
      border-bottom: 0.6pt solid #E6ECF4;
      text-align: left;
    }
    .toc-ch {
      font-size: 13.5pt;
      font-weight: 300;
      color: #1E4ED8;
      font-variant-numeric: tabular-nums;
      letter-spacing: -0.02em;
    }
    .toc-title {
      font-size: 9.3pt;
      font-weight: 600;
      color: #0D1526;
      line-height: 1.25;
    }
    .toc-kicker {
      font-size: 7pt;
      color: #64748B;
      margin-top: 1px;
    }
    .toc-metric {
      text-align: right;
      font-size: 8.5pt;
      font-weight: 500;
      color: #334155;
      font-variant-numeric: tabular-nums;
      white-space: nowrap;
    }
    .toc-metric span {
      font-size: 6.7pt;
      color: #64748B;
      font-weight: 400;
    }
    .toc-metric--prot {
      color: #1E4ED8;
      font-weight: 600;
    }
    .toc-pg {
      text-align: right;
      font-size: 7.4pt;
      font-weight: 500;
      color: #526075;
      font-variant-numeric: tabular-nums;
    }

    .guide-section-title {
      font-size: 7.4pt;
      font-weight: 600;
      letter-spacing: 0.14em;
      text-transform: uppercase;
      color: #1E4ED8;
      margin: 0 0 3mm 0;
    }
    .guide-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 3mm;
      margin-bottom: 3.8mm;
    }
    .guide-card {
      background: #F6F7F9;
      border: 0.75pt solid #E3E8F0;
      border-radius: 9px;
      padding: 3.2mm 4.2mm;
    }
    .guide-nums {
      display: flex;
      gap: 4px;
      margin-bottom: 2.2mm;
    }
    .guide-nums span {
      display: inline-block;
      min-width: 22px;
      text-align: center;
      padding: 1.5px 6px;
      border-radius: 999px;
      background: #FFFFFF;
      border: 0.75pt solid #CBD5E1;
      color: #1E4ED8;
      font-size: 7pt;
      font-weight: 600;
      font-variant-numeric: tabular-nums;
    }
    .guide-card h4 {
      margin: 0 0 1.2mm 0;
      font-size: 9pt;
      font-weight: 600;
      color: #0D1526;
    }
    .guide-card p {
      margin: 0;
      font-size: 7.6pt;
      line-height: 1.48;
      color: #526075;
    }

    .safety-inline {
      display: flex;
      gap: 3mm;
      align-items: flex-start;
      padding: 3mm 4.2mm;
      border-left: 2pt solid #1E4ED8;
      background: #F6F7F9;
      color: #334155;
      font-size: 7.3pt;
      line-height: 1.44;
      margin-top: auto;
      margin-bottom: 4.5mm;
    }
    .safety-inline svg { color: #1E4ED8; flex: none; margin-top: 1px; }

    /* Recipe Pages */
    .recipe-hero {
      display: grid;
      grid-template-columns: 1.08fr 1fr;
      gap: 8mm;
      align-items: start;
      margin-bottom: 7mm;
    }
    .chapter-num {
      font-size: 40pt;
      font-weight: 300;
      line-height: 0.92;
      letter-spacing: -0.04em;
      color: #1E4ED8;
      font-variant-numeric: tabular-nums;
      margin-bottom: 2.5mm;
    }
    .kicker {
      font-size: 7.2pt;
      font-weight: 600;
      letter-spacing: 0.13em;
      text-transform: uppercase;
      color: #526075;
      margin-bottom: 2.5mm;
    }
    .recipe-hero h2 {
      font-size: 19.5pt;
      font-weight: 700;
      line-height: 1.14;
      letter-spacing: -0.028em;
      color: #0D1526;
      margin: 0 0 3.5mm 0;
    }
    .recipe-desc {
      font-size: 9pt;
      line-height: 1.58;
      color: #475569;
      margin: 0 0 4.5mm 0;
    }
    .tags {
      display: flex;
      flex-wrap: wrap;
      gap: 4px;
    }
    .tag {
      font-size: 6.9pt;
      font-weight: 500;
      color: #334155;
      background: #F6F7F9;
      border: 0.75pt solid #DCE3EE;
      border-radius: 999px;
      padding: 2px 8px;
      text-transform: lowercase;
    }

    .hero-figure { margin: 0; }
    .hero-frame {
      width: 100%;
      aspect-ratio: 4 / 3;
      border-radius: 10px;
      overflow: hidden;
      background: #EAE6DF;
      border: 0.75pt solid #E3E8F0;
    }
    .hero-frame img {
      width: 100%;
      height: 100%;
      object-fit: cover;
      display: block;
    }
    .hero-figure figcaption {
      margin-top: 2mm;
      font-size: 6.6pt;
      color: #64748B;
      text-align: right;
      font-style: italic;
    }
    .hero-figure--empty {
      aspect-ratio: 4 / 3;
      border-radius: 10px;
      background: #F6F7F9;
      border: 0.75pt dashed #CBD5E1;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 8pt;
      color: #64748B;
    }

    /* Hairline Macro Strip */
    .macro-strip {
      display: grid;
      grid-template-columns: repeat(5, 1fr);
      border-top: 0.75pt solid #0D1526;
      border-bottom: 0.75pt solid #DCE3EE;
      padding: 4.2mm 0;
      margin-bottom: 7mm;
    }
    .macro-cell {
      display: flex;
      flex-direction: column;
      padding: 0 3mm;
      border-right: 0.6pt solid #E6ECF4;
    }
    .macro-cell:first-child { padding-left: 0; }
    .macro-cell:last-child { border-right: none; padding-right: 0; }
    .macro-label {
      font-size: 6.6pt;
      font-weight: 500;
      letter-spacing: 0.08em;
      text-transform: uppercase;
      color: #64748B;
      margin-bottom: 1.5mm;
    }
    .macro-val {
      font-size: 15.5pt;
      font-weight: 600;
      letter-spacing: -0.03em;
      color: #0D1526;
      font-variant-numeric: tabular-nums;
      line-height: 1.1;
    }
    .macro-val small {
      font-size: 7.5pt;
      font-weight: 400;
      color: #64748B;
      margin-left: 2px;
    }
    .macro-cell--accent .macro-label { color: #1E4ED8; }
    .macro-cell--accent .macro-val { color: #1E4ED8; }

    /* Two-column editorial body */
    .editorial-cols {
      display: grid;
      grid-template-columns: 0.92fr 1.28fr;
      gap: 9mm;
      flex: 1;
      align-content: start;
    }
    .sec-kicker {
      font-size: 7.2pt;
      font-weight: 600;
      letter-spacing: 0.14em;
      text-transform: uppercase;
      color: #1E4ED8;
      margin: 0 0 3.5mm 0;
      padding-bottom: 2mm;
      border-bottom: 0.75pt solid #DCE3EE;
    }

    .ing-list {
      list-style: none;
      margin: 0;
      padding: 0;
    }
    .ing-item {
      display: grid;
      grid-template-columns: 16mm 1fr;
      gap: 2.8mm;
      padding: 2.8mm 0;
      border-bottom: 0.6pt solid #EEF2F7;
      align-items: baseline;
    }
    .ing-weight {
      font-size: 8.6pt;
      font-weight: 600;
      color: #0D1526;
      font-variant-numeric: tabular-nums;
      white-space: nowrap;
    }
    .ing-name {
      font-size: 8.5pt;
      line-height: 1.42;
      color: #1E293B;
    }
    .ing-sub {
      font-size: 6.9pt;
      color: #64748B;
      margin-top: 1px;
      font-variant-numeric: tabular-nums;
    }
    .ing-total {
      display: flex;
      justify-content: space-between;
      align-items: baseline;
      padding: 3.2mm 0 1.8mm 0;
      border-top: 0.75pt solid #0D1526;
      margin-top: 1mm;
      font-size: 8pt;
      color: #334155;
    }
    .ing-total strong {
      font-weight: 600;
      color: #0D1526;
      font-variant-numeric: tabular-nums;
    }
    .ing-disclaimer {
      font-size: 6.8pt;
      line-height: 1.45;
      color: #64748B;
      margin: 0 0 5mm 0;
      font-style: italic;
    }

    .allergen-box {
      background: #F6F7F9;
      border: 0.75pt solid #E3E8F0;
      border-radius: 8px;
      padding: 3.4mm 4mm;
    }
    .allergen-head {
      display: flex;
      align-items: center;
      gap: 5px;
      font-size: 7pt;
      font-weight: 600;
      letter-spacing: 0.08em;
      text-transform: uppercase;
      color: #334155;
      margin-bottom: 1.4mm;
    }
    .allergen-head svg { color: #526075; }
    .allergen-box p {
      margin: 0;
      font-size: 7.7pt;
      line-height: 1.48;
      color: #475569;
    }

    /* Method steps */
    .step-list {
      list-style: none;
      margin: 0 0 5.5mm 0;
      padding: 0;
    }
    .step-item {
      display: grid;
      grid-template-columns: 8.5mm 1fr;
      gap: 2.5mm;
      margin-bottom: 3.4mm;
      align-items: start;
    }
    .step-num {
      font-size: 9pt;
      font-weight: 600;
      color: #1E4ED8;
      font-variant-numeric: tabular-nums;
      line-height: 1.5;
    }
    .step-item p {
      margin: 0;
      font-size: 8.85pt;
      line-height: 1.52;
      color: #1E293B;
    }

    .routine-panel {
      background: #F6F7F9;
      border-left: 2pt solid #1E4ED8;
      border-radius: 0 9px 9px 0;
      padding: 4.5mm 5mm;
    }
    .routine-panel-kicker {
      font-size: 7pt;
      font-weight: 600;
      letter-spacing: 0.14em;
      text-transform: uppercase;
      color: #1E4ED8;
      margin-bottom: 3mm;
    }
    .routine-entry { margin-bottom: 3mm; }
    .routine-entry:last-child { margin-bottom: 0; }
    .routine-entry h4 {
      margin: 0 0 0.8mm 0;
      font-size: 8pt;
      font-weight: 600;
      color: #0D1526;
    }
    .routine-entry p {
      margin: 0;
      font-size: 8pt;
      line-height: 1.48;
      color: #475569;
    }

    .review-note, .consumer-note {
      margin-top: 4mm;
      font-size: 6.9pt;
      line-height: 1.46;
      color: #64748B;
      font-style: italic;
    }

    /* Colophon Page */
    .colophon-page .page-inner { padding-top: 13mm; }
    .colophon-page .recipe-topbar { padding-bottom: 3mm; margin-bottom: 4.5mm; }
    .colophon-header h2 {
      font-size: 20pt;
      font-weight: 700;
      letter-spacing: -0.03em;
      margin: 0 0 1.2mm 0;
      line-height: 1.12;
    }
    .colophon-header p {
      font-size: 8.3pt;
      color: #526075;
      margin: 0 0 4mm 0;
    }
    .app-bridge {
      display: grid;
      grid-template-columns: auto 1fr;
      gap: 4mm;
      align-items: start;
      background: #0D1526;
      color: #FFFFFF;
      border-radius: 10px;
      padding: 4.2mm 5mm;
      margin-bottom: 4mm;
    }
    .app-bridge-icon {
      width: 32px;
      height: 32px;
      border-radius: 8px;
      background: #1E4ED8;
      display: flex;
      align-items: center;
      justify-content: center;
      color: #FFFFFF;
    }
    .app-bridge h3 {
      margin: 0 0 1mm 0;
      font-size: 9.8pt;
      font-weight: 600;
      letter-spacing: -0.015em;
    }
    .app-bridge p {
      margin: 0 0 1.4mm 0;
      font-size: 7.5pt;
      line-height: 1.44;
      color: #CBD5E1;
    }
    .app-bridge-url {
      font-size: 7.4pt;
      font-weight: 600;
      color: #93C5FD;
      letter-spacing: 0.02em;
    }

    .safety-box {
      padding: 3.2mm 4.5mm;
      border-left: 2pt solid #1E4ED8;
      background: #F6F7F9;
      margin-bottom: 4mm;
    }
    .safety-box h4 {
      margin: 0 0 0.8mm 0;
      font-size: 7.1pt;
      font-weight: 600;
      text-transform: uppercase;
      letter-spacing: 0.1em;
      color: #0D1526;
    }
    .safety-box p {
      margin: 0;
      font-size: 7.3pt;
      line-height: 1.44;
      color: #334155;
    }

    .colophon-page .sec-kicker {
      margin: 0 0 2.5mm 0;
      padding-bottom: 1.4mm;
    }
    .refs-list {
      margin: 0 0 3.8mm 0;
      padding-left: 4mm;
      font-size: 6.8pt;
      line-height: 1.38;
      color: #475569;
    }
    .refs-list li { margin-bottom: 0.8mm; }

    .ref-table {
      width: 100%;
      border-collapse: collapse;
      font-size: 6.5pt;
      margin-bottom: 3.5mm;
    }
    .ref-table td {
      padding: 1.25mm 2mm 1.25mm 0;
      border-bottom: 0.5pt solid #E6ECF4;
      vertical-align: top;
      line-height: 1.32;
    }
    .ref-table .ref-num {
      width: 19mm;
      font-weight: 600;
      color: #1E4ED8;
      white-space: nowrap;
      font-variant-numeric: tabular-nums;
    }
    .ref-table .ref-src { color: #64748B; }

    .checklist-card {
      background: #F6F7F9;
      border: 0.75pt solid #DCE3EE;
      border-radius: 9px;
      padding: 3.2mm 4.5mm;
      margin-top: auto;
      margin-bottom: 4mm;
    }
    .checklist-card--reader .chk-item svg { color: #1E4ED8; }
    .checklist-kicker {
      font-size: 6.7pt;
      font-weight: 600;
      letter-spacing: 0.13em;
      text-transform: uppercase;
      color: #1E4ED8;
      margin-bottom: 2mm;
    }
    .checklist-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 2mm 4.5mm;
    }
    .chk-item {
      display: flex;
      gap: 5px;
      align-items: flex-start;
      font-size: 6.7pt;
      line-height: 1.36;
      color: #334155;
    }
    .chk-item svg { color: #526075; flex: none; margin-top: 1px; }
    .chk-item code { font-size: 6.6pt; color: #0D1526; }
  </style>
</head>
<body>
  <!-- PAGE 1: FULL-BLEED EDITORIAL COVER -->
  <section class="page cover-page">
    <div class="cover-photo">
      ${coverHeroUri ? `<img src="${coverHeroUri}" alt="${esc(collection.coverHeroAlt)}" />` : ''}
      <div class="cover-scrim"></div>
      <div class="cover-topbar">
        ${renderBrandLockup({ light: true })}
        <span class="cover-edition">Coleção Rotina · Edição ${esc(collection.editionNumber)}</span>
      </div>
    </div>

    <div class="cover-body">
      <div>
        <div class="cover-kicker">${esc(collection.coverKicker)}</div>
        <h1>${esc(collection.title)}</h1>
        <p class="cover-subtitle">${esc(collection.subtitle)}</p>
        <p class="cover-lead">${esc(collection.lead)}</p>
      </div>

      <div>
        <div class="cover-meta-bar">${coverMetaItems}</div>
        <div class="cover-footline">
          <span>${coverFootline}</span>
          <span>satortenet · myfitpenpal</span>
        </div>
      </div>
    </div>
  </section>

  <!-- PAGE 2: SUMÁRIO EDITORIAL & GUIA RÁPIDO -->
  <section class="page toc-page">
    <div class="page-inner">
      <div class="recipe-topbar">
        ${renderBrandLockup({ light: false })}
        <span class="eyebrow">Índice &amp; escolha rápida</span>
      </div>

      <header class="toc-header">
        <h2>Sumário</h2>
        <p>${esc(collection.tocIntro)}</p>
      </header>

      <div class="toc-list">${tocRows}</div>

      <h3 class="guide-section-title">Como escolher conforme o apetite do dia</h3>
      <div class="guide-grid">${quickGuideCards}</div>

      <div class="safety-inline">
        ${ICONS.shield}
        <span><strong>Aviso importante:</strong> ${esc(meta.safetyNote)}</span>
      </div>
    </div>
    ${renderFooter(2)}
  </section>

  <!-- RECIPE SPREADS -->
  ${recipePages}

  <!-- FINAL PAGE: COLOFÃO EDITORIAL & FONTES -->
  <section class="page colophon-page">
    <div class="page-inner">
      <div class="recipe-topbar">
        ${renderBrandLockup({ light: false })}
        <span class="eyebrow">Colofão &amp; referências</span>
      </div>

      <header class="colophon-header">
        <h2>Notas e fontes técnicas</h2>
        <p>Rastreabilidade nutricional, orientações de segurança e continuidade da sua rotina no aplicativo.</p>
      </header>

      <div class="app-bridge">
        <div class="app-bridge-icon">${ICONS.smartphone}</div>
        <div>
          <h3>Registre e adapte sua rotina no MyFitPenPal</h3>
          <p>No aplicativo você ajusta gramaturas conforme a orientação recebida, salva suas preparações favoritas, acompanha refeições consumidas e organiza lembretes em um único lugar, sem anúncios.</p>
          <div class="app-bridge-url">myfitpenpal.satortenet.com</div>
        </div>
      </div>

      <div class="safety-box">
        <h4>Aviso de segurança e uso responsável</h4>
        <p>${esc(meta.safetyNote)}</p>
      </div>

      <h3 class="sec-kicker">Fontes técnicas e culinárias</h3>
      <ul class="refs-list">${meta.references.map((ref) => `<li>${esc(ref)}</li>`).join('')}</ul>

      <h3 class="sec-kicker">Rastreabilidade por preparação</h3>
      <table class="ref-table">
        <tbody>${recipeRefRows}</tbody>
      </table>

      ${colophonCard}
    </div>
    ${renderFooter(colophonPageNum)}
  </section>
</body>
</html>`;
}

function parseArg(name, fallback) {
  const prefix = `--${name}=`;
  const hit = process.argv.find((a) => a.startsWith(prefix));
  return hit ? hit.slice(prefix.length).trim() : fallback;
}

async function main() {
  const collectionFlag = parseArg('collection', 'cafe-da-manha-10');
  const edition = parseArg('edition', 'consumer');
  const outDir = path.resolve(parseArg('out-dir', defaultOutDir));

  const targets =
    collectionFlag === 'all' ? EDITORIAL_COLLECTIONS : [getEditorialCollection(collectionFlag)];

  fs.mkdirSync(outDir, { recursive: true });
  const req = createRequire(import.meta.url);
  const { chromium } = req('C:/projetos/7venbox/apps/painel/node_modules/@playwright/test');

  const browser = await chromium.launch({
    executablePath: fs.existsSync(CHROME_EXEC) ? CHROME_EXEC : undefined,
    args: ['--no-sandbox'],
  });
  try {
    for (const collection of targets) {
      const fileName =
        edition === 'review' ? `rascunho-revisao-${collection.outFileName}` : collection.outFileName;
      const outPath = path.join(outDir, fileName);
      const page = await browser.newPage();
      await page.setContent(buildCollectionHtml(collection, { edition }), { waitUntil: 'load' });
      await page.evaluate(() => document.fonts.ready);
      await page.pdf({
        path: outPath,
        format: 'A4',
        printBackground: true,
        preferCSSPageSize: true,
        margin: { top: '0mm', right: '0mm', bottom: '0mm', left: '0mm' },
      });
      await page.close();
      const stat = fs.statSync(outPath);
      console.log(
        `PDF gerado [${collection.id} | ${edition}]: ${outPath} (${Math.round(stat.size / 1024)} KB, ${collection.recipes.length + 3} páginas)`,
      );
    }
  } finally {
    await browser.close();
  }
}

const isEntrypoint =
  process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;

if (isEntrypoint) {
  main().catch((err) => {
    console.error('Erro ao gerar PDF editorial:', err);
    process.exit(1);
  });
}
