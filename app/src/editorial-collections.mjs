import {
  EDITORIAL_COLLECTION_META,
  EDITORIAL_RECIPE_CANDIDATES,
} from './editorial-recipes.mjs';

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

export const EDITORIAL_COLLECTIONS = [CAFE_DA_MANHA_COLLECTION];

export function getEditorialCollection(id) {
  const found = EDITORIAL_COLLECTIONS.find((c) => c.id === id);
  if (!found) {
    const validIds = EDITORIAL_COLLECTIONS.map((c) => c.id).join(', ');
    throw new Error(`Coleção editorial não encontrada: "${id}". IDs válidos: ${validIds}`);
  }
  return found;
}
