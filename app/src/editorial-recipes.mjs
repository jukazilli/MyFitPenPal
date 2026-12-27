import { calculate, getFood, totals } from './model.mjs';

/**
 * Editorial recipe catalog for adults using weight-management injectable medications
 * under professional guidance (GLP-1 routine support — NEVER clinical prescription).
 *
 * Strict publication gating:
 * A recipe can ONLY appear as published when it has been physically cooked,
 * measured, and reviewed by a qualified professional (`status === 'approved'`,
 * `testedInKitchen === true`, `yieldPortions > 0`, and non-empty `reviewedBy`).
 */
export const EDITORIAL_COLLECTION_META = {
  id: 'cafe-da-manha-10',
  title: '10 cafés da manhã práticos',
  subtitle: 'Rotina com acompanhamento profissional',
  audience:
    'Adultos em uso de medicamentos injetáveis para controle de peso sob orientação médica e nutricional.',
  safetyNote:
    'Material culinário informativo. Não prescreve doses, dietas nem substitui médico ou nutricionista. Dor abdominal intensa e persistente ou vômitos persistentes exigem atendimento de saúde.',
  references: [
    'NEPA/UNICAMP: Tabela Brasileira de Composição de Alimentos (TACO), 4ª edição ampliada e revisada',
    'TBCA (USP/FoRC): códigos BRC0906B (tapioca), BRC0044G (leite integral UHT) e BRC0070G (leite desnatado UHT)',
    'Sociedade Brasileira de Diabetes (SBD): Contribuição técnico-científica sobre manejo nutricional em análogos de GLP-1',
    'Mozaffarian et al. (2025): Nutritional priorities to support GLP-1 therapy (PubMed 40450457)',
    'Alece / Célula de Nutrição (20 receitas), Guia Alimentar MS (2014), EduCAPES e INC (50 receitas)',
    'Anvisa (2026): Alerta de segurança sobre uso acompanhado de canetas emagrecedoras',
  ],
};

