// Routine (container) -> training (template) -> exercises/series -> independent session.
import { validSeries } from './workout-records.mjs';
import { validDate } from './recurrence.mjs';

const uid = () => crypto.randomUUID();
const clone = (x) => structuredClone(x);
const nameOf = (x) => {
  const name = String(x ?? '').trim().slice(0, 160);
  if (!name) throw Error('Informe um nome.');
  return name;
};

export const DEFAULT_REST_SECONDS = 90;

export const exerciseGroups = [
  'Peito',
  'Costas',
  'Quadríceps',
  'Glúteos e Posteriores',
  'Panturrilha',
  'Ombros',
  'Bíceps',
  'Tríceps',
  'Abdômen e Core',
  'Cardio e Mobilidade',
];

const gifPath = (id) => `/exercises-media/${id}.webp`;

// 150 verified exercises with animated WebP demos stored in Cloudflare R2.
// Preserves legacy IDs: chair, arms, mobility, row, leg, press (plus all 44 from v1.1).
export const exerciseCatalog = [
  // PEITO (18)
  ['press', 'Supino na polia (sentado)', 'Peito', 'academia', 'kg', 'Empurre à frente mantendo escápulas apoiadas e abdômen firme, retornando com controle.'],
  ['db-bench', 'Supino reto com halteres', 'Peito', 'academia', 'kg', 'Desça os halteres na linha do peito com cotovelos em diagonal e empurre de forma estável.'],
  ['db-incline', 'Supino inclinado com halteres', 'Peito', 'academia', 'kg', 'No banco inclinado, empurre em linha reta acima do peito mantendo os pés firmes no chão.'],
  ['bb-bench', 'Supino reto com barra', 'Peito', 'academia', 'kg', 'Desça a barra de forma controlada até a linha do peito e empurre mantendo os ombros encaixados.'],
  ['bb-incline', 'Supino inclinado com barra', 'Peito', 'academia', 'kg', 'Foque na porção superior do peitoral, descendo a barra até a altura da clavícula.'],
  ['bb-decline', 'Supino declinado com barra', 'Peito', 'academia', 'kg', 'Estabilize os pés no apoio e conduza a barra até a parte baixa do peitoral com controle.'],
  ['db-decline', 'Supino declinado com halteres', 'Peito', 'academia', 'kg', 'Mantenha punhos firmes e desça os halteres em arco suave sem afastar demais os cotovelos.'],
  ['db-fly', 'Crucifixo reto (bola suíça)', 'Peito', 'academia', 'kg', 'Abra os braços com leve flexão nos cotovelos e contraia o peitoral ao unir os halteres.'],
  ['db-incline-fly', 'Crucifixo inclinado (bola suíça)', 'Peito', 'academia', 'kg', 'Mantenha abdômen firme para estabilizar o tronco enquanto abre e fecha os braços.'],
  ['cable-fly', 'Crucifixo declinado na polia', 'Peito', 'academia', 'kg', 'Aproxime as mãos à frente com cotovelos levemente flexionados e segure brevemente a contração.'],
  ['cable-crossover', 'Crucifixo baixo na polia (crossover)', 'Peito', 'academia', 'kg', 'Puxe os cabos de baixo para cima unindo as mãos na altura do peito.'],
  ['band-chest-press', 'Supino em pé com elástico', 'Peito', 'casa', 'bw', 'Prenda o elástico atrás do tronco, estabilize o core e empurre à frente com controle.'],
  ['chest-dip', 'Mergulho para peito (paralelas)', 'Peito', 'academia', 'bw', 'Incline levemente o tronco à frente e desça com controle até sentir alongamento confortável.'],
  ['wall-pushup', 'Flexão de braços na parede', 'Peito', 'casa', 'bw', 'Apoie as mãos na parede na altura do peito, desça em linha reta e empurre suavemente.'],
  ['incline-pushup', 'Flexão inclinada na cadeira', 'Peito', 'casa', 'bw', 'Mantenha o corpo alinhado da cabeça aos pés e leve o peito em direção ao apoio firme.'],
  ['knee-pushup', 'Flexão de joelhos inclinada', 'Peito', 'casa', 'bw', 'Apoie os joelhos confortavelmente e desça o peito entre as mãos mantendo a coluna neutra.'],
  ['diamond-pushup', 'Flexão diamante', 'Peito', 'casa', 'bw', 'Aproxime polegares e indicadores formando um losango; foco intenso em tríceps e peitoral interno.'],
  ['db-pullover', 'Pullover com halter', 'Peito', 'academia', 'kg', 'Com braços quase estendidos, leve o halter atrás da cabeça sentindo peito e dorsais alongarem.'],

  // COSTAS (18)
  ['row', 'Remada sentada na polia (triângulo)', 'Costas', 'academia', 'kg', 'Puxe o triângulo em direção ao abdômen aproximando as escápulas e sem balançar a lombar.'],
  ['row-rope', 'Remada sentada com corda', 'Costas', 'academia', 'kg', 'Abra o peito e puxe as pontas da corda junto às costelas com controle na volta.'],
  ['lat-pulldown', 'Puxada frontal com elástico', 'Costas', 'casa', 'bw', 'Incline levemente o tronco e puxe o elástico em direção aos quadris mantendo cotovelos próximos.'],
  ['pulldown-cable', 'Puxada inclinada na polia', 'Costas', 'academia', 'kg', 'Conduza o cotovelo para baixo e para trás mantendo o abdômen firme durante toda a repetição.'],
  ['lat-pull-wide', 'Puxada alta em pé (polia)', 'Costas', 'academia', 'kg', 'Estabilize o tronco e puxe a barra em direção ao alto do peito aproximando as escápulas.'],
  ['lat-pull-close', 'Puxada supinada (pegada inversa)', 'Costas', 'academia', 'kg', 'Com palmas voltadas para você, puxe até a linha do queixo mantendo os ombros longe das orelhas.'],
  ['straight-arm-pull', 'Pulldown braço reto na polia', 'Costas', 'academia', 'kg', 'Com braços semiestendidos, empurre a barra até as coxas concentrando a força nos dorsais.'],
  ['one-arm-row', 'Remada unilateral na polia', 'Costas', 'academia', 'kg', 'Estabilize o tronco sem girar o quadril e puxe até o cotovelo passar suavemente a linha do corpo.'],
  ['barbell-row', 'Remada curvada com barra', 'Costas', 'academia', 'kg', 'Mantenha coluna neutra e joelhos levemente flexionados, puxando a barra na direção do umbigo.'],
  ['db-bent-row', 'Remada curvada com halteres', 'Costas', 'academia', 'kg', 'Incline o tronco para frente com costas retas e puxe ambos os halteres junto ao quadril.'],
  ['db-one-arm-row', 'Remada serrote (unilateral halter)', 'Costas', 'academia', 'kg', 'Apoie um lado no banco, mantenha o tronco firme e puxe o halter em direção ao bolso.'],
  ['tbar-row', 'Remada cavalinho (landmine)', 'Costas', 'academia', 'kg', 'Mantenha o peito aberto e puxe a carga até o abdômen sem arredondar a região lombar.'],
  ['machine-row', 'Remada na máquina', 'Costas', 'academia', 'kg', 'Apoie o peito no encosto e puxe fechando as escápulas com pausa curta no final.'],
  ['assisted-pullup', 'Barra fixa assistida (elástico)', 'Costas', 'academia', 'bw', 'Use o elástico sob os joelhos ou pés e suba levando o peito em direção à barra.'],
  ['inverted-row', 'Remada invertida (australiana)', 'Costas', 'academia', 'bw', 'Mantenha corpo reto como prancha e puxe o peito em direção à barra baixa.'],
  ['shrug-db', 'Encolhimento com halteres', 'Costas', 'academia', 'kg', 'Eleve os ombros na direção das orelhas sem girar a articulação e desça devagar.'],
  ['superman-row', 'Superman (extensão lombar)', 'Costas', 'casa', 'bw', 'Deite de barriga para baixo, eleve suavemente o peito e puxe os cotovelos aproximando escápulas.'],
  ['hyperextension', 'Hiperextensão reversa no banco', 'Costas', 'academia', 'bw', 'Eleve as pernas de forma controlada acionando glúteos e lombar sem forçar o pescoço.'],

  // QUADRÍCEPS (17)
  ['leg', 'Leg press 45°', 'Quadríceps', 'academia', 'kg', 'Mantenha a lombar apoiada no encosto e evite travar completamente os joelhos na extensão.'],
  ['leg-press-single', 'Leg press unilateral', 'Quadríceps', 'academia', 'kg', 'Trabalhe uma perna por vez com carga moderada para equilibrar força entre os lados.'],
  ['chair', 'Sentar e levantar (cadeira)', 'Quadríceps', 'casa', 'bw', 'Apoie os pés firmes no chão, empurre pelos calcanhares e suba mantendo o tronco alinhado.'],
  ['goblet-squat', 'Agachamento goblet', 'Quadríceps', 'academia', 'kg', 'Segure a carga próxima ao peito, desça com controle e suba empurrando o chão.'],
  ['bb-squat', 'Agachamento livre com barra', 'Quadríceps', 'academia', 'kg', 'Trave o abdômen antes de descer e mantenha a barra equilibrada sobre a parte alta das costas.'],
  ['smith-squat', 'Agachamento no Smith', 'Quadríceps', 'academia', 'kg', 'Posicione os pés confortavelmente à frente da linha da barra e desça com tronco firme.'],
  ['hack-squat', 'Agachamento hack', 'Quadríceps', 'academia', 'kg', 'Apoie bem as costas e ombros na máquina, desça devagar e empurre sem tirar o quadril do encosto.'],
  ['front-squat', 'Agachamento frontal', 'Quadríceps', 'academia', 'kg', 'Cotovelos elevados ajudam a manter o tronco reto durante toda a descida e subida.'],
  ['bulgarian-split', 'Agachamento split (búlgaro)', 'Quadríceps', 'academia', 'kg', 'Mantenha a maior parte do peso na perna da frente e desça o joelho de trás em linha reta.'],
  ['forward-lunge', 'Avanço (afundo) frontal', 'Quadríceps', 'casa', 'bw', 'Dê um passo firme à frente, desça verticalmente controlando o equilíbrio e empurre para retornar.'],
  ['reverse-lunge', 'Afundo reverso (passada trás)', 'Quadríceps', 'casa', 'bw', 'Dê um passo para trás preservando estabilidade do joelho da frente e suba pelo calcanhar.'],
  ['walking-lunge', 'Passada caminhando', 'Quadríceps', 'academia', 'kg', 'Passos contínuos e equilibrados mantendo abdômen ativo e tronco vertical.'],
  ['step-up', 'Subida no banco (step-up)', 'Quadríceps', 'casa', 'bw', 'Apoie todo o pé no degrau firme e suba empurrando com a perna da frente sem impulso.'],
  ['step-up-db', 'Step-up com halteres', 'Quadríceps', 'academia', 'kg', 'Mantenha os ombros baixos e tronco estável enquanto eleva o corpo sobre o banco ou caixa.'],
  ['leg-extension', 'Cadeira extensora', 'Quadríceps', 'academia', 'kg', 'Estenda os joelhos de forma controlada e desça sem deixar o peso bater no final.'],
  ['single-leg-ext', 'Cadeira extensora unilateral', 'Quadríceps', 'academia', 'kg', 'Execute um lado por vez com amplitude completa e pausa de um segundo no topo.'],
  ['wall-sit', 'Agachamento isométrico na parede', 'Quadríceps', 'casa', 'bw', 'Apoie toda a coluna na parede com joelhos próximos de 90° e mantenha a respiração fluida.'],
  ['sissy-squat', 'Agachamento sissy', 'Quadríceps', 'academia', 'bw', 'Incline o tronco para trás projetando os joelhos suavemente à frente com apoio se necessário.'],

  // GLÚTEOS E POSTERIORES (17)
  ['hip-thrust', 'Elevação pélvica (Smith/barra)', 'Glúteos e Posteriores', 'academia', 'kg', 'Apoie a parte alta das costas, suba contraindo os glúteos e pause brevemente no topo.'],
  ['bb-hip-thrust', 'Elevação pélvica com barra livre', 'Glúteos e Posteriores', 'academia', 'kg', 'Use proteção na barra sobre o quadril e empurre pelos calcanhares sem arquear a lombar.'],
  ['glute-bridge', 'Ponte de glúteos no solo', 'Glúteos e Posteriores', 'casa', 'bw', 'Deite com joelhos dobrados, eleve o quadril pelos calcanhares e contraia no topo.'],
  ['single-glute-bridge', 'Ponte de glúteos unilateral', 'Glúteos e Posteriores', 'casa', 'bw', 'Mantenha o quadril nivelado sem girar ao subir apoiando apenas uma perna.'],
  ['frog-pump', 'Frog pump (ponte borboleta)', 'Glúteos e Posteriores', 'casa', 'bw', 'Una as solas dos pés com joelhos abertos e faça elevações curtas focando nos glúteos.'],
  ['sumo-squat', 'Agachamento sumô', 'Glúteos e Posteriores', 'casa', 'bw', 'Afaste os pés além da largura dos ombros com pontas para fora e desça com postura ereta.'],
  ['rdl-db', 'Levantamento terra romeno (halteres)', 'Glúteos e Posteriores', 'academia', 'kg', 'Empurre o quadril para trás mantendo coluna neutra e halteres rentes às pernas.'],
  ['bb-rdl', 'Terra romeno com barra', 'Glúteos e Posteriores', 'academia', 'kg', 'Deslize a barra próxima às coxas até sentir alongamento posterior e suba contraindo glúteos.'],
  ['single-rdl', 'Terra romeno unilateral', 'Glúteos e Posteriores', 'academia', 'kg', 'Estabilize o tornozelo e desça o tronco em equilíbrio estendendo a perna oposta para trás.'],
  ['good-morning', 'Good morning com barra', 'Glúteos e Posteriores', 'academia', 'kg', 'Mantenha carga leve, joelhos semiflexionados e dobre apenas pelo quadril preservando a lombar.'],
  ['leg-curl-machine', 'Mesa / cadeira flexora', 'Glúteos e Posteriores', 'academia', 'kg', 'Puxe os calcanhares com controle evitando levantar o quadril do apoio durante a repetição.'],
  ['leg-curl-band', 'Flexão de perna com elástico', 'Glúteos e Posteriores', 'casa', 'bw', 'Prenda o elástico no tornozelo e flexione o joelho mantendo a coxa estabilizada.'],
  ['leg-curl', 'Flexão de perna em pé', 'Glúteos e Posteriores', 'casa', 'bw', 'Apoie as mãos para equilíbrio e flexione o calcanhar em direção ao glúteo com ritmo constante.'],
  ['glute-kickback', 'Coice de glúteo na polia', 'Glúteos e Posteriores', 'academia', 'kg', 'Empurre a perna para trás contraindo o glúteo sem arquear excessivamente a lombar.'],
  ['hip-abduction', 'Abdução de quadril em pé', 'Glúteos e Posteriores', 'academia', 'kg', 'Estabilize o tronco e afaste a perna lateralmente sem inclinar o corpo para o lado.'],
  ['band-abduction', 'Abdução lateral com elástico', 'Glúteos e Posteriores', 'casa', 'bw', 'Mantenha o quadril estável e abra o joelho contra a resistência da mini band.'],
  ['kb-swing', 'Swing / agachamento kettlebell', 'Glúteos e Posteriores', 'academia', 'kg', 'Use o impulso firme do quadril para projetar a carga com coluna neutra e core ativo.'],
  ['external-rotation', 'Rotação externa de quadril sentado', 'Glúteos e Posteriores', 'casa', 'bw', 'Mantenha o tronco ereto e gire suavemente a perna para trabalhar mobilidade e glúteos.'],

  // PANTURRILHA (6)
  ['calf-raise', 'Panturrilha em pé no degrau', 'Panturrilha', 'casa', 'bw', 'Suba o máximo na ponta dos pés, pause por um instante e desça alongando lentamente.'],
  ['calf-seated', 'Panturrilha sentado na cadeira', 'Panturrilha', 'casa', 'bw', 'Mantenha os joelhos a 90° e eleve os calcanhares de forma contínua e controlada.'],
  ['calf-smith', 'Panturrilha sentado no Smith', 'Panturrilha', 'academia', 'kg', 'Ajuste a carga sobre as coxas e faça amplitude completa sem dar impulso rápido.'],
  ['calf-leg-press', 'Panturrilha no leg press', 'Panturrilha', 'academia', 'kg', 'Apoie somente a ponta dos pés na borda inferior da plataforma com joelhos quase estendidos.'],
  ['calf-wall', 'Panturrilha na parede (isometria)', 'Panturrilha', 'casa', 'bw', 'Estabilize na parede e controle bem a subida e descida dos calcanhares.'],
  ['calf-db', 'Panturrilha em pé com halteres', 'Panturrilha', 'academia', 'kg', 'Segure os halteres ao lado do corpo e concentre em subir alto e descer devagar.'],

  // OMBROS (15)
  ['shoulder-press', 'Desenvolvimento sentado (halteres)', 'Ombros', 'academia', 'kg', 'Empurre os halteres acima da cabeça sem arquear a lombar e desça até a altura das orelhas.'],
  ['bb-ohp', 'Desenvolvimento em pé (halteres)', 'Ombros', 'academia', 'kg', 'Ative abdômen e glúteos para manter o tronco firme durante todo o movimento acima da cabeça.'],
  ['arnold-press', 'Desenvolvimento Arnold', 'Ombros', 'academia', 'kg', 'Inicie com palmas voltadas para você e gire suavemente para frente enquanto empurra para cima.'],
  ['arms', 'Elevação frontal com halter', 'Ombros', 'casa', 'bw', 'Eleve o braço até a altura dos ombros mantendo o pescoço relaxado e sem balançar o tronco.'],
  ['db-front-raise', 'Elevação frontal alternada', 'Ombros', 'academia', 'kg', 'Suba um braço de cada vez até a linha dos olhos mantendo cotovelo levemente dobrado.'],
  ['cable-front-raise', 'Elevação frontal na polia', 'Ombros', 'academia', 'kg', 'Tensão constante no cabo: eleve com controle e segure a descida lentamente.'],
  ['lateral-raise', 'Elevação lateral em pé', 'Ombros', 'casa', 'bw', 'Levante os cotovelos lateralmente até a linha dos ombros sem encolher o trapézio.'],
  ['lateral-raise-db', 'Elevação lateral com halter', 'Ombros', 'academia', 'kg', 'Suba o halter lateralmente com leve flexão no cotovelo e controle total na descida.'],
  ['cable-lateral', 'Elevação lateral na polia', 'Ombros', 'academia', 'kg', 'A polia mantém resistência desde o início do movimento até a altura dos ombros.'],
  ['band-lateral', 'Elevação lateral com elástico', 'Ombros', 'casa', 'bw', 'Pise no elástico e eleve lateralmente mantendo os ombros afastados das orelhas.'],
  ['rear-fly', 'Crucifixo inverso inclinado', 'Ombros', 'academia', 'kg', 'Abra os braços para trás focando na parte posterior dos ombros e pescoço alinhado.'],
  ['rear-delt-cable', 'Crucifixo inverso na polia', 'Ombros', 'academia', 'kg', 'Sente com tronco estável e puxe os cabos para trás abrindo a linha dos ombros.'],
  ['face-pull', 'Face pull com corda (polia)', 'Ombros', 'academia', 'kg', 'Puxe a corda em direção à testa afastando as mãos e abrindo bem o peitoral ao final.'],
  ['band-face-pull', 'Face pull com elástico', 'Ombros', 'casa', 'bw', 'Excelente para postura: puxe na direção do rosto mantendo os cotovelos altos.'],
  ['upright-row', 'Remada alta', 'Ombros', 'academia', 'kg', 'Conduza os cotovelos para cima até a linha do peito com carga confortável e sem dor no ombro.'],

  // BÍCEPS (11)
  ['bicep-chair', 'Rosca bíceps na cadeira', 'Bíceps', 'casa', 'bw', 'Mantenha os cotovelos próximos ao corpo, suba flexionando os braços e desça devagar.'],
  ['bicep-curl-db', 'Rosca direta com halteres', 'Bíceps', 'academia', 'kg', 'Evite balançar o tronco e mantenha a descida controlada em cada repetição.'],
  ['bb-bicep-curl', 'Rosca direta com barra', 'Bíceps', 'academia', 'kg', 'Punhos neutros e cotovelos fixos ao lado das costelas durante todo o movimento.'],
  ['cable-bicep-curl', 'Rosca bíceps na polia', 'Bíceps', 'academia', 'kg', 'A polia mantém tensão constante no bíceps tanto na subida quanto na descida.'],
  ['hammer-curl', 'Rosca martelo na polia (corda)', 'Bíceps', 'academia', 'kg', 'Segure a corda com pegada neutra e flexione os cotovelos sem mover os ombros.'],
  ['concentration-curl', 'Rosca concentrada', 'Bíceps', 'academia', 'kg', 'Apoie o cotovelo na parte interna da coxa para isolar o bíceps sem roubo.'],
  ['incline-curl', 'Rosca inclinada no banco', 'Bíceps', 'academia', 'kg', 'Com o tronco inclinado para trás, o alongamento inicial potencializa o trabalho do bíceps.'],
  ['preacher-curl', 'Rosca Scott (banco/máquina)', 'Bíceps', 'academia', 'kg', 'Apoie bem a parte posterior dos braços e evite estender bruscamente no final da descida.'],
  ['band-bicep-curl', 'Rosca bíceps com elástico', 'Bíceps', 'casa', 'bw', 'Pise firme no elástico e mantenha postura ereta enquanto flexiona os cotovelos.'],
  ['wrist-curl', 'Rosca punho (antebraço)', 'Bíceps', 'academia', 'kg', 'Apoie o antebraço e movimente apenas o punho com carga leve e ritmo controlado.'],

  // TRÍCEPS (10)
  ['tricep-pushdown', 'Tríceps na polia (barra)', 'Tríceps', 'academia', 'kg', 'Fixe os cotovelos ao lado do corpo e estenda os antebraços para baixo com controle.'],
  ['rope-pushdown', 'Tríceps corda (polia)', 'Tríceps', 'academia', 'kg', 'Abra suavemente as pontas da corda no final da extensão para contração completa.'],
  ['single-pushdown', 'Tríceps unilateral na polia', 'Tríceps', 'academia', 'kg', 'Trabalhe um braço de cada vez corrigindo diferenças de força entre os lados.'],
  ['skull-crusher', 'Tríceps testa na polia', 'Tríceps', 'academia', 'kg', 'Deite estabilizado e estenda apenas os antebraços mantendo os cotovelos alinhados.'],
  ['tricep-overhead', 'Tríceps acima da cabeça', 'Tríceps', 'casa', 'bw', 'Mantenha os cotovelos apontados para cima enquanto estende e retorna suavemente.'],
  ['db-french', 'Tríceps francês com elástico', 'Tríceps', 'casa', 'bw', 'Estabilize o abdômen e estenda os braços acima da cabeça contra a resistência do elástico.'],
  ['db-kickback', 'Tríceps coice em suspensão', 'Tríceps', 'academia', 'bw', 'Mantenha cotovelos altos e estenda totalmente os antebraços sem mover os ombros.'],
  ['bench-dip', 'Mergulho no banco', 'Tríceps', 'casa', 'bw', 'Mantenha as costas próximas à borda do banco e flexione os cotovelos confortavelmente.'],
  ['band-tricep', 'Extensão de tríceps com elástico', 'Tríceps', 'casa', 'bw', 'Fixe o elástico em ponto alto e empurre para baixo com cotovelos colados ao tronco.'],
  ['close-grip-bench', 'Supino fechado com barra W', 'Tríceps', 'academia', 'kg', 'Mantenha as mãos mais próximas e os cotovelos rentes ao tronco enfatizando o tríceps.'],

  // ABDÔMEN E CORE (14)
  ['plank', 'Prancha frontal com elevação', 'Abdômen e Core', 'casa', 'bw', 'Ative abdômen e glúteos mantendo o quadril estável durante o apoio dos antebraços.'],
  ['side-plank', 'Prancha lateral', 'Abdômen e Core', 'casa', 'bw', 'Alinhe ombro, quadril e tornozelos mantendo o tronco firme sem deixar o quadril cair.'],
  ['plank-tap', 'Prancha com elevação de perna', 'Abdômen e Core', 'casa', 'bw', 'Eleve uma perna por vez de forma lenta sem arquear a região lombar.'],
  ['crunch-band', 'Abdominal supra com elástico', 'Abdômen e Core', 'casa', 'bw', 'Suba enrolando suavemente a coluna sem puxar o pescoço e expire na contração.'],
  ['cable-crunch', 'Abdominal ajoelhado na polia', 'Abdômen e Core', 'academia', 'kg', 'Mantenha o quadril fixo e flexione apenas o tronco trazendo as costelas ao quadril.'],
  ['bicycle-crunch', 'Abdominal bicicleta', 'Abdômen e Core', 'casa', 'bw', 'Gire o tronco suavemente aproximando ombro do joelho oposto sem forçar a cervical.'],
  ['leg-raise', 'Elevação de pernas com elástico', 'Abdômen e Core', 'casa', 'bw', 'Mantenha a lombar apoiada no solo enquanto sobe e desce as pernas com controle.'],
  ['flutter-kicks', 'Batida alternada de pernas (flutter)', 'Abdômen e Core', 'casa', 'bw', 'Mantenha a lombar firme no chão com movimentos curtos e respiração contínua.'],
  ['v-up', 'Abdominal canivete oblíquo (V-up)', 'Abdômen e Core', 'casa', 'bw', 'Eleve tronco e pernas simultaneamente com ritmo controlado evitando impulso brusco.'],
  ['dead-bug', 'Dead bug (core controlado)', 'Abdômen e Core', 'casa', 'bw', 'Mantenha a lombar em contato com o chão enquanto move braço e perna alternadamente.'],
  ['bird-dog', 'Perdigueiro (bird-dog) com elástico', 'Abdômen e Core', 'casa', 'bw', 'Em quatro apoios, estenda braço e perna opostos preservando o alinhamento do quadril.'],
  ['russian-twist', 'Torção russa sentada', 'Abdômen e Core', 'casa', 'bw', 'Mantenha o peito erguido e gire o tronco de um lado para o outro com ritmo controlado.'],
  ['mountain-climber', 'Escalador (mountain climber)', 'Abdômen e Core', 'casa', 'bw', 'Em prancha alta, traga um joelho de cada vez em direção ao peito sem elevar demais o quadril.'],
  ['ab-wheel', 'Rollout na bola suíça', 'Abdômen e Core', 'casa', 'bw', 'Role à frente mantendo abdômen contraído e retorne sem deixar a lombar afundar.'],
  ['heel-touch', 'Toque nos pés sentado', 'Abdômen e Core', 'casa', 'bw', 'Controle a flexão lateral e mantenha respiração constante durante a execução.'],

  // CARDIO E MOBILIDADE (16)
  ['treadmill-walk', 'Caminhada inclinada na esteira', 'Cardio e Mobilidade', 'academia', 'bw', 'Mantenha postura erguida, passos naturais e evite se apoiar nos pegadores da esteira.'],
  ['treadmill-run', 'Corrida leve na esteira', 'Cardio e Mobilidade', 'academia', 'bw', 'Mantenha cadência confortável, olhar à frente e aterrisse de forma suave.'],
  ['bike', 'Bicicleta ergométrica', 'Cardio e Mobilidade', 'academia', 'bw', 'Ajuste o selim na altura do quadril e mantenha ritmo confortável durante o tempo planejado.'],
  ['elliptical', 'Elíptico (baixo impacto)', 'Cardio e Mobilidade', 'academia', 'bw', 'Mantenha postura ereta distribuindo o esforço entre pernas e braços de forma contínua.'],
  ['rowing-cardio', 'Remo ergômetro', 'Cardio e Mobilidade', 'academia', 'bw', 'Empurre primeiro com as pernas, depois incline levemente o tronco e finalize puxando os braços.'],
  ['stepmill', 'Simulador de escada', 'Cardio e Mobilidade', 'academia', 'bw', 'Passos completos apoiando o pé inteiro no degrau sem debruçar o peso sobre os corrimãos.'],
  ['marching', 'Marcha estacionária leve', 'Cardio e Mobilidade', 'casa', 'bw', 'Alterne joelhos e braços em ritmo confortável para aquecimento ou cardio de baixo impacto.'],
  ['place-jog', 'Corrida estacionária leve', 'Cardio e Mobilidade', 'casa', 'bw', 'Mantenha passos leves na ponta dos pés e respiração ritmada durante o intervalo ativo.'],
  ['jumping-jack', 'Polichinelo com elástico', 'Cardio e Mobilidade', 'casa', 'bw', 'Coordene abertura de pernas e braços com pouso suave nos joelhos.'],
  ['mobility', 'Mobilidade de ombros na parede', 'Cardio e Mobilidade', 'casa', 'bw', 'Desenhe um círculo amplo e suave com o braço mantendo o tronco paralelo à parede.'],
  ['cat-cow', 'Mobilidade gato e vaca', 'Cardio e Mobilidade', 'casa', 'bw', 'Alterne entre arredondar e estender suavemente a coluna sincronizando com a respiração.'],
  ['hip-90-90', 'Mobilidade de quadril 90/90', 'Cardio e Mobilidade', 'casa', 'bw', 'Alterne suavemente a rotação dos joelhos para melhorar mobilidade do quadril sem forçar dor.'],
  ['thoracic-rot', 'Rotação torácica (livro aberto)', 'Cardio e Mobilidade', 'casa', 'bw', 'Deite de lado e abra o braço superior acompanhando com o olhar para soltar a região torácica.'],
  ['hip-stretch', 'Alongamento de quadril', 'Cardio e Mobilidade', 'casa', 'bw', 'Avance levemente o quadril à frente até sentir alongamento confortável na coxa posterior.'],
  ['hamstring-stretch', 'Alongamento posterior de coxa', 'Cardio e Mobilidade', 'casa', 'bw', 'Sente com coluna ereta, incline o tronco suavemente à frente e respire sem forçar dor.'],
  ['quad-stretch', 'Alongamento de quadríceps na cadeira', 'Cardio e Mobilidade', 'casa', 'bw', 'Puxe suavemente o tornozelo aproximando o calcanhar do glúteo com postura confortável.'],
  ['fire-hydrant', 'Círculos de quadril em pé', 'Cardio e Mobilidade', 'casa', 'bw', 'Gire suavemente a articulação do quadril com apoio firme para aquecer antes do treino.'],
  ['hip-adduction', 'Alongamento de adutores', 'Cardio e Mobilidade', 'casa', 'bw', 'Afaste as pernas suavemente mantendo coluna neutra e respiração calma.'],
  ['child-pose', 'Postura da criança (relaxamento)', 'Cardio e Mobilidade', 'casa', 'bw', 'Sente sobre os calcanhares, alongue os braços à frente e respire fundo para descomprimir a lombar.'],
].map(([id, name, group, env, type, cue]) => ({
  id,
  name,
  group,
  env,
  type,
  cue,
  gif: gifPath(id),
}));

