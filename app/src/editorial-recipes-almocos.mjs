/**
 * Editorial recipe catalog — Edition 02: 10 light lunches & dinners
 * for adults using weight-management injectable medications under professional guidance.
 */
export const ALMOCOS_COLLECTION_META = {
  id: 'almocos-jantares-10',
  title: '10 almoços e jantares leves',
  subtitle: 'Proteína em baixo volume para a rotina com canetas',
  audience:
    'Adultos em uso de medicamentos injetáveis para controle de peso sob orientação médica e nutricional.',
  safetyNote:
    'Material culinário informativo. Não prescreve doses, dietas nem substitui médico ou nutricionista. Dor abdominal intensa e persistente ou vômitos persistentes exigem atendimento de saúde.',
  references: [
    'NEPA/UNICAMP: Tabela Brasileira de Composição de Alimentos (TACO), 4ª edição ampliada e revisada',
    'Sociedade Brasileira de Diabetes (SBD): Contribuição técnico-científica sobre manejo nutricional em análogos de GLP-1',
    'Mozaffarian et al. (2025): Nutritional priorities to support GLP-1 therapy (PubMed 40450457)',
    'Ministério da Saúde (2014): Guia Alimentar para a População Brasileira',
    'Anvisa (2026): Alerta de segurança sobre uso acompanhado de canetas emagrecedoras',
  ],
};

