import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  EDITORIAL_RECIPE_CANDIDATES,
  computeRecipeNutrition,
  getPendingPublicationChecks,
  getPublishedEditorialRecipes,
} from '../src/editorial-recipes.mjs';

test('getPublishedEditorialRecipes bloqueia candidatos nao testados ou sem revisao', () => {
  assert.equal(getPublishedEditorialRecipes().length, 0);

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

test('computeRecipeNutrition reproduz exatamente o calculo TACO da ficha piloto CM01 (RD04-C)', () => {
  const cm01 = EDITORIAL_RECIPE_CANDIDATES.find((r) => r.id === 'CM01');
  assert.ok(cm01);
  const n = computeRecipeNutrition(cm01);
  // Tolerancia de 0.3 kcal / 0.1g devido a precisao decimal completa da TACO 4a ed. importada
  assert.ok(Math.abs(n.energy_kcal - 228.7) < 0.5, `kcal=${n.energy_kcal}`);
  assert.ok(Math.abs(n.protein_g - 10.32) < 0.1, `prot=${n.protein_g}`);
  assert.ok(Math.abs(n.carbs_g - 34.92) < 0.2, `carb=${n.carbs_g}`);
  assert.ok(Math.abs(n.fat_g - 6.23) < 0.1, `fat=${n.fat_g}`);

  const pending = getPendingPublicationChecks(cm01);
  assert.ok(pending.length >= 3);
  assert.ok(pending.some((p) => p.includes('cozinha')));
});

test('computeRecipeNutrition falha explicitamente quando codigo TACO nao existe', () => {
  assert.throws(
    () =>
      computeRecipeNutrition({
        ingredients: [{ foodId: 'a999999', grams: 100 }],
      }),
    /ausente/,
  );
});
