/**
 * Editorial recipe catalog — Edition 03: 10 light snacks, shakes & gentle sweets
 * for adults using weight-management injectable medications under professional guidance.
 */
export const LANCHES_COLLECTION_META = {
  id: 'lanches-shakes-10',
  title: '10 lanches, shakes e doces leves',
  subtitle: 'Para dias de pouco apetite ou estômago sensível',
  audience:
    'Adultos em uso de medicamentos injetáveis para controle de peso sob orientação médica e nutricional.',
  safetyNote:
    'Material culinário informativo. Não prescreve doses, dietas nem substitui médico ou nutricionista. Dor abdominal intensa e persistente ou vômitos persistentes exigem atendimento de saúde.',
  references: [
    'NEPA/UNICAMP: Tabela Brasileira de Composição de Alimentos (TACO), 4ª edição ampliada e revisada',
    'TBCA (USP/FoRC): código BRC0070G (leite desnatado fluido UHT)',
    'Sociedade Brasileira de Diabetes (SBD): Contribuição técnico-científica sobre manejo nutricional em análogos de GLP-1',
    'Mozaffarian et al. (2025): Nutritional priorities to support GLP-1 therapy (PubMed 40450457)',
    'Ministério da Saúde (2014): Guia Alimentar para a População Brasileira',
    'Anvisa (2026): Alerta de segurança sobre uso acompanhado de canetas emagrecedoras',
  ],
};