export function resolveExerciseCatalogItem(exercise) {
  if (!exercise) return null;
  if (exercise.catalogId) {
    const byId = exerciseCatalog.find((x) => x.id === exercise.catalogId);
    if (byId) return byId;
  }
  const normName = String(exercise.name ?? '').trim().toLowerCase();
  return exerciseCatalog.find((x) => x.name.toLowerCase() === normName) ?? null;
}

export const newSet = () => ({ id: uid(), load: '', reps: '', rest: DEFAULT_REST_SECONDS });
export function newExercise(id) {
  const c = exerciseCatalog.find((x) => x.id === id);
  if (!c) throw Error('Exercício indisponível.');
  return {
    id: uid(),
    catalogId: c.id,
    name: c.name,
    group: c.group,
    type: c.type,
    cue: c.cue,
    gif: c.gif,
    sets: [newSet(), newSet(), newSet()],
  };
}
export const newTraining = () => ({ id: uid(), name: '', days: [], time: '', revision: 0, exercises: [] });
export const newRoutine = (name) => ({ id: uid(), name: nameOf(name), trainings: [] });

const suggestion = (id, name, desc, image, groups) => ({
  id,
  name,
  desc,
  image,
  trainings: groups.map(({ title, ids }, i) => ({
    id: id + '-' + i,
    name: title,
    days: [],
    time: '',
    revision: 0,
    exercises: ids.map((c, j) => ({
      ...newExercise(c),
      id: id + '-' + i + '-' + j,
      sets: [0, 1, 2].map((k) => ({ ...newSet(), id: id + '-' + i + '-' + j + '-' + k })),
    })),
  })),
});