export const EDITORIAL_RECIPE_CANDIDATES = [
  {
    id: 'CM01',
    collectionId: 'cafe-da-manha-10',
    status: 'draft_test',
    name: 'Panqueca de banana com aveia',
    description: 'Preparo de frigideira com banana prata, ovo e aveia em flocos, sem gordura adicionada na receita base.',
    ingredients: [
      { foodId: 'a182', grams: 80, note: 'banana prata madura sem casca' },
      { foodId: 'a489', grams: 50, note: 'ovo de galinha inteiro sem casca' },
      { foodId: 'a7', grams: 20, note: 'aveia em flocos crua' },
    ],
    method:
      'Amassar a banana madura e misturar bem com o ovo e a aveia até formar uma massa uniforme. Aquecer uma frigideira antiaderente em fogo baixo e despejar a massa em 1 ou 2 discos pequenos. Cozinhar dos dois lados até dourar de leve e o ovo ficar totalmente cozido.',
    glp1Profile: {
      focusTags: ['baixo volume', 'fibra natural', 'preparo suave', 'doce natural'],
      scenario: 'Manhãs de menor apetite buscando uma porção compacta e familiar.',
      portionGuidance: 'Pode ser dividida em 2 discos menores para consumir com calma conforme a saciedade.',
      toleranceNotes: 'Sem óleo na massa base; se precisar untar a frigideira, pesar e recalcular.',
    },
    yieldPortions: null,
    testedInKitchen: false,
    allergens: ['Ovo', 'Possível presença de glúten na aveia (verificar rótulo)'],
    sourceRef: 'Alece / Célula de Nutrição, 20 receitas, p. 14; TACO 4ª ed. (#182, #489, #7).',
    reviewedBy: null,
    reviewedAt: null,
  },
  {
    id: 'CM02',
    collectionId: 'cafe-da-manha-10',
    status: 'draft_test',
    name: 'Crepioca proteica de queijo minas frescal',
    description: 'Massa fina de ovo e tapioca recheada com queijo minas frescal para priorizar proteína em pequeno volume.',
    ingredients: [
      { foodId: 'a489', grams: 100, note: '2 ovos médios inteiros sem casca' },
      { foodId: 'a602', grams: 30, note: 'goma de tapioca hidratada (referência TBCA preparada sem gordura)' },
      { foodId: 'a461', grams: 30, note: 'queijo minas frescal em cubos ou ralado grosso' },
    ],
    method:
      'Bater os ovos com a goma de tapioca até homogeneizar. Cozinhar em frigideira antiaderente em fogo baixo até firmar, acrescentar o queijo minas frescal, dobrar e aquecer até o ovo estar totalmente cozido.',
    glp1Profile: {
      focusTags: ['prioridade proteica', 'baixo volume', 'textura macia', 'salgado leve'],
      scenario: 'Quando se quer priorizar proteína logo na primeira refeição sem grande volume no estômago.',
      portionGuidance: 'Rende 1 disco mais alto; pode ser cortado ao meio para consumo em duas etapas na manhã.',
      toleranceNotes: 'Contém lactose (queijo minas frescal). Evitar dourar demais se houver sensibilidade a odores.',
    },
    yieldPortions: null,
    testedInKitchen: false,
    allergens: ['Ovo', 'Leite e derivados (lactose)'],
    sourceRef: 'Alece / Célula de Nutrição, 20 receitas, p. 17; TACO 4ª ed. (#489, #461) e TBCA BRC0906B (#602).',
    reviewedBy: null,
    reviewedAt: null,
  },
  {
    id: 'CM03',
    collectionId: 'cafe-da-manha-10',
    status: 'draft_test',
    name: 'Omelete leve com abobrinha, cenoura e tomate',
    description: 'Omelete macia cozida em fogo baixo com vegetais picados e sem fritura pesada.',
    ingredients: [
      { foodId: 'a489', grams: 100, note: '2 ovos médios inteiros sem casca' },
      { foodId: 'a71', grams: 40, note: 'abobrinha italiana ralada ou bem picada' },
      { foodId: 'a110', grams: 25, note: 'cenoura crua ralada fina' },
      { foodId: 'a157', grams: 35, note: 'tomate picado sem excesso de sementes' },
    ],
    method:
      'Misturar os ovos batidos com os vegetais picados finamente. Cozinhar em frigideira antiaderente tampada em fogo baixo até firmar completamente sem queimar.',
    glp1Profile: {
      focusTags: ['prioridade proteica', 'vegetais suaves', 'baixa gordura adicionada'],
      scenario: 'Dias em que se prefere comida quente com textura macia e menor teor de gordura.',
      portionGuidance: 'Cozinhar tampado ajuda a manter maciez; consumir devagar, sem forçar terminar o prato.',
      toleranceNotes: 'A escolha de temperos fortes (alho/cebola) fica opcional conforme tolerância individual.',
    },
    yieldPortions: null,
    testedInKitchen: false,
    allergens: ['Ovo'],
    sourceRef: 'Alece / Célula de Nutrição, 20 receitas, p. 20; TACO 4ª ed. (#489, #71, #110, #157).',
    reviewedBy: null,
    reviewedAt: null,
  },
  {
    id: 'CM04',
    collectionId: 'cafe-da-manha-10',
    status: 'draft_test',
    name: 'Cuscuz macio com ovo cozido',
    description: 'Combinação regional clássica de cuscuz de milho cozido com ovos cozidos firmes e textura macia.',
    ingredients: [
      { foodId: 'a533', grams: 100, note: 'cuscuz de milho cozido com sal' },
      { foodId: 'a488', grams: 100, note: '2 ovos de galinha inteiros cozidos (10 min)' },
    ],
    method:
      'Aquecer o cuscuz cozido em fogo baixo ou no vapor até ficar macio e solto. Amassar ou fatiar os ovos cozidos em rodelas finas. Servir ainda morno, evitando adicionar grandes quantidades de manteiga ou embutidos.',
    glp1Profile: {
      focusTags: ['regional brasileiro', 'proteína familiar', 'odor suave', 'sem fritura'],
      scenario: 'Opção confortável e familiar com menor aroma intenso de preparo em frigideira.',
      portionGuidance: 'Começar pela porção proteica (ovo) e ajustar a quantidade de cuscuz ao apetite do dia.',
      toleranceNotes: 'Naturalmente sem lactose e sem trigo na composição base (verificar contaminação cruzada do flocão).',
    },
    yieldPortions: null,
    testedInKitchen: false,
    allergens: ['Ovo'],
    sourceRef: 'EduCAPES Receitas para Nutriz, p. 9; Guia Alimentar MS (2014), pp. 58-59; TACO 4ª ed. (#533, #488).',
    reviewedBy: null,
    reviewedAt: null,
  },
  {
    id: 'CM05',
    collectionId: 'cafe-da-manha-10',
    status: 'draft_test',
    name: 'Sanduíche leve de pão integral com ricota e tomate',
    description: 'Montagem rápida e fria ou levemente morna com pão integral, ricota úmida e tomate fresco.',
    ingredients: [
      { foodId: 'a52', grams: 50, note: '2 fatias padrão de pão de forma integral (confirmar rótulo)' },
      { foodId: 'a469', grams: 50, note: 'ricota fresca amassada' },
      { foodId: 'a157', grams: 30, note: 'rodelas finas de tomate' },
    ],
    method:
      'Amassar a ricota fresca (se necessário, pingar pouca água filtrada para dar cremosidade). Espalhar sobre as fatias de pão integral e finalizar com rodelas finas de tomate. Servir frio ou levemente aquecido conforme sua preferência.',
    glp1Profile: {
      focusTags: ['montagem rápida', 'baixa gordura', 'fibras do pão', 'sem cheiro de cozinha'],
      scenario: 'Rotina corrida ou manhãs com sensibilidade a cheiros de cozimento.',
      portionGuidance: 'Pode ser cortado ao meio para comer em intervalos curtos se houver saciedade precoce.',
      toleranceNotes: 'Contém glúten (trigo) e lactose (ricota). Conferir sódio no rótulo do pão.',
    },
    yieldPortions: null,
    testedInKitchen: false,
    allergens: ['Trigo / glúten', 'Leite e derivados (lactose)'],
    sourceRef: 'Guia Alimentar MS (2014), p. 58; TACO 4ª ed. (#52, #469, #157).',
    reviewedBy: null,
    reviewedAt: null,
  },
  {
    id: 'CM06',
    collectionId: 'cafe-da-manha-10',
    status: 'draft_test',
    name: 'Tapioca leve de frango desfiado com ricota',
    description: 'Massa de tapioca sem ovo recheada com peito de frango cozido desfiado e toque de ricota para cremosidade.',
    ingredients: [
      { foodId: 'a602', grams: 40, note: 'tapioca preparada sem manteiga (referência TBCA)' },
      { foodId: 'a408', grams: 60, note: 'peito de frango sem pele cozido e desfiado' },
      { foodId: 'a469', grams: 25, note: 'ricota fresca para dar liga ao recheio' },
    ],
    method:
      'Misturar o frango cozido desfiado com a ricota até formar um recheio úmido. Aquecer a goma de tapioca em frigideira antiaderente seca até unir, distribuir o recheio, dobrar e servir.',
    glp1Profile: {
      focusTags: ['alta proteína magra', 'sem ovo na massa', 'baixo volume'],
      scenario: 'Para quem enjoou de ovo no café da manhã e busca alternativa proteica magra.',
      portionGuidance: 'Rende uma unidade bem recheada com densidade proteica elevada em pouco volume.',
      toleranceNotes: 'Preparar o frango desfiado sem excesso de óleo ou temperos picantes para maior leveza.',
    },
    yieldPortions: null,
    testedInKitchen: false,
    allergens: ['Leite e derivados (lactose na ricota)'],
    sourceRef: 'Guia Alimentar MS (2014), pp. 58-59; TBCA BRC0906B (#602) e TACO 4ª ed. (#408, #469).',
    reviewedBy: null,
    reviewedAt: null,
  },
  {
    id: 'CM07',
    collectionId: 'cafe-da-manha-10',
    status: 'draft_test',
    name: 'Iogurte natural desnatado com mamão papaia e aveia',
    description: 'Tigela fria e refrescante combinando lácteo leve, fruta macia e pequena porção de aveia.',
    ingredients: [
      { foodId: 'a449', grams: 170, note: '1 pote padrão de iogurte natural desnatado' },
      { foodId: 'a226', grams: 100, note: 'mamão papaia maduro em cubos pequenos' },
      { foodId: 'a7', grams: 15, note: 'aveia em flocos crua' },
    ],
    method:
      'Dispor o iogurte natural desnatado gelado em uma tigela pequena. Acrescentar os cubos de mamão papaia maduro e polvilhar a aveia em flocos apenas na hora de consumir.',
    glp1Profile: {
      focusTags: ['opção fria', 'sem cheiro de cozinha', 'fibras naturais', 'baixo esforço'],
      scenario: 'Dias com menor apetite para pratos quentes ou quando se busca textura leve e refrescante.',
      portionGuidance: 'Manter a fruta em pedaços pequenos e mastigar bem; pode ser consumida aos poucos.',
      toleranceNotes: 'Contém lactose; em caso de intolerância, avaliar substituição por versão sem lactose com orientação profissional.',
    },
    yieldPortions: null,
    testedInKitchen: false,
    allergens: ['Leite e derivados (lactose)', 'Possível presença de glúten na aveia (verificar rótulo)'],
    sourceRef: 'Guia Alimentar MS (2014), p. 65; TACO 4ª ed. (#449, #226, #7).',
    reviewedBy: null,
    reviewedAt: null,
  },
  {
    id: 'CM08',
    collectionId: 'cafe-da-manha-10',
    status: 'draft_test',
    name: 'Vitamina suave de morango, banana e leite desnatado',
    description: 'Preparação líquida fria batida na hora com leite fluido desnatado, frutas leves e aveia fina.',
    ingredients: [
      { foodId: 'a604', grams: 200, note: 'leite de vaca desnatado fluido UHT (aprox. 200 ml)' },
      { foodId: 'a239', grams: 80, note: 'morangos frescos higienizados' },
      { foodId: 'a182', grams: 50, note: 'banana prata madura sem casca' },
      { foodId: 'a7', grams: 15, note: 'aveia em flocos crua' },
    ],
    method:
      'Bater o leite gelado, os morangos, a banana e a aveia no liquidificador até obter textura lisa e homogênea. Servir logo em seguida e consumir em goles pequenos e pausados.',
    glp1Profile: {
      focusTags: ['opção líquida', 'gelada', 'baixo odor', 'fácil de fracionar'],
      scenario: 'Manhãs de muito pouco apetite para mastigar pratos sólidos ou dias quentes.',
      portionGuidance: 'Tomar em goles pequenos e pausados ao longo de 15 a 20 minutos; não obriga substituir refeições maiores.',
      toleranceNotes: 'Contém lactose. Se houver desconforto gástrico com bebidas geladas, deixar alguns minutos fora da geladeira.',
    },
    yieldPortions: null,
    testedInKitchen: false,
    allergens: ['Leite e derivados (lactose)', 'Possível presença de glúten na aveia (verificar rótulo)'],
    sourceRef: 'Guia Alimentar MS (2014), p. 65; TBCA BRC0070G (#604) e TACO 4ª ed. (#239, #182, #7).',
    reviewedBy: null,
    reviewedAt: null,
  },
  {
    id: 'CM09',
    collectionId: 'cafe-da-manha-10',
    status: 'draft_test',
    name: 'Mingau cremoso de aveia com leite desnatado e banana',
    description: 'Preparo quente, macio e reconfortante feito apenas com leite fluido desnatado, aveia e banana amassada.',
    ingredients: [
      { foodId: 'a604', grams: 180, note: 'leite de vaca desnatado fluido UHT' },
      { foodId: 'a7', grams: 30, note: 'aveia em flocos crua' },
      { foodId: 'a182', grams: 60, note: 'banana prata bem madura amassada (adoçamento natural)' },
    ],
    method:
      'Cozinhar a aveia no leite em fogo baixo, mexendo sempre até engrossar levemente. Desligar o fogo e incorporar a banana madura amassada para adoçar naturalmente. Esperar amornar alguns minutos antes de consumir.',
    glp1Profile: {
      focusTags: ['textura cremosa', 'fibra solúvel', 'conforto térmico', 'sem açúcar adicionado'],
      scenario: 'Dias mais frios ou quando alimentos muito secos ou pesados não agradam.',
      portionGuidance: 'Consumir morno e em pequenas colheradas; ajustar espessura com um pouco mais de leite ou água.',
      toleranceNotes: 'Contém lactose e possível glúten na aveia. Evitar consumir muito quente.',
    },
    yieldPortions: null,
    testedInKitchen: false,
    allergens: ['Leite e derivados (lactose)', 'Possível presença de glúten na aveia (verificar rótulo)'],
    sourceRef: 'INC 50 receitas, p. 56; Ribeirão Preto ficha culinária (apenas técnica, sem porção infantil); TBCA BRC0070G (#604) e TACO 4ª ed. (#7, #182).',
    reviewedBy: null,
    reviewedAt: null,
  },
  {
    id: 'CM10',
    collectionId: 'cafe-da-manha-10',
    status: 'draft_test',
    name: 'Muffin salgado portátil de ricota, ovo e legumes',
    description: 'Lote pequeno de muffins assados antecipadamente para facilitar o fracionamento e a rotina fora de casa.',
    ingredients: [
      { foodId: 'a489', grams: 100, note: '2 ovos médios inteiros sem casca' },
      { foodId: 'a469', grams: 80, note: 'ricota fresca esfarelada' },
      { foodId: 'a71', grams: 50, note: 'abobrinha italiana ralada e espremida' },
      { foodId: 'a110', grams: 30, note: 'cenoura crua ralada fina' },
      { foodId: 'a7', grams: 25, note: 'aveia em flocos crua para dar estrutura' },
    ],
    method:
      'Misturar os ovos, ricota, legumes ralados (retirar excesso de água da abobrinha) e aveia. Distribuir em forminhas antiaderentes ou de silicone e assar em forno preaquecido a 180 °C até firmar completamente e dourar de leve.',
    glp1Profile: {
      focusTags: ['preparo antecipado', 'fácil de fracionar', 'prioridade proteica', 'portátil'],
      scenario: 'Organização semanal para dias sem tempo ou sem apetite para cozinhar de manhã.',
      portionGuidance: 'O lote total permite dividir em pequenas unidades (ex.: 4 forminhas) e consumir 1 ou 2 conforme a saciedade.',
      toleranceNotes: 'Contém ovo e lactose. Pode ser mantido refrigerado em pote fechado por até 2 dias para facilitar manhãs de pouco apetite.',
    },
    yieldPortions: null,
    testedInKitchen: false,
    allergens: ['Ovo', 'Leite e derivados (lactose)', 'Possível presença de glúten na aveia (verificar rótulo)'],
    sourceRef: 'INC 50 receitas, p. 38 do PDF (74 impressa); Alece 20 receitas, p. 13; TACO 4ª ed. (#489, #469, #71, #110, #7).',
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
      throw new Error(`Alimento TACO/TBCA ausente no catálogo: ${ing.foodId}`);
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