export const LANCHES_RECIPE_CANDIDATES = [
  {
    id: 'LN01',
    collectionId: 'lanches-shakes-10',
    status: 'draft_test',
    name: 'Shake gelado de iogurte desnatado, morango e leite desnatado',
    description:
      'Bebida fria, leve e sem aroma de cozinha para manhãs ou tardes em que mastigar parece difícil.',
    ingredients: [
      { foodId: 'a449', grams: 150, note: 'iogurte natural desnatado gelado' },
      { foodId: 'a604', grams: 100, note: 'leite de vaca desnatado fluido UHT gelado' },
      { foodId: 'a239', grams: 80, note: 'morangos frescos higienizados' },
      { foodId: 'a7', grams: 10, note: 'aveia em flocos crua' },
    ],
    method:
      'Colocar o iogurte, o leite gelado, os morangos e a aveia no liquidificador. Bater até obter textura lisa e homogênea. Servir imediatamente em copo pequeno e consumir em goles pausados.',
    glp1Profile: {
      focusTags: ['opção líquida', 'gelada', 'baixo odor', 'pouco apetite'],
      scenario: 'Dias de sensibilidade a odores ou pouca vontade de fazer refeições sólidas.',
      portionGuidance: 'Beba em pequenos goles ao longo de 15 a 20 minutos sem obrigação de terminar tudo de uma vez.',
      toleranceNotes: 'Contém lactose e possível glúten na aveia. Se gelado incomodar, deixar amornar alguns minutos.',
    },
    yieldPortions: null,
    testedInKitchen: false,
    allergens: ['Leite e derivados (lactose)', 'Possível presença de glúten na aveia (verificar rótulo)'],
    sourceRef: 'Guia Alimentar MS (2014); TACO 4ª ed. (#449, #239, #7) e TBCA BRC0070G (#604).',
    reviewedBy: null,
    reviewedAt: null,
  },
  {
    id: 'LN02',
    collectionId: 'lanches-shakes-10',
    status: 'draft_test',
    name: 'Creme gelado de mamão papaia com iogurte natural e linhaça',
    description:
      'Creme suave e refrescante que combina fruta madura, lácteo leve e fibras delicadas para apoiar a rotina intestinal.',
    ingredients: [
      { foodId: 'a226', grams: 120, note: 'mamão papaia maduro sem sementes' },
      { foodId: 'a449', grams: 120, note: 'iogurte natural desnatado gelado' },
      { foodId: 'a594', grams: 8, note: 'sementes de linhaça' },
    ],
    method:
      'Triturar levemente a linhaça ou usar já hidratada para facilitar a digestão. Bater o mamão maduro com o iogurte natural gelado até ficar cremoso. Servir na tigela e finalizar com a linhaça por cima.',
    glp1Profile: {
      focusTags: ['fibras suaves', 'textura cremosa', 'opção fria', 'fácil preparo'],
      scenario: 'Lanche da tarde leve que ajuda a incluir frutas e fibras mesmo em menor volume.',
      portionGuidance: 'Consumir com colher pequena e acompanhar com água distribuída entre as refeições.',
      toleranceNotes: 'Contém lactose. Aumente fibras sempre de forma gradual e com boa hidratação.',
    },
    yieldPortions: null,
    testedInKitchen: false,
    allergens: ['Leite e derivados (lactose)'],
    sourceRef: 'TACO 4ª ed. (#226, #449, #594); Guia Alimentar MS (2014).',
    reviewedBy: null,
    reviewedAt: null,
  },
  {
    id: 'LN03',
    collectionId: 'lanches-shakes-10',
    status: 'draft_test',
    name: 'Vitamina cremosa de banana, leite desnatado e leite em pó',
    description:
      'Vitamina doce naturalmente e mais encorpada em proteína graças ao toque de leite em pó sem açúcar adicionado.',
    ingredients: [
      { foodId: 'a604', grams: 180, note: 'leite de vaca desnatado fluido UHT gelado' },
      { foodId: 'a182', grams: 60, note: 'banana prata madura sem casca' },
      { foodId: 'a459', grams: 15, note: 'leite de vaca integral em pó' },
    ],
    method:
      'Colocar o leite gelado, a banana madura em rodelas e o leite em pó no liquidificador. Bater por cerca de 30 segundos até espumar de leve. Servir em copo pequeno e consumir sem pressa.',
    glp1Profile: {
      focusTags: ['foco proteico', 'doce natural', 'baixo esforço', 'textura lisa'],
      scenario: 'Quando se quer reforçar proteína e energia rápida sem usar suplementos industriais.',
      portionGuidance: 'Pode ser dividida em dois mini copos para o meio da manhã e meio da tarde.',
      toleranceNotes: 'Contém lactose. Avalie tolerância individual ao leite em pó.',
    },
    yieldPortions: null,
    testedInKitchen: false,
    allergens: ['Leite e derivados (lactose)'],
    sourceRef: 'TBCA BRC0070G (#604); TACO 4ª ed. (#182, #459).',
    reviewedBy: null,
    reviewedAt: null,
  },
  {
    id: 'LN04',
    collectionId: 'lanches-shakes-10',
    status: 'draft_test',
    name: 'Cubinhos de queijo minas frescal com maçã Fuji',
    description:
      'Lanche rápido sem liquidificador nem fogão, equilibrando proteína fresca e crocância suave da fruta.',
    ingredients: [
      { foodId: 'a461', grams: 45, note: 'queijo minas frescal em cubos pequenos' },
      { foodId: 'a222', grams: 100, note: 'maçã Fuji com casca higienizada em fatias' },
    ],
    method:
      'Cortar o queijo minas frescal em cubinhos pequenos e a maçã Fuji em fatias finas. Dispor em um pratinho pequeno ou pote hermético para transporte. Consumir devagar alternando queijo e fruta.',
    glp1Profile: {
      focusTags: ['portátil', 'sem fogão', 'montagem rápida', 'odor zero'],
      scenario: 'Lanche prático para bolsa, escritório ou tardes corridas fora de casa.',
      portionGuidance: 'Porção enxuta de 145 g que sustenta sem pesar no estômago.',
      toleranceNotes: 'Contém lactose. Manter o queijo refrigerado até o consumo.',
    },
    yieldPortions: null,
    testedInKitchen: false,
    allergens: ['Leite e derivados (lactose)'],
    sourceRef: 'TACO 4ª ed. (#461, #222); Guia Alimentar MS (2014).',
    reviewedBy: null,
    reviewedAt: null,
  },
  {
    id: 'LN05',
    collectionId: 'lanches-shakes-10',
    status: 'draft_test',
    name: 'Patê leve de ricota com frango desfiado em pão integral',
    description:
      'Lanche salgado compacto e macio que entrega alta proteína usando frango desfiado pronto na geladeira.',
    ingredients: [
      { foodId: 'a469', grams: 40, note: 'ricota fresca amassada' },
      { foodId: 'a408', grams: 40, note: 'peito de frango sem pele cozido e desfiado fino' },
      { foodId: 'a52', grams: 25, note: '1 fatia de pão de forma integral' },
    ],
    method:
      'Misturar bem a ricota fresca com o frango desfiado fino até virar uma pasta úmida (pingar uma colher de água se necessário). Espalhar sobre a fatia de pão integral e cortar em dois triângulos pequenos. Servir frio ou em temperatura ambiente.',
    glp1Profile: {
      focusTags: ['alta proteína', 'salgado leve', 'porção compacta', 'rápido'],
      scenario: 'Ótima opção para o fim de tarde quando se prefere algo salgado e fácil de mastigar.',
      portionGuidance: 'Apenas 1 fatia dividida em 2 partes evita sensação de estufamento antes do jantar.',
      toleranceNotes: 'Contém glúten (trigo) e lactose (ricota). Conferir sódio no rótulo do pão.',
    },
    yieldPortions: null,
    testedInKitchen: false,
    allergens: ['Trigo / glúten', 'Leite e derivados (lactose)'],
    sourceRef: 'TACO 4ª ed. (#469, #408, #52); Guia Alimentar MS (2014).',
    reviewedBy: null,
    reviewedAt: null,
  },
  {
    id: 'LN06',
    collectionId: 'lanches-shakes-10',
    status: 'draft_test',
    name: 'Mousse leve de maracujá com iogurte natural e ricota',
    description:
      'Sobremesa fresca e levemente azedinha que reduz o enjoo de doces muito açucarados e ainda oferece proteína.',
    ingredients: [
      { foodId: 'a449', grams: 140, note: 'iogurte natural desnatado gelado' },
      { foodId: 'a469', grams: 50, note: 'ricota fresca' },
      { foodId: 'a232', grams: 40, note: 'polpa de maracujá fresco' },
      { foodId: 'a507', grams: 8, note: 'mel de abelha (1 colher de chá)' },
    ],
    method:
      'Bater o iogurte natural, a ricota fresca, metade da polpa de maracujá e o mel até virar um creme bem liso. Levar à geladeira em duas taças pequenas por 30 minutos. Finalizar com o restante da polpa de maracujá ao servir.',
    glp1Profile: {
      focusTags: ['doce leve', 'azedinho refrescante', 'gelado', 'prioridade proteica'],
      scenario: 'Vontade de sobremesa leve após o almoço ou no lanche da tarde em dias quentes.',
      portionGuidance: 'O rendimento pode ser dividido em 2 pequenas porções geladas na geladeira.',
      toleranceNotes: 'Contém lactose. Se o azedo do maracujá causar desconforto em dias sensíveis, reduza a polpa.',
    },
    yieldPortions: null,
    testedInKitchen: false,
    allergens: ['Leite e derivados (lactose)'],
    sourceRef: 'TACO 4ª ed. (#449, #469, #232, #507); SBD manejo nutricional GLP-1.',
    reviewedBy: null,
    reviewedAt: null,
  },
  {
    id: 'LN07',
    collectionId: 'lanches-shakes-10',
    status: 'draft_test',
    name: 'Maçã macia no micro-ondas com aveia e iogurte natural',
    description:
      'Doce morno e delicado em estilo crumble simples, pronto em poucos minutos sem forno e sem açúcar refinado.',
    ingredients: [
      { foodId: 'a222', grams: 120, note: 'maçã Fuji picada em cubos pequenos' },
      { foodId: 'a449', grams: 100, note: 'iogurte natural desnatado' },
      { foodId: 'a7', grams: 15, note: 'aveia em flocos crua' },
    ],
    method:
      'Levar os cubos de maçã ao micro-ondas em tigela própria com um pingo de água por cerca de 2 minutos até ficarem macios. Esperar amornar levemente e polvilhar a aveia em flocos. Servir ao lado ou por cima do iogurte natural.',
    glp1Profile: {
      focusTags: ['doce morno', 'textura macia', 'fibras naturais', 'conforto'],
      scenario: 'Fins de tarde mais frios quando frutas cruas geladas não parecem convidativas.',
      portionGuidance: 'A maciez da maçã aquecida facilita a digestão e a mastigação lenta.',
      toleranceNotes: 'Contém lactose e possível glúten na aveia. Cuidado para não aquecer demais a fruta.',
    },
    yieldPortions: null,
    testedInKitchen: false,
    allergens: ['Leite e derivados (lactose)', 'Possível presença de glúten na aveia (verificar rótulo)'],
    sourceRef: 'TACO 4ª ed. (#222, #449, #7); Guia Alimentar MS (2014).',
    reviewedBy: null,
    reviewedAt: null,
  },
  {
    id: 'LN08',
    collectionId: 'lanches-shakes-10',
    status: 'draft_test',
    name: 'Creme de abacate leve com limão e iogurte natural desnatado',
    description:
      'Textura sedosa de preparo frio unindo gorduras boas em pequena porção ao frescor cítrico do limão.',
    ingredients: [
      { foodId: 'a163', grams: 60, note: 'abacate maduro' },
      { foodId: 'a449', grams: 120, note: 'iogurte natural desnatado gelado' },
      { foodId: 'a220', grams: 15, note: 'suco de limão tahiti espremido na hora' },
      { foodId: 'a507', grams: 8, note: 'mel de abelha (1 colher de chá)' },
    ],
    method:
      'Bater o abacate maduro, o iogurte desnatado, o suco de limão e o mel até formar um creme liso e arejado. Servir imediatamente bem gelado em tigelinha pequena.',
    glp1Profile: {
      focusTags: ['cremoso', 'gelado', 'porção controlada', 'refrescante'],
      scenario: 'Lanche doce de textura pastosa para dias em que alimentos secos não descem bem.',
      portionGuidance: 'Porção propositalmente enxuta de abacate (60 g) para equilibrar teor de gorduras.',
      toleranceNotes: 'Contém lactose. O limão ajuda a suavizar a riqueza natural do abacate.',
    },
    yieldPortions: null,
    testedInKitchen: false,
    allergens: ['Leite e derivados (lactose)'],
    sourceRef: 'TACO 4ª ed. (#163, #449, #220, #507); Guia Alimentar MS (2014).',
    reviewedBy: null,
    reviewedAt: null,
  },
  {
    id: 'LN09',
    collectionId: 'lanches-shakes-10',
    status: 'draft_test',
    name: 'Ovos cozidos macios com tomate e toque de ricota',
    description:
      'Lanche salgado de proteína concentrada e baixíssimo carboidrato, fácil de deixar pronto na geladeira.',
    ingredients: [
      { foodId: 'a488', grams: 100, note: '2 ovos de galinha inteiros cozidos (10 min)' },
      { foodId: 'a469', grams: 30, note: 'ricota fresca esfarelada' },
      { foodId: 'a157', grams: 50, note: 'tomate maduro em cubinhos' },
    ],
    method:
      'Descascar os ovos cozidos e cortá-los ao meio ou amassar levemente com um garfo. Juntar os cubinhos de tomate fresco e a ricota esfarelada. Temperar apenas com uma pitada leve de sal e servir.',
    glp1Profile: {
      focusTags: ['alta proteína', 'preparo antecipado', 'odor suave', 'baixo volume'],
      scenario: 'Lanche rápido para quem prefere opções salgadas e nutritivas sem pão.',
      portionGuidance: 'Você pode consumir apenas 1 ovo cozido primeiro e guardar o outro para mais tarde.',
      toleranceNotes: 'Contém ovo e lactose (ricota). Evitar temperos fortes em dias mais sensíveis.',
    },
    yieldPortions: null,
    testedInKitchen: false,
    allergens: ['Ovo', 'Leite e derivados (lactose)'],
    sourceRef: 'TACO 4ª ed. (#488, #469, #157); SBD manejo nutricional GLP-1.',
    reviewedBy: null,
    reviewedAt: null,
  },
  {
    id: 'LN10',
    collectionId: 'lanches-shakes-10',
    status: 'draft_test',
    name: 'Banana morna com raspas de chocolate meio amargo e ricota cremosa',
    description:
      'Doce reconfortante com porção controlada de chocolate meio amargo equilibrada por proteína da ricota.',
    ingredients: [
      { foodId: 'a182', grams: 80, note: 'banana prata madura em rodelas' },
      { foodId: 'a469', grams: 50, note: 'ricota fresca amassada' },
      { foodId: 'a498', grams: 10, note: 'chocolate meio amargo em raspas finas' },
    ],
    method:
      'Amassar a ricota fresca com um garfo (ou uma colherinha de água morna) até ficar cremosa. Aquecer levemente as rodelas de banana por 40 segundos no micro-ondas ou frigideira seca. Servir sobre a ricota e finalizar com as raspas de chocolate.',
    glp1Profile: {
      focusTags: ['doce equilibrado', 'porção controlada', 'conforto', 'foco proteico'],
      scenario: 'Noites em que bate vontade de chocolate e se deseja uma opção caseira e moderada.',
      portionGuidance: 'Apenas 10 g de raspas derretendo na banana morna trazem sabor marcante em pouca quantidade.',
      toleranceNotes: 'Contém lactose e possível traço de soja/oleaginosas no chocolate (conferir rótulo).',
    },
    yieldPortions: null,
    testedInKitchen: false,
    allergens: ['Leite e derivados (lactose)', 'Verificar rótulo do chocolate para soja e oleaginosas'],
    sourceRef: 'TACO 4ª ed. (#182, #469, #498); Guia Alimentar MS (2014).',
    reviewedBy: null,
    reviewedAt: null,
  },
];
