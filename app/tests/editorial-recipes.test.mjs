import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  EDITORIAL_COLLECTION_META,
  EDITORIAL_RECIPE_CANDIDATES,
  computeRecipeNutrition,
  getPendingPublicationChecks,
  getPublishedEditorialRecipes,
} from '../src/editorial-recipes.mjs';
import {
  ALMOCOS_COLLECTION_META,
  ALMOCOS_RECIPE_CANDIDATES,
} from '../src/editorial-recipes-almocos.mjs';
import {
  LANCHES_COLLECTION_META,
  LANCHES_RECIPE_CANDIDATES,
} from '../src/editorial-recipes-lanches.mjs';
import {
  EDITORIAL_COLLECTIONS,
  getEditorialCollection,
} from '../src/editorial-collections.mjs';
import { buildCollectionHtml, cleanCulinaryNote } from '../scripts/generate-editorial-pdf.mjs';

test('colecao contem exatamente 10 fichas GLP-1 bloqueadas ate teste fisico e revisao', () => {
  assert.equal(EDITORIAL_RECIPE_CANDIDATES.length, 10);
  const ids = EDITORIAL_RECIPE_CANDIDATES.map((r) => r.id);
  assert.deepEqual(ids, ['CM01', 'CM02', 'CM03', 'CM04', 'CM05', 'CM06', 'CM07', 'CM08', 'CM09', 'CM10']);
  assert.equal(getPublishedEditorialRecipes().length, 0);

  for (const recipe of EDITORIAL_RECIPE_CANDIDATES) {
    assert.equal(recipe.collectionId, EDITORIAL_COLLECTION_META.id);
    assert.equal(recipe.status, 'draft_test');
    assert.equal(recipe.testedInKitchen, false);
    assert.equal(recipe.reviewedBy, null);
    assert.equal(recipe.yieldPortions, null);
    assert.ok(recipe.glp1Profile?.focusTags?.length >= 2, `Sem focusTags GLP-1 em ${recipe.id}`);
    assert.ok(recipe.glp1Profile?.scenario, `Sem scenario GLP-1 em ${recipe.id}`);
    assert.ok(recipe.glp1Profile?.portionGuidance, `Sem portionGuidance GLP-1 em ${recipe.id}`);
    assert.ok(recipe.glp1Profile?.toleranceNotes, `Sem toleranceNotes GLP-1 em ${recipe.id}`);
    assert.ok(recipe.allergens?.length >= 1, `Sem alergênicos em ${recipe.id}`);
    assert.ok(recipe.sourceRef, `Sem sourceRef em ${recipe.id}`);
  }

  const almostReady = [
    {
      ...EDITORIAL_RECIPE_CANDIDATES[0],
      status: 'approved',
      testedInKitchen: false,
      yieldPortions: 1,
      reviewedBy: 'Nutricionista CRN 0000',
    },
    {
      ...EDITORIAL_RECIPE_CANDIDATES[0],
      id: 'CM01-NO-REVIEW',
      status: 'approved',
      testedInKitchen: true,
      yieldPortions: 1,
      reviewedBy: null,
    },
    {
      ...EDITORIAL_RECIPE_CANDIDATES[0],
      id: 'CM01-READY',
      status: 'approved',
      testedInKitchen: true,
      yieldPortions: 1,
      reviewedBy: 'Nutricionista CRN 0000',
      reviewedAt: '2026-12-26',
    },
  ];

  const published = getPublishedEditorialRecipes(almostReady);
  assert.equal(published.length, 1);
  assert.equal(published[0].id, 'CM01-READY');
});

test('todas as 10 fichas calculam macros TACO/TBCA reais sem codigo ausente', () => {
  for (const recipe of EDITORIAL_RECIPE_CANDIDATES) {
    const n = computeRecipeNutrition(recipe);
    assert.ok(Number.isFinite(n.energy_kcal) && n.energy_kcal > 100, `kcal inválido em ${recipe.id}: ${n.energy_kcal}`);
    assert.ok(Number.isFinite(n.protein_g) && n.protein_g > 5, `proteína inválida em ${recipe.id}: ${n.protein_g}`);
    assert.ok(Number.isFinite(n.carbs_g) && n.carbs_g >= 0, `carbo inválido em ${recipe.id}: ${n.carbs_g}`);
    assert.ok(Number.isFinite(n.fat_g) && n.fat_g >= 0, `gordura inválida em ${recipe.id}: ${n.fat_g}`);
  }

  const cm01 = EDITORIAL_RECIPE_CANDIDATES.find((r) => r.id === 'CM01');
  const n1 = computeRecipeNutrition(cm01);
  assert.ok(Math.abs(n1.energy_kcal - 228.7) < 0.5, `kcal=${n1.energy_kcal}`);
  assert.ok(Math.abs(n1.protein_g - 10.32) < 0.1, `prot=${n1.protein_g}`);
  assert.ok(Math.abs(n1.carbs_g - 34.92) < 0.2, `carb=${n1.carbs_g}`);
  assert.ok(Math.abs(n1.fat_g - 6.23) < 0.1, `fat=${n1.fat_g}`);

  const pending = getPendingPublicationChecks(cm01);
  assert.ok(pending.length >= 3);
  assert.ok(pending.some((p) => p.includes('cozinha')));
});

