import {
  EDITORIAL_COLLECTION_META,
  EDITORIAL_RECIPE_CANDIDATES,
} from './editorial-recipes.mjs';
import {
  ALMOCOS_COLLECTION_META,
  ALMOCOS_RECIPE_CANDIDATES,
} from './editorial-recipes-almocos.mjs';
import {
  LANCHES_COLLECTION_META,
  LANCHES_RECIPE_CANDIDATES,
} from './editorial-recipes-lanches.mjs';

export const CAFE_DA_MANHA_COLLECTION = {
  id: 'cafe-da-manha-10',
  editionNumber: '01',
  topbarLabel: 'COLEÇÃO ROTINA · CAFÉ DA MANHÃ',
  coverKicker: 'Guia prático · Para quem usa canetas emagrecedoras',
  title: '10 cafés da manhã práticos',
  subtitle: 'Pensados para a rotina com canetas emagrecedoras',
  lead: 'Opções simples, de baixo volume e foco proteico para acompanhar a sua rotina sob orientação médica e nutricional, inclusive nos dias de menor apetite.',
  coverMetaHighlights: [
    { strong: '10 preparações', span: 'Frigideira, forno, frias e líquidas' },
    { strong: 'Cálculo TACO/TBCA', span: 'Porção base, energia e macros' },
    { strong: 'Baixo volume', span: 'Pensadas para consumir sem pressa' },
  ],
  coverHeroRelPath: 'landing/public/editorial-morning.webp',
  coverHeroAlt:
    'Café da manhã brasileiro equilibrado com panqueca de banana, mamão e café sobre mesa de madeira clara',
  assetsSubdir: 'editorial-pdf-assets',
  outFileName: 'myfitpenpal-10-cafes-da-manha-rotina-canetas.pdf',
  tocIntro:
    'Use este índice para ir direto à textura e ao volume que fazem mais sentido para a sua manhã na rotina com canetas. Todos os valores correspondem à soma dos ingredientes base.',
  categoryKickers: {
    CM01: 'Frigideira · Doce natural',
    CM02: 'Frigideira · Prioridade proteica',
    CM03: 'Frigideira · Salgado leve',
    CM04: 'Clássico brasileiro · Odor suave',
    CM05: 'Sem fogão · Montagem rápida',
    CM06: 'Frigideira · Alta proteína magra',
    CM07: 'Tigela fria · Sem cozimento',
    CM08: 'Bebida gelada · Baixo esforço',
    CM09: 'Quente e cremoso · Conforto',
    CM10: 'Forno · Preparo antecipado',
  },
  quickGuideGroups: [
    {
      label: 'Pouco apetite · frias ou líquidas',
      desc: 'Sem cheiro de cozinha e fáceis de consumir aos poucos ao longo da manhã.',
      items: ['07', '08'],
    },
    {
      label: 'Prioridade proteica',
      desc: 'Maior densidade de proteína em porção compacta logo na primeira refeição.',
      items: ['02', '03', '06', '10'],
    },
    {
      label: 'Montagem rápida · odor suave',
      desc: 'Preparos simples e familiares para dias corridos ou sensíveis a aromas.',
      items: ['04', '05'],
    },
    {
      label: 'Textura macia e reconfortante',
      desc: 'Doces naturais sem açúcar adicionado, quentes ou em temperatura ambiente.',
      items: ['01', '09'],
    },
  ],
  readerChecklistTitle: 'Como aproveitar melhor na rotina com canetas',
  readerChecklist: [
    'Comece pelas primeiras garfadas de proteína e pare ao primeiro sinal de saciedade confortável',
    'Se uma porção parecer grande no dia, divida em duas etapas com pausa calma entre elas',
    'Nos dias de sensibilidade a odores, priorize as opções frias ou de montagem rápida (05, 07 e 08)',
    'Beba água em pequenos goles distribuídos entre as refeições, seguindo o seu acompanhamento profissional',
  ],
  meta: EDITORIAL_COLLECTION_META,
  recipes: EDITORIAL_RECIPE_CANDIDATES,
};