// 6 coherent, structured workout splits (compounds first -> accessories -> isolation, 3 sets x 01:30 default rest).
// Note: keeps legacy IDs 'home', 'gym', 'muscle' and keeps gym[0] starting with 'leg' (kg).
export const suggestions = [
  suggestion('home', 'Treino em casa · Sem academia', 'Rotina A/B/C com peso corporal e elástico', 'home-workout', [
    { title: 'Treino A · Corpo inteiro', ids: ['chair', 'incline-pushup', 'lat-pulldown', 'glute-bridge', 'lateral-raise', 'plank'] },
    { title: 'Treino B · Inferiores e glúteos', ids: ['sumo-squat', 'reverse-lunge', 'step-up', 'single-glute-bridge', 'calf-raise', 'dead-bug'] },
    { title: 'Treino C · Cardio e mobilidade', ids: ['marching', 'mountain-climber', 'mobility', 'cat-cow', 'hip-90-90', 'hamstring-stretch'] },
  ]),
  suggestion('gym', 'Academia · A/B Superior e Inferior', 'Equilíbrio completo em 4 dias/semana', 'gym', [
    { title: 'Treino A · Inferiores e core', ids: ['leg', 'goblet-squat', 'rdl-db', 'leg-extension', 'hip-thrust', 'calf-raise', 'plank'] },
    { title: 'Treino B · Superiores completos', ids: ['db-bench', 'row', 'shoulder-press', 'pulldown-cable', 'lateral-raise-db', 'hammer-curl', 'tricep-pushdown'] },
  ]),
  suggestion('ppl', 'Academia · A/B/C (Push / Pull / Legs)', 'Divisão clássica para força e hipertrofia', 'gym', [
    { title: 'Treino A · Peito, Ombros e Tríceps', ids: ['db-bench', 'db-incline', 'cable-fly', 'shoulder-press', 'lateral-raise-db', 'tricep-pushdown', 'rope-pushdown'] },
    { title: 'Treino B · Costas, Posterior e Bíceps', ids: ['lat-pull-wide', 'barbell-row', 'one-arm-row', 'face-pull', 'rear-fly', 'bicep-curl-db', 'hammer-curl'] },
    { title: 'Treino C · Pernas, Glúteos e Core', ids: ['leg', 'bb-rdl', 'bb-hip-thrust', 'leg-extension', 'leg-curl-machine', 'calf-smith', 'cable-crunch'] },
  ]),
  suggestion('glutes', 'Foco Glúteos e Pernas', 'Ênfase em inferiores com base na academia', 'gym', [
    { title: 'Treino A · Glúteos e Posteriores', ids: ['bb-hip-thrust', 'bb-rdl', 'sumo-squat', 'hip-abduction', 'glute-kickback', 'calf-raise'] },
    { title: 'Treino B · Quadríceps e Core', ids: ['leg', 'bulgarian-split', 'step-up-db', 'leg-extension', 'plank', 'crunch-band'] },
  ]),
  suggestion('muscle', 'Iniciante · Corpo Inteiro (Full Body)', 'Base segura de força 2x a 3x/semana', '', [
    { title: 'Treino A · Base de força 1', ids: ['leg', 'press', 'row', 'shoulder-press', 'glute-bridge', 'plank'] },
    { title: 'Treino B · Base de força 2', ids: ['goblet-squat', 'db-incline', 'pulldown-cable', 'bicep-chair', 'tricep-pushdown', 'dead-bug'] },
  ]),
  suggestion('cardio-mob', 'Cardio e Mobilidade', 'Condicionamento leve e recuperação ativa', 'home-workout', [
    { title: 'Treino A · Cardio progressivo', ids: ['treadmill-walk', 'bike', 'elliptical'] },
    { title: 'Treino B · Mobilidade completa', ids: ['mobility', 'cat-cow', 'hip-90-90', 'thoracic-rot', 'hip-stretch', 'hamstring-stretch', 'child-pose'] },
  ]),
];