test('conformidade editorial: zero marcas comerciais, promessas clinicas ou travessao', () => {
  const combined = JSON.stringify({
    meta: EDITORIAL_COLLECTION_META,
    recipes: EDITORIAL_RECIPE_CANDIDATES,
  }).toLowerCase();

  for (const forbidden of [
    'ozempic',
    'mounjaro',
    'wegovy',
    'saxenda',
    'garante emagrecimento',
    'evita flacidez',
    'cura enjoo',
    'acaba com o enjoo',
    'ajuste a dose',
    'interrompa a medicacao',
  ]) {
    assert.equal(combined.includes(forbidden), false, `Termo proibido encontrado: ${forbidden}`);
  }
});

test('computeRecipeNutrition falha explicitamente quando codigo TACO/TBCA nao existe', () => {
  assert.throws(
    () =>
      computeRecipeNutrition({
        ingredients: [{ foodId: 'a999999', grams: 100 }],
      }),
    /ausente/,
  );
});

test('registro multi-colecao encontra cafe-da-manha-10 e falha em id invalido', () => {
  assert.ok(EDITORIAL_COLLECTIONS.length >= 1);
  const col = getEditorialCollection('cafe-da-manha-10');
  assert.equal(col.id, 'cafe-da-manha-10');
  assert.equal(col.recipes.length, 10);
  assert.throws(() => getEditorialCollection('inexistente'), /não encontrada/);
});

test('qualidade de texto: zero travessao, zero typo amasar e >= 2 passos em cada receita', () => {
  const raw = JSON.stringify({
    meta: EDITORIAL_COLLECTION_META,
    recipes: EDITORIAL_RECIPE_CANDIDATES,
  });
  assert.equal(raw.includes('\u2014'), false, 'Encontrado travessão (em-dash) em editorial-recipes');
  assert.equal(raw.toLowerCase().includes('amasar'), false, 'Encontrado typo "amasar"');

  for (const r of EDITORIAL_RECIPE_CANDIDATES) {
    const steps = r.method
      .split(/(?<=\.)\s+/)
      .map((s) => s.trim())
      .filter(Boolean);
    assert.ok(steps.length >= 2, `Receita ${r.id} possui menos de 2 passos: ${steps.length}`);
  }

  assert.equal(cleanCulinaryNote('aveia em flocos crua'), 'Aveia em flocos');
  assert.equal(cleanCulinaryNote('cenoura crua ralada fina'), 'Cenoura ralada fina');
});

test('edicao consumer do HTML PDF omite strings internas e exibe foco em rotina com canetas', () => {
  const col = getEditorialCollection('cafe-da-manha-10');
  const html = buildCollectionHtml(col, { edition: 'consumer' });
  for (const internal of [
    'Edição de revisão interna',
    'docs/commercial/photos',
    'assinatura CRN pendentes',
    'teste físico em cozinha',
  ]) {
    assert.equal(html.includes(internal), false, `Texto interno vazou na edição consumer: ${internal}`);
  }
  assert.ok(html.includes('Na rotina com canetas'));
  assert.ok(html.includes('Guia culinário educativo'));
  for (let i = 1; i <= 10; i += 1) {
    const code = `CM${String(i).padStart(2, '0')}`;
    assert.ok(html.includes(code), `Código ausente no HTML: ${code}`);
  }
});