export const ALMOCOS_JANTARES_COLLECTION = {
  id: 'almocos-jantares-10',
  editionNumber: '02',
  topbarLabel: 'COLEÇÃO ROTINA · ALMOÇO E JANTAR',
  coverKicker: 'Guia prático · Para quem usa canetas emagrecedoras',
  title: '10 almoços e jantares leves',
  subtitle: 'Proteína em baixo volume para a rotina com canetas',
  lead: 'Pratos brasileiros simples, macios e com baixa gordura adicionada para sustentar sua ingestão proteica com conforto digestivo sob orientação profissional.',
  coverMetaHighlights: [
    { strong: '10 pratos principais', span: 'Frango, peixe, carne magra e vegetal' },
    { strong: 'Cálculo TACO/TBCA', span: 'Porção base, energia e macros' },
    { strong: 'Baixo volume', span: '200 g a 290 g com foco proteico' },
  ],
  coverHeroRelPath: 'app/scripts/editorial-pdf-assets-almocos/aj-cover.jpg',
  coverHeroAlt:
    'Mesa brasileira clara com prato principal leve de peixe grelhado, legumes macios e copo de água',
  assetsSubdir: 'editorial-pdf-assets-almocos',
  outFileName: 'myfitpenpal-10-almocos-e-jantares-leves-rotina-canetas.pdf',
  tocIntro:
    'Use este índice para escolher o prato ideal conforme o apetite do dia na rotina com canetas. Todos os valores correspondem à soma dos ingredientes base.',
  categoryKickers: {
    AJ01: 'Clássico brasileiro · Alta proteína',
    AJ02: 'Forno · Super leve e macio',
    AJ03: 'Ramequim individual · Conforto',
    AJ04: 'Tigela quente · Estômago sensível',
    AJ05: 'Marmita prática · Baixo volume',
    AJ06: 'Bowl frio · Sem fogão',
    AJ07: 'Cozimento lento · Carne macia',
    AJ08: 'Porção controlada · Ômega 3 natural',
    AJ09: 'Base vegetal · Fibras suaves',
    AJ10: 'Forno · Textura aerada',
  },
  quickGuideGroups: [
    {
      label: 'Pouco apetite · suaves e quentinhos',
      desc: 'Texturas delicadas e cremosas que exigem menos esforço em noites sensíveis.',
      items: ['02', '04'],
    },
    {
      label: 'Alta proteína em baixo volume',
      desc: 'Excelente densidade proteica entre 200 g e 270 g para começar pelas garfadas certas.',
      items: ['01', '03', '05', '10'],
    },
    {
      label: 'Sem fogão · prato frio',
      desc: 'Opção refrescante e rápida para dias quentes ou quando aromas quentes incomodam.',
      items: ['06'],
    },
    {
      label: 'Variedade semanal · carne, peixe e vegetal',
      desc: 'Alternativas simples para manter sabor e constância sem repetir sempre o mesmo frango.',
      items: ['07', '08', '09'],
    },
  ],
  readerChecklistTitle: 'Como aproveitar melhor na rotina com canetas',
  readerChecklist: [
    'Comece sempre pela fonte de proteína antes dos acompanhamentos para aproveitar melhor o apetite',
    'Evite frituras e excesso de óleo livre no refogado para favorecer conforto gástrico',
    'Em jantares mais sensíveis, escolha as versões macias ou quentinhas (02, 04 e 10)',
    'Deixe água em pequenos goles para os intervalos entre refeições, seguindo seu acompanhamento profissional',
  ],
  meta: ALMOCOS_COLLECTION_META,
  recipes: ALMOCOS_RECIPE_CANDIDATES,
};