export const ALMOCOS_RECIPE_CANDIDATES = [
  {
    id: 'AJ01',
    collectionId: 'almocos-jantares-10',
    status: 'draft_test',
    name: 'Peito de frango desfiado com arroz macio e feijão carioca',
    description:
      'Prato brasileiro clássico em versão compacta, priorizando proteína magra desfiada com textura úmida e fácil digestão.',
    ingredients: [
      { foodId: 'a408', grams: 100, note: 'peito de frango sem pele cozido e desfiado' },
      { foodId: 'a3', grams: 70, note: 'arroz tipo 1 bem cozido e soltinho' },
      { foodId: 'a561', grams: 60, note: 'feijão carioca cozido com pouco caldo' },
      { foodId: 'a109', grams: 40, note: 'cenoura cozida em rodelas macias' },
    ],
    method:
      'Aquecer o arroz, o feijão com pouco caldo e a cenoura cozida em fogo baixo. Dispor o peito de frango desfiado ainda morno por cima para manter umidade e facilitar a mastigação. Servir em prato pequeno, começando sempre pelas primeiras garfadas de frango.',
    glp1Profile: {
      focusTags: ['clássico brasileiro', 'alta proteína', 'baixo volume', 'odor suave'],
      scenario: 'Almoço de semana quando se quer comida familiar e equilibrada em porção compacta.',
      portionGuidance: 'Comece pelo frango desfiado e avance para arroz, feijão e cenoura conforme a saciedade.',
      toleranceNotes: 'Evitar excesso de óleo no refogado e temperos muito picantes em dias sensíveis.',
    },
    yieldPortions: null,
    testedInKitchen: false,
    allergens: ['Sem alergênicos comuns nos ingredientes base (conferir temperos prontos)'],
    sourceRef: 'Guia Alimentar MS (2014); TACO 4ª ed. (#408, #3, #561, #109).',
    reviewedBy: null,
    reviewedAt: null,
  },
  {
    id: 'AJ02',
    collectionId: 'almocos-jantares-10',
    status: 'draft_test',
    name: 'Filé de merluza assado com purê de abóbora cabotiá e abobrinha',
    description:
      'Combinação delicada de peixe branco macio, purê cremoso natural e abobrinha no vapor com baixíssima gordura adicionada.',
    ingredients: [
      { foodId: 'a301', grams: 110, note: 'filé de merluza assado com ervas leves' },
      { foodId: 'a64', grams: 90, note: 'abóbora cabotiá cozida e amassada em purê' },
      { foodId: 'a70', grams: 60, note: 'abobrinha italiana cozida no vapor' },
    ],
    method:
      'Assar o filé de merluza em forno preaquecido a 180 °C com ervas suaves até lascar com facilidade. Amassar a abóbora cabotiá quente com um garfo usando um pouco da própria água do cozimento para formar purê liso. Montar ao lado da abobrinha no vapor e servir morno.',
    glp1Profile: {
      focusTags: ['super leve', 'textura macia', 'baixa gordura', 'jantar tranquilo'],
      scenario: 'Jantares de pouco apetite ou dias em que carnes vermelhas parecem pesadas.',
      portionGuidance: 'Textura delicada que favorece mastigação lenta e sensação leve após comer.',
      toleranceNotes: 'Contém peixe. Evitar assar em excesso para não ressecar o filé.',
    },
    yieldPortions: null,
    testedInKitchen: false,
    allergens: ['Peixe'],
    sourceRef: 'TACO 4ª ed. (#301, #64, #70); SBD manejo nutricional GLP-1.',
    reviewedBy: null,
    reviewedAt: null,
  },
  {
    id: 'AJ03',
    collectionId: 'almocos-jantares-10',
    status: 'draft_test',
    name: 'Escondidinho leve de patinho grelhado com batata-baroa',
    description:
      'Versão individual de escondidinho com carne magra e purê suave de mandioquinha enriquecido com ricota fresca.',
    ingredients: [
      { foodId: 'a377', grams: 90, note: 'patinho bovino sem gordura grelhado e picado' },
      { foodId: 'a86', grams: 90, note: 'batata-baroa cozida e amassada' },
      { foodId: 'a469', grams: 25, note: 'ricota fresca misturada ao purê' },
    ],
    method:
      'Preparar o patinho magro grelhado em fogo médio até ficar macio e bem cozido. Amassar a batata-baroa quente com a ricota fresca até obter um creme uniforme. Montar em um ramequim pequeno com a carne embaixo, o purê por cima e aquecer por alguns minutos até dourar de leve.',
    glp1Profile: {
      focusTags: ['alta proteína', 'porção individual', 'conforto térmico', 'macio'],
      scenario: 'Quando bate vontade de comida caseira cremosa sem recorrer a queijos gordurosos ou creme de leite.',
      portionGuidance: 'Rende uma porção individual compacta fácil de dividir em duas etapas se necessário.',
      toleranceNotes: 'Contém lactose (ricota). Caso queira preparar antecipadamente, refrigere em pote tampado por até 2 dias.',
    },
    yieldPortions: null,
    testedInKitchen: false,
    allergens: ['Leite e derivados (lactose na ricota)'],
    sourceRef: 'TACO 4ª ed. (#377, #86, #469); Guia Alimentar MS (2014).',
    reviewedBy: null,
    reviewedAt: null,
  },
  {
    id: 'AJ04',
    collectionId: 'almocos-jantares-10',
    status: 'draft_test',
    name: 'Caldo reconfortante de abóbora com frango desfiado',
    description:
      'Tigela quente, cremosa e de fácil aceitação nos dias frios, cansados ou de estômago mais sensível.',
    ingredients: [
      { foodId: 'a408', grams: 90, note: 'peito de frango sem pele cozido e desfiado fino' },
      { foodId: 'a64', grams: 120, note: 'abóbora cabotiá cozida para o creme' },
      { foodId: 'a112', grams: 60, note: 'chuchu cozido para dar leveza ao caldo' },
    ],
    method:
      'Bater a abóbora cabotiá e o chuchu cozidos com parte da água quente do cozimento até obter creme aveludado. Aquecer suavemente em panela pequena e ajustar o sal com parcimônia. Servir na tigela com o peito de frango desfiado fino por cima.',
    glp1Profile: {
      focusTags: ['estômago sensível', 'pouco apetite', 'quente e suave', 'alta proteína'],
      scenario: 'Dias de saciedade precoce intensa ou após a aplicação quando mastigar pratos densos não apetece.',
      portionGuidance: 'Consumir morno em colheradas pausadas; pode ser servido em meia tigela por vez.',
      toleranceNotes: 'Naturalmente sem glúten e sem lactose nos ingredientes base. Evitar servir fervendo.',
    },
    yieldPortions: null,
    testedInKitchen: false,
    allergens: ['Sem alergênicos comuns nos ingredientes base'],
    sourceRef: 'TACO 4ª ed. (#408, #64, #112); Mozaffarian et al. (2025).',
    reviewedBy: null,
    reviewedAt: null,
  },
  {
    id: 'AJ05',
    collectionId: 'almocos-jantares-10',
    status: 'draft_test',
    name: 'Frango grelhado em cubos com batata-doce e brócolis no vapor',
    description:
      'Tríade prática de marmita leve com proteína magra macia, carboidrato suave e floretes cozidos no ponto certo.',
    ingredients: [
      { foodId: 'a410', grams: 100, note: 'peito de frango sem pele grelhado em cubos macios' },
      { foodId: 'a88', grams: 80, note: 'batata-doce cozida em cubos' },
      { foodId: 'a100', grams: 60, note: 'floretes de brócolis cozidos no vapor' },
    ],
    method:
      'Grelhar o peito de frango em cubos em frigideira antiaderente tampada por alguns minutos para não ressecar. Cozinhar a batata-doce até ficar macia e preparar os floretes de brócolis no vapor. Reunir tudo em prato pequeno e servir morno.',
    glp1Profile: {
      focusTags: ['alta proteína magra', 'prático para marmita', 'baixo volume', 'equilibrado'],
      scenario: 'Organização de almoços rápidos para levar ao trabalho ou manter na geladeira durante a semana.',
      portionGuidance: 'Cortar o frango em cubos menores ajuda a comer devagar e perceber a saciedade.',
      toleranceNotes: 'Se o brócolis causar gases em dias sensíveis, cozinhar mais tempo até ficar bem macio ou reduzir a porção.',
    },
    yieldPortions: null,
    testedInKitchen: false,
    allergens: ['Sem alergênicos comuns nos ingredientes base'],
    sourceRef: 'TACO 4ª ed. (#410, #88, #100); Guia Alimentar MS (2014).',
    reviewedBy: null,
    reviewedAt: null,
  },
  {
    id: 'AJ06',
    collectionId: 'almocos-jantares-10',
    status: 'draft_test',
    name: 'Bowl frio de atum com arroz integral, tomate e alface',
    description:
      'Refeição fria e sem cheiro de fogão, pronta em minutos com atum bem drenado e vegetais frescos.',
    ingredients: [
      { foodId: 'a277', grams: 80, note: 'atum em conserva bem drenado' },
      { foodId: 'a1', grams: 70, note: 'arroz integral cozido e resfriado' },
      { foodId: 'a157', grams: 50, note: 'tomate picado sem excesso de sementes' },
      { foodId: 'a78', grams: 30, note: 'folhas rasgadas de alface crespa higienizada' },
    ],
    method:
      'Escorrer muito bem o atum em peneira para retirar o excesso de líquido da lata. Dispor as folhas de alface crespa na base da tigela e juntar o arroz integral frio e o tomate picado. Finalizar com o atum por cima e misturar suavemente na hora de comer.',
    glp1Profile: {
      focusTags: ['opção fria', 'sem fogão', 'odor suave', 'montagem rápida'],
      scenario: 'Dias quentes ou manhãs e tardes em que cheiro de comida cozinhando incomoda.',
      portionGuidance: 'Prato fresco que pode ser montado rápido e consumido aos poucos com calma.',
      toleranceNotes: 'Contém peixe. Drenar bem o atum reduz a gordura adicionada e melhora a leveza.',
    },
    yieldPortions: null,
    testedInKitchen: false,
    allergens: ['Peixe'],
    sourceRef: 'TACO 4ª ed. (#277, #1, #157, #78); Guia Alimentar MS (2014).',
    reviewedBy: null,
    reviewedAt: null,
  },
  {
    id: 'AJ07',
    collectionId: 'almocos-jantares-10',
    status: 'draft_test',
    name: 'Músculo cozido macio com mandioca e couve-flor no vapor',
    description:
      'Carne bovina magra de cozimento lento que desmancha no garfo, servida com mandioca macia e couve-flor leve.',
    ingredients: [
      { foodId: 'a371', grams: 90, note: 'músculo bovino sem gordura cozido na pressão' },
      { foodId: 'a129', grams: 70, note: 'mandioca cozida até ficar bem macia' },
      { foodId: 'a118', grams: 60, note: 'couve-flor cozida no vapor' },
    ],
    method:
      'Cozinhar o músculo magro em panela de pressão com água e ervas naturais até desfiar com o garfo. Cozinhar a mandioca até ficar macia e a couve-flor no vapor. Servir em porção enxuta com um fio mínimo do próprio caldo de cozimento.',
    glp1Profile: {
      focusTags: ['carne bem macia', 'alta proteína', 'preparo em lote', 'comida de verdade'],
      scenario: 'Para variar do frango e do peixe usando um corte econômico, suculento e fácil de mastigar.',
      portionGuidance: 'Priorize a carne cozida no início do prato e ajuste a mandioca ao apetite do dia.',
      toleranceNotes: 'Naturalmente sem glúten e sem lactose. Evitar excesso de gordura visível antes do cozimento.',
    },
    yieldPortions: null,
    testedInKitchen: false,
    allergens: ['Sem alergênicos comuns nos ingredientes base'],
    sourceRef: 'TACO 4ª ed. (#371, #129, #118); Guia Alimentar MS (2014).',
    reviewedBy: null,
    reviewedAt: null,
  },
  {
    id: 'AJ08',
    collectionId: 'almocos-jantares-10',
    status: 'draft_test',
    name: 'Salmão grelhado compacto com batata cozida, cenoura e abobrinha',
    description:
      'Porção menor de salmão grelhado em fogo brando acompanhada de legumes cozidos suaves para equilíbrio de gorduras boas e proteína.',
    ingredients: [
      { foodId: 'a317', grams: 80, note: 'filé de salmão sem pele grelhado' },
      { foodId: 'a91', grams: 80, note: 'batata inglesa cozida em cubos' },
      { foodId: 'a109', grams: 50, note: 'cenoura cozida macia' },
      { foodId: 'a70', grams: 50, note: 'abobrinha italiana cozida' },
    ],
    method:
      'Grelhar a porção de salmão sem pele em frigideira antiaderente quente sem adicionar óleo extra, virando com cuidado. Cozinhar batata, cenoura e abobrinha até ficarem bem macias. Servir imediatamente em prato pequeno.',
    glp1Profile: {
      focusTags: ['porção controlada', 'ômega 3 natural', 'legumes macios', 'alta proteína'],
      scenario: 'Refeição especial e leve para fins de semana sem exagerar na gordura total do prato.',
      portionGuidance: 'Porção propositalmente compacta (80 g) porque o salmão é mais rico em gorduras naturais.',
      toleranceNotes: 'Contém peixe. Evitar fritar com manteiga ou azeite livre para manter boa digestão.',
    },
    yieldPortions: null,
    testedInKitchen: false,
    allergens: ['Peixe'],
    sourceRef: 'TACO 4ª ed. (#317, #91, #109, #70); Mozaffarian et al. (2025).',
    reviewedBy: null,
    reviewedAt: null,
  },
  {
    id: 'AJ09',
    collectionId: 'almocos-jantares-10',
    status: 'draft_test',
    name: 'Tofu dourado com lentilha cozida e abobrinha',
    description:
      'Opção vegetal prática combinando proteína de soja, fibras suaves da lentilha e vegetais leves em uma única tigela.',
    ingredients: [
      { foodId: 'a584', grams: 100, note: 'tofu firme em cubos dourados sem óleo' },
      { foodId: 'a577', grams: 90, note: 'lentilha bem cozida com pouco caldo' },
      { foodId: 'a70', grams: 60, note: 'abobrinha italiana cozida em meias-luas' },
      { foodId: 'a157', grams: 40, note: 'tomate picado fresco' },
    ],
    method:
      'Secar levemente os cubos de tofu com papel-toalha e dourar em frigideira antiaderente em fogo médio. Aquecer a lentilha bem cozida junto à abobrinha em meias-luas. Montar na tigela e finalizar com tomate fresco picado.',
    glp1Profile: {
      focusTags: ['base vegetal', 'fibras naturais', 'sem lactose', 'textura variada'],
      scenario: 'Para dias em que se prefere variar de carnes ou em rotinas vegetarianas acompanhadas.',
      portionGuidance: 'Misturar o tofu à lentilha garante saciedade estável em um bowl compacto.',
      toleranceNotes: 'Contém soja. Em caso de sensibilidade a leguminosas, deixar a lentilha de molho antes de cozinhar.',
    },
    yieldPortions: null,
    testedInKitchen: false,
    allergens: ['Soja'],
    sourceRef: 'TACO 4ª ed. (#584, #577, #70, #157); Guia Alimentar MS (2014).',
    reviewedBy: null,
    reviewedAt: null,
  },
  {
    id: 'AJ10',
    collectionId: 'almocos-jantares-10',
    status: 'draft_test',
    name: 'Suflê leve de frango desfiado com ovo, ricota e espinafre',
    description:
      'Preparação assada aerada e individual que entrega alta densidade proteica em textura extremamente macia.',
    ingredients: [
      { foodId: 'a408', grams: 70, note: 'peito de frango sem pele cozido e desfiado' },
      { foodId: 'a489', grams: 50, note: '1 ovo inteiro batido' },
      { foodId: 'a469', grams: 40, note: 'ricota fresca esfarelada' },
      { foodId: 'a119', grams: 40, note: 'folhas de espinafre bem picadas' },
    ],
    method:
      'Misturar o ovo batido com a ricota esfarelada, o frango desfiado e o espinafre picado até ficar homogêneo. Transferir para um ramequim pequeno e levar ao forno preaquecido a 180 °C até crescer de leve e firmar completamente no centro. Esperar amornar dois minutos antes de servir.',
    glp1Profile: {
      focusTags: ['textura aerada', 'alta proteína', 'porção individual', 'jantar leve'],
      scenario: 'Jantar rápido e nutritivo de apenas 200 g para noites de pouca fome.',
      portionGuidance: 'Combina frango, ovo e ricota em um único ramequim macio e fácil de consumir devagar.',
      toleranceNotes: 'Contém ovo e lactose. Pode ser preparado em dobro e refrigerado em pote fechado por até 2 dias.',
    },
    yieldPortions: null,
    testedInKitchen: false,
    allergens: ['Ovo', 'Leite e derivados (lactose)'],
    sourceRef: 'TACO 4ª ed. (#408, #489, #469, #119); SBD manejo nutricional GLP-1.',
    reviewedBy: null,
    reviewedAt: null,
  },
];