test('PDF 2 (almocos-jantares-10): 10 fichas TACO validas, compliance e HTML consumer limpo', () => {
  assert.equal(ALMOCOS_RECIPE_CANDIDATES.length, 10);
  const ids = ALMOCOS_RECIPE_CANDIDATES.map((r) => r.id);
  assert.deepEqual(ids, ['AJ01', 'AJ02', 'AJ03', 'AJ04', 'AJ05', 'AJ06', 'AJ07', 'AJ08', 'AJ09', 'AJ10']);
  assert.equal(getPublishedEditorialRecipes(ALMOCOS_RECIPE_CANDIDATES).length, 0);

  const raw = JSON.stringify({ meta: ALMOCOS_COLLECTION_META, recipes: ALMOCOS_RECIPE_CANDIDATES });
  assert.equal(raw.includes('\u2014'), false, 'Encontrado travessão (em-dash) em editorial-recipes-almocos');
  const lower = raw.toLowerCase();
  for (const forbidden of ['ozempic', 'mounjaro', 'wegovy', 'saxenda', 'garante emagrecimento', 'evita flacidez', 'cura enjoo']) {
    assert.equal(lower.includes(forbidden), false, `Termo proibido encontrado em AJ: ${forbidden}`);
  }

  for (const r of ALMOCOS_RECIPE_CANDIDATES) {
    const n = computeRecipeNutrition(r);
    assert.ok(Number.isFinite(n.energy_kcal) && n.energy_kcal > 120, `kcal inválido em ${r.id}: ${n.energy_kcal}`);
    assert.ok(Number.isFinite(n.protein_g) && n.protein_g > 12, `proteína inválida em ${r.id}: ${n.protein_g}`);
    assert.ok(r.allergens?.length >= 1, `Sem alergênicos em ${r.id}`);
    const steps = r.method.split(/(?<=\.)\s+/).map((s) => s.trim()).filter(Boolean);
    assert.ok(steps.length >= 2, `Receita ${r.id} possui menos de 2 passos`);
  }

  const col = getEditorialCollection('almocos-jantares-10');
  const html = buildCollectionHtml(col, { edition: 'consumer' });
  for (const internal of ['Edição de revisão interna', 'docs/commercial/photos', 'assinatura CRN pendentes', 'teste físico em cozinha']) {
    assert.equal(html.includes(internal), false, `Texto interno vazou no PDF 2: ${internal}`);
  }
  assert.ok(html.includes('Na rotina com canetas'));
  for (const id of ids) {
    assert.ok(html.includes(id), `Código ausente no HTML do PDF 2: ${id}`);
  }
});

test('PDF 3 (lanches-shakes-10): 10 fichas TACO/TBCA validas, compliance e HTML consumer limpo', () => {
  assert.equal(LANCHES_RECIPE_CANDIDATES.length, 10);
  const ids = LANCHES_RECIPE_CANDIDATES.map((r) => r.id);
  assert.deepEqual(ids, ['LN01', 'LN02', 'LN03', 'LN04', 'LN05', 'LN06', 'LN07', 'LN08', 'LN09', 'LN10']);
  assert.equal(getPublishedEditorialRecipes(LANCHES_RECIPE_CANDIDATES).length, 0);

  const raw = JSON.stringify({ meta: LANCHES_COLLECTION_META, recipes: LANCHES_RECIPE_CANDIDATES });
  assert.equal(raw.includes('\u2014'), false, 'Encontrado travessão (em-dash) em editorial-recipes-lanches');
  const lower = raw.toLowerCase();
  for (const forbidden of ['ozempic', 'mounjaro', 'wegovy', 'saxenda', 'garante emagrecimento', 'evita flacidez', 'cura enjoo']) {
    assert.equal(lower.includes(forbidden), false, `Termo proibido encontrado em LN: ${forbidden}`);
  }

  for (const r of LANCHES_RECIPE_CANDIDATES) {
    const n = computeRecipeNutrition(r);
    assert.ok(Number.isFinite(n.energy_kcal) && n.energy_kcal > 120, `kcal inválido em ${r.id}: ${n.energy_kcal}`);
    assert.ok(Number.isFinite(n.protein_g) && n.protein_g > 5, `proteína inválida em ${r.id}: ${n.protein_g}`);
    assert.ok(r.allergens?.length >= 1, `Sem alergênicos em ${r.id}`);
    const steps = r.method.split(/(?<=\.)\s+/).map((s) => s.trim()).filter(Boolean);
    assert.ok(steps.length >= 2, `Receita ${r.id} possui menos de 2 passos`);
  }

  const col = getEditorialCollection('lanches-shakes-10');
  const html = buildCollectionHtml(col, { edition: 'consumer' });
  for (const internal of ['Edição de revisão interna', 'docs/commercial/photos', 'assinatura CRN pendentes', 'teste físico em cozinha']) {
    assert.equal(html.includes(internal), false, `Texto interno vazou no PDF 3: ${internal}`);
  }
  assert.ok(html.includes('Na rotina com canetas'));
  for (const id of ids) {
    assert.ok(html.includes(id), `Código ausente no HTML do PDF 3: ${id}`);
  }
});