export const LANCHES_SHAKES_COLLECTION = {
  id: 'lanches-shakes-10',
  editionNumber: '03',
  topbarLabel: 'COLEÇÃO ROTINA · LANCHES E SHAKES',
  coverKicker: 'Guia prático · Para quem usa canetas emagrecedoras',
  title: '10 lanches, shakes e doces leves',
  subtitle: 'Para dias de pouco apetite ou estômago sensível',
  lead: 'Preparações frias, líquidas, pastosas ou rápidas para atravessar tardes sensíveis, manter proteína ao longo do dia e matar a vontade de doce com equilíbrio.',
  coverMetaHighlights: [
    { strong: '10 opções rápidas', span: 'Shakes, cremes, salgados e doces leves' },
    { strong: 'Cálculo TACO/TBCA', span: 'Porção base, energia e macros' },
    { strong: 'Fácil aceitação', span: 'Pensadas para dias de pouco apetite' },
  ],
  coverHeroRelPath: 'app/scripts/editorial-pdf-assets-lanches/ln-cover.jpg',
  coverHeroAlt:
    'Mesa clara com shake leve de frutas, tigela de iogurte natural com mamão e copo de água fresca',
  assetsSubdir: 'editorial-pdf-assets-lanches',
  outFileName: 'myfitpenpal-10-lanches-shakes-doces-leves-rotina-canetas.pdf',
  tocIntro:
    'Use este índice para escolher entre opções líquidas, frias, salgadas ou doces leves conforme sua tolerância na rotina com canetas.',
  categoryKickers: {
    LN01: 'Bebida gelada · Baixo odor',
    LN02: 'Tigela cremosa · Fibras suaves',
    LN03: 'Vitamina lisa · Reforço proteico',
    LN04: 'Portátil · Sem fogão',
    LN05: 'Salgado rápido · Alta proteína',
    LN06: 'Sobremesa gelada · Azedinho leve',
    LN07: 'Doce morno · Textura macia',
    LN08: 'Creme frio · Porção controlada',
    LN09: 'Salgado proteico · Sem pão',
    LN10: 'Doce reconfortante · Chocolate moderado',
  },
  quickGuideGroups: [
    {
      label: 'Pouco apetite · líquidas e frias',
      desc: 'Ideais quando cheiro de cozinha incomoda ou mastigar pratos sólidos parece pesado.',
      items: ['01', '02', '03', '08'],
    },
    {
      label: 'Lanches salgados práticos',
      desc: 'Opções rápidas com boa proteína para o meio da tarde ou para levar na bolsa.',
      items: ['04', '05', '09'],
    },
    {
      label: 'Doces leves e equilibrados',
      desc: 'Alternativas macias e frescas sem excesso de açúcar para momentos de vontade de doce.',
      items: ['06', '07', '10'],
    },
    {
      label: 'Sem fogão · prontos em minutos',
      desc: 'Montagem rápida para manter constância mesmo em dias corridos.',
      items: ['01', '02', '03', '04', '05'],
    },
  ],
  readerChecklistTitle: 'Como aproveitar melhor na rotina com canetas',
  readerChecklist: [
    'Nos dias mais sensíveis, priorize as bebidas e cremes gelados em goles ou colheradas pausadas (01, 02 e 03)',
    'Não espere sentir fome intensa para comer pequenas porções equilibradas ao longo da tarde',
    'Ao incluir sementes ou frutas com mais fibras, mantenha água distribuída entre as refeições',
    'Anote no aplicativo quais texturas e temperaturas caem melhor no seu dia para levar à consulta',
  ],
  meta: LANCHES_COLLECTION_META,
  recipes: LANCHES_RECIPE_CANDIDATES,
};

export const EDITORIAL_COLLECTIONS = [
  CAFE_DA_MANHA_COLLECTION,
  ALMOCOS_JANTARES_COLLECTION,
  LANCHES_SHAKES_COLLECTION,
];

export function getEditorialCollection(id) {
  const found = EDITORIAL_COLLECTIONS.find((c) => c.id === id);
  if (!found) {
    const validIds = EDITORIAL_COLLECTIONS.map((c) => c.id).join(', ');
    throw new Error(`Coleção editorial não encontrada: "${id}". IDs válidos: ${validIds}`);
  }
  return found;
}