export function copyRoutine(g) {
  return {
    ...clone(g),
    id: uid(),
    trainings: g.trainings.map((t) => ({
      ...clone(t),
      id: uid(),
      revision: 0,
      exercises: t.exercises.map((e) => ({
        ...clone(e),
        id: uid(),
        sets: e.sets.map((s) => ({ ...s, id: uid() })),
      })),
    })),
  };
}
const restValue = (v) => {
  const n = Number(v);
  if (!Number.isInteger(n) || n < 0 || n > 3600) throw Error('Informe um descanso de 0 a 3600 segundos.');
  return n;
};
const normalizeTarget = (s, type) => {
  const load = String(s.load ?? '').trim().replace(',', '.');
  const reps = String(s.reps ?? '').trim();
  if (reps) validSeries({ load: type === 'kg' ? load : '', reps });
  else if (type === 'kg' && load) validSeries({ load, reps: '1' });
  return { ...s, load: type === 'kg' ? load : '', reps, rest: restValue(s.rest) };
};
export function validateTraining(t) {
  const name = nameOf(t.name);
  if (!t.exercises.length) throw Error('Adicione pelo menos um exercício.');
  if (t.exercises.length > 40) throw Error('Limite de 40 exercícios por treino.');
  const days = [...new Set(t.days)];
  if (days.some((x) => !Number.isInteger(x) || x < 0 || x > 6)) throw Error('Dias inválidos.');
  if (t.time && !/^([01]\d|2[0-3]):[0-5]\d$/.test(t.time)) throw Error('Horário inválido.');
  return {
    ...t,
    name,
    days: days.sort(),
    exercises: t.exercises.map((e) => {
      if (!e.sets.length || e.sets.length > 40) throw Error('Mantenha de 1 a 40 séries por exercício.');
      return { ...e, name: nameOf(e.name), sets: e.sets.map((s) => normalizeTarget(s, e.type)) };
    }),
  };
}
export function saveTraining(routines, gid, t) {
  const group = routines.find((g) => g.id === gid);
  if (!group) throw Error('Rotina indisponível.');
  const valid = validateTraining(t);
  const old = group.trainings.find((w) => w.id === t.id);
  return routines.map((g) =>
    g.id === gid
      ? {
          ...g,
          trainings: old
            ? g.trainings.map((w) => (w.id === t.id ? { ...valid, revision: (w.revision || 0) + 1 } : w))
            : [...g.trainings, valid],
        }
      : g,
  );
}
function previous(history, e, i) {
  const list = [...history].sort((a, b) => (b.finishedAt || b.date || '').localeCompare(a.finishedAt || a.date || ''));
  for (const h of list) {
    const rows = h.series.filter(
      (r) => (e.catalogId && r.catalogId === e.catalogId) || (!r.catalogId && r.exercise === e.name),
    );
    const hit = rows.some((r) => Number.isInteger(r.ordinal)) ? rows.find((r) => r.ordinal === i) : rows[i];
    if (hit) return hit;
  }
  return null;
}
export function beginSession(t, gid, history = [], now = Date.now()) {
  const ex = t.exercises.map((e) => {
    const meta = resolveExerciseCatalogItem(e);
    return {
      ...clone(e),
      gif: e.gif ?? meta?.gif ?? null,
      group: e.group ?? meta?.group ?? '',
      cue: e.cue ?? meta?.cue ?? '',
      sets: undefined,
    };
  });
  const series = t.exercises.flatMap((e) =>
    e.sets.map((s, i) => {
      const p = previous(history, e, i);
      return {
        id: uid(),
        templateSetId: s.id,
        exerciseId: e.id,
        load: '',
        reps: '',
        targetLoad: s.load,
        targetReps: s.reps,
        previousLoad: p?.load ?? '',
        previousReps: p?.reps ?? '',
        rest: s.rest,
        done: false,
      };
    }),
  );
  return {
    version: 2,
    id: uid(),
    name: t.name,
    routineId: gid || null,
    trainingId: t.id,
    sourceRevision: t.revision || 0,
    sourceStructure: structureSignature(t),
    exercises: ex,
    series,
    startedAt: new Date(now).toISOString(),
    restUntil: null,
    restOwner: null,
    restTotal: null,
  };
}
export function migrateTrainingDraft(d) {
  if (!d || d.version === 2) return d;
  const exercises = d.exercises.map((n) => {
    const c = exerciseCatalog.find((x) => x.name === n || x.name.toLowerCase().startsWith(String(n).toLowerCase()));
    return {
      id: uid(),
      catalogId: c?.id || null,
      name: n,
      group: c?.group || '',
      cue: c?.cue || '',
      type: c?.type || 'kg',
      gif: c?.gif || null,
    };
  });
  return {
    ...d,
    version: 2,
    routineId: null,
    trainingId: null,
    sourceRevision: null,
    startedAt: null,
    restUntil: null,
    restOwner: null,
    restTotal: null,
    exercises,
    series: d.series
      .filter((s) => exercises[s.exerciseIndex])
      .map((s) => ({
        ...s,
        exerciseId: exercises[s.exerciseIndex].id,
        templateSetId: uid(),
        rest: DEFAULT_REST_SECONDS,
        targetLoad: '',
        targetReps: '',
        previousLoad: '',
        previousReps: '',
      })),
  };
}
export function rowsFor(d, eid) {
  return d.series.filter((s) => s.exerciseId === eid);
}
function rowOf(d, id) {
  const r = d.series.find((s) => s.id === id);
  if (!r) throw Error('Série indisponível.');
  return r;
}
function exerciseOf(d, id) {
  const e = d.exercises.find((x) => x.id === id);
  if (!e) throw Error('Exercício indisponível.');
  return e;
}
function patchRow(d, id, patch) {
  return { ...d, series: d.series.map((s) => (s.id === id ? { ...s, ...patch } : s)) };
}
function clearOwner(d, id) {
  return d.restOwner === id ? { ...d, restOwner: null, restUntil: null, restTotal: null } : d;
}
export function updateSessionSet(d, id, field, value) {
  const r = rowOf(d, id);
  if (!['load', 'reps'].includes(field)) throw Error('Campo inválido.');
  value = String(value).slice(0, 20);
  if (r[field] === value) return d;
  return clearOwner(patchRow(d, id, { [field]: value, done: false }), id);
}
export function confirmSessionSet(d, id, now = Date.now()) {
  const r = rowOf(d, id);
  const e = exerciseOf(d, r.exerciseId);
  if (r.done) return clearOwner(patchRow(d, id, { done: false }), id);
  const reps = r.reps.trim() ? r.reps : r.previousReps || r.targetReps;
  const load = e.type === 'kg' ? (r.load.trim() ? r.load : r.previousLoad || r.targetLoad) : '';
  if (e.type === 'kg' && String(load).trim() === '') throw Error('Informe a carga em kg (0 se aplicável).');
  const normalized = validSeries({ reps, load });
  return {
    ...patchRow(d, id, { ...normalized, done: true }),
    restOwner: r.rest > 0 ? id : null,
    restUntil: r.rest > 0 ? now + r.rest * 1000 : null,
    restTotal: r.rest > 0 ? r.rest : null,
  };
}
export function setRest(d, id, value, now = Date.now()) {
  rowOf(d, id);
  const rest = restValue(value);
  const next = patchRow(d, id, { rest });
  return d.restOwner === id
    ? {
        ...next,
        restOwner: rest ? id : null,
        restUntil: rest ? now + rest * 1000 : null,
        restTotal: rest || null,
      }
    : next;
}
export const skipRest = (d) => ({ ...d, restUntil: null, restOwner: null, restTotal: null });
export function adjustRest(d, deltaSeconds, now = Date.now()) {
  if (!d?.restUntil || !d.restOwner) return d;
  const remaining = Math.max(0, Math.ceil((d.restUntil - now) / 1000));
  const nextSec = Math.min(3600, remaining + Math.trunc(deltaSeconds));
  if (nextSec <= 0) return skipRest(d);
  const nextTotal = Math.max(d.restTotal || nextSec, nextSec);
  return { ...d, restUntil: now + nextSec * 1000, restTotal: nextTotal };
}
export function clearExpiredRest(d, now = Date.now()) {
  if (!d?.restUntil) return null;
  return d.restUntil <= now ? skipRest(d) : null;
}
export function addSessionSet(d, eid) {
  exerciseOf(d, eid);
  const rows = rowsFor(d, eid);
  if (rows.length >= 40) throw Error('Limite de 40 séries.');
  const last = rows.at(-1);
  return {
    ...d,
    series: [
      ...d.series,
      {
        id: uid(),
        templateSetId: uid(),
        exerciseId: eid,
        load: '',
        reps: '',
        targetLoad: last?.targetLoad || '',
        targetReps: last?.targetReps || '',
        previousLoad: '',
        previousReps: '',
        rest: last?.rest ?? DEFAULT_REST_SECONDS,
        done: false,
      },
    ],
  };
}
export function removeSessionSet(d, id) {
  const r = rowOf(d, id);
  if (rowsFor(d, r.exerciseId).length <= 1) throw Error('Mantenha pelo menos uma série.');
  return clearOwner({ ...d, series: d.series.filter((s) => s.id !== id) }, id);
}
export function addSessionExercise(d, cid) {
  if (d.exercises.length >= 40) throw Error('Limite de 40 exercícios.');
  const e = newExercise(cid);
  const { sets, ...exercise } = e;
  let next = { ...d, exercises: [...d.exercises, exercise] };
  for (const s of sets) next = addSessionSet(next, e.id);
  return next;
}
export function removeSessionExercise(d, eid) {
  exerciseOf(d, eid);
  const rows = rowsFor(d, eid);
  let next = {
    ...d,
    exercises: d.exercises.filter((e) => e.id !== eid),
    series: d.series.filter((s) => s.exerciseId !== eid),
  };
  for (const s of rows) next = clearOwner(next, s.id);
  return next;
}
export function moveExercise(d, eid, delta) {
  const exercises = [...d.exercises];
  const i = exercises.findIndex((e) => e.id === eid);
  const j = i + delta;
  if (i < 0 || j < 0 || j >= exercises.length) return d;
  [exercises[i], exercises[j]] = [exercises[j], exercises[i]];
  return { ...d, exercises };
}
export function replaceExercise(d, eid, cid) {
  const i = d.exercises.findIndex((e) => e.id === eid);
  if (i < 0) throw Error('Exercício indisponível.');
  const next = addSessionExercise(removeSessionExercise(d, eid), cid);
  const exercises = [...next.exercises];
  const e = exercises.pop();
  exercises.splice(i, 0, e);
  return { ...next, exercises };
}
export function sessionStats(d) {
  const done = d.series.filter((s) => s.done);
  return {
    done: done.length,
    total: d.series.length,
    volume: done.reduce(
      (n, s) => n + (d.exercises.find((e) => e.id === s.exerciseId)?.type === 'kg' ? Number(s.load) * Number(s.reps) : 0),
      0,
    ),
  };
}
export function sessionRecord(d, name, date, now = Date.now()) {
  if (!validDate(date)) throw Error('Data inválida.');
  const series = d.exercises.flatMap((e) =>
    rowsFor(d, e.id).flatMap((r, i) =>
      r.done
        ? [{ id: r.id, exercise: e.name, exerciseId: e.id, catalogId: e.catalogId, ordinal: i, type: e.type, rest: r.rest, ...validSeries(r) }]
        : [],
    ),
  );
  if (!series.length) throw Error('Conclua pelo menos uma série realizada antes de finalizar.');
  return {
    id: d.id,
    name: nameOf(name),
    date,
    routineId: d.routineId,
    trainingId: d.trainingId,
    sourceRevision: d.sourceRevision,
    startedAt: d.startedAt,
    finishedAt: new Date(now).toISOString(),
    duration: d.startedAt ? Math.max(0, Math.floor((now - Date.parse(d.startedAt)) / 1000)) : null,
    series,
  };
}
function structure(t) {
  return t.exercises.map((e) => ({
    id: e.id,
    catalogId: e.catalogId,
    name: e.name,
    type: e.type,
    gif: e.gif ?? null,
    sets: e.sets.map((s) => ({ id: s.id, load: s.load || '', reps: s.reps || '', rest: s.rest || 0 })),
  }));
}
export const structureSignature = (t) => JSON.stringify(structure(t));
export function structuralTemplate(d, t) {
  return {
    ...t,
    exercises: d.exercises.map((e) => ({
      ...e,
      sets: rowsFor(d, e.id).map((r) => ({ id: r.templateSetId || r.id, load: r.targetLoad || '', reps: r.targetReps || '', rest: r.rest })),
    })),
  };
}
export function hasStructureChanges(d, t) {
  return !!t && structureSignature(structuralTemplate(d, t)) !== d.sourceStructure;
}
export function applyStructure(routines, d) {
  const g = routines.find((g) => g.id === d.routineId);
  const t = g?.trainings.find((t) => t.id === d.trainingId);
  if (!t || t.revision !== d.sourceRevision || structureSignature(t) !== d.sourceStructure) {
    throw Error('O treino original mudou. Salve a sessão sem aplicar à rotina.');
  }
  if (!hasStructureChanges(d, t)) return routines;
  return saveTraining(routines, g.id, structuralTemplate(d, t));
}
