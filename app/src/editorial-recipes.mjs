import { calculate, getFood, totals } from './model.mjs';

/**
 * Editorial recipe catalog with strict publication gating.
 * A recipe can ONLY appear as published when it has been physically cooked,
 * measured, and reviewed by a qualified professional (`status === 'approved'`,
 * `testedInKitchen === true`, and non-empty `reviewedBy`).
 */
export const EDITORIAL_RECIPE_CANDIDATES = [
  {
    id: 'CM01',
    collectionId: 'cafe-da-manha-10',
    status: 'draft_test',
    name: 'Panqueca de banana com aveia',
    description: 'Preparo de frigideira com banana prata, ovo e aveia em flocos.',
    ingredients: [
      { foodId: 'a182', grams: 80, note: 'banana prata madura sem casca' },
      { foodId: 'a489', grams: 50, note: 'ovo de galinha inteiro sem casca' },
      { foodId: 'a7', grams: 20, note: 'aveia em flocos crua' },
    ],
    method:
      'Amassar a banana, misturar com ovo e aveia e cozinhar em frigideira antiaderente em fogo moderado até firmar dos dois lados e o ovo estar totalmente cozido.',
    yieldPortions: null,
    testedInKitchen: false,
    allergens: ['Ovo', 'Possível presença de glúten na aveia (verificar rótulo)'],
    sourceRef: 'Alece / Célula de Nutrição, livro de 20 receitas, p. 14; composição TACO 4ª ed.',
    reviewedBy: null,
    reviewedAt: null,
  },
];

/**
 * Returns only recipes cleared for public/paid commercial display.
 * Guarantees zero unverified recipes slip into the production catalog.
 */
export function getPublishedEditorialRecipes(candidates = EDITORIAL_RECIPE_CANDIDATES) {
  return candidates.filter(
    (item) =>
      item.status === 'approved' &&
      item.testedInKitchen === true &&
      typeof item.reviewedBy === 'string' &&
      item.reviewedBy.trim().length > 0 &&
      typeof item.yieldPortions === 'number' &&
      item.yieldPortions > 0,
  );
}

/**
 * Reproducibly computes whole-batch nutrition directly from TACO/TBCA catalog entries.
 * Fails loudly if any ingredient code is missing from the catalog.
 */
export function computeRecipeNutrition(recipe) {
  if (!recipe || !Array.isArray(recipe.ingredients) || recipe.ingredients.length === 0) {
    throw new Error('Receita sem ingredientes.');
  }
  const entries = recipe.ingredients.map((ing) => {
    const food = getFood(ing.foodId);
    if (!food) {
      throw new Error(`Alimento TACO ausente no catálogo: ${ing.foodId}`);
    }
    return { nutrition: calculate(food, ing.grams) };
  });
  return totals(entries);
}

/**
 * Returns a human-readable list of pending gates before a candidate recipe can be published.
 */
export function getPendingPublicationChecks(recipe) {
  const pending = [];
  if (!recipe.testedInKitchen) pending.push('Teste físico em cozinha pendente');
  if (typeof recipe.yieldPortions !== 'number' || recipe.yieldPortions <= 0) {
    pending.push('Rendimento final e peso pronto não medidos');
  }
  if (!recipe.reviewedBy) pending.push('Revisão profissional pendente');
  if (recipe.status !== 'approved') pending.push(`Status atual: ${recipe.status}`);
  return pending;
}
