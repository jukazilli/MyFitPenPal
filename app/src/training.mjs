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

export const exerciseGroups = [
  'Pernas e Glúteos',
  'Costas',
  'Peito',
  'Ombros',
  'Braços',
  'Abdômen e Core',
  'Cardio e Mobilidade',
];

const gifPath = (id) => `/exercises-media/${id}.webp`;

// 50 essential exercises covering home and gym, preserving legacy IDs: chair, arms, mobility, row, leg, press.
export const exerciseCatalog = [
  // Pernas e Glúteos (15)
  ['chair', 'Sentar e levantar (cadeira)', 'Pernas e Glúteos', 'casa', 'bw', 'Apoie os pés firmes no chão, empurre pelos calcanhares e suba mantendo o tronco alinhado.'],
  ['leg', 'Leg press 45°', 'Pernas e Glúteos', 'academia', 'kg', 'Mantenha a lombar apoiada no encosto e evite travar completamente os joelhos na extensão.'],
  ['goblet-squat', 'Agachamento goblet', 'Pernas e Glúteos', 'academia', 'kg', 'Segure a carga próxima ao peito, desça com controle e suba mantendo os joelhos alinhados aos pés.'],
  ['sumo-squat', 'Agachamento sumô', 'Pernas e Glúteos', 'casa', 'bw', 'Afaste os pés além da largura dos ombros com pontas levemente para fora e desça com postura ereta.'],
  ['forward-lunge', 'Avanço (afundo) frontal', 'Pernas e Glúteos', 'casa', 'bw', 'Dê um passo firme à frente, desça verticalmente controlando o equilíbrio e empurre para retornar.'],
  ['step-up', 'Subida no banco (step-up)', 'Pernas e Glúteos', 'casa', 'bw', 'Apoie todo o pé no degrau firme e suba empurrando com a perna da frente sem impulso excessivo.'],
  ['step-up-db', 'Step-up com halteres', 'Pernas e Glúteos', 'academia', 'kg', 'Mantenha os ombros baixos e tronco estável enquanto eleva o corpo sobre o banco ou caixa.'],
  ['rdl-db', 'Levantamento terra romeno', 'Pernas e Glúteos', 'academia', 'kg', 'Empurre o quadril para trás mantendo coluna neutra e halteres rentes às pernas.'],
  ['hip-thrust', 'Elevação pélvica (hip thrust)', 'Pernas e Glúteos', 'academia', 'kg', 'Apoie a parte alta das costas, suba contraindo os glúteos e pause brevemente no topo.'],
  ['glute-bridge', 'Ponte de glúteos no solo', 'Pernas e Glúteos', 'casa', 'bw', 'Deite com joelhos dobrados, eleve o quadril pelos calcanhares e evite arquear demais a lombar.'],
  ['leg-extension', 'Cadeira extensora', 'Pernas e Glúteos', 'academia', 'kg', 'Estenda os joelhos de forma controlada e desça sem deixar o peso bater no final.'],
  ['leg-curl', 'Flexão de perna em pé', 'Pernas e Glúteos', 'casa', 'bw', 'Apoie as mãos para equilíbrio e flexione o calcanhar em direção ao glúteo com ritmo constante.'],
  ['calf-raise', 'Panturrilha em pé no degrau', 'Pernas e Glúteos', 'casa', 'bw', 'Suba o máximo na ponta dos pés, pause por um instante e desça alongando lentamente.'],
  ['calf-seated', 'Panturrilha sentado na cadeira', 'Pernas e Glúteos', 'casa', 'bw', 'Mantenha os joelhos a 90 graus e eleve os calcanhares de forma contínua e controlada.'],
  ['hip-abduction', 'Abdução de quadril em pé', 'Pernas e Glúteos', 'academia', 'kg', 'Estabilize o tronco e afaste a perna lateralmente sem inclinar o corpo para o lado.'],

  // Costas (7)
  ['row', 'Remada sentada na polia', 'Costas', 'academia', 'kg', 'Puxe o triângulo em direção ao abdômen, aproximando as escápulas e mantendo os ombros relaxados.'],
  ['row-rope', 'Remada sentada com corda', 'Costas', 'academia', 'kg', 'Mantenha o peito aberto e puxe as pontas da corda junto ao tronco sem balançar a lombar.'],
  ['lat-pulldown', 'Puxada frontal com elástico', 'Costas', 'casa', 'bw', 'Incline levemente o tronco e puxe o elástico em direção aos quadris com os cotovelos próximos ao corpo.'],
  ['pulldown-cable', 'Puxada inclinada na polia', 'Costas', 'academia', 'kg', 'Conduza o cotovelo para baixo e para trás mantendo o abdômen firme durante toda a repetição.'],
  ['one-arm-row', 'Remada unilateral na polia', 'Costas', 'academia', 'kg', 'Estabilize o tronco sem girar o quadril e puxe até o cotovelo passar suavemente a linha do corpo.'],
  ['barbell-row', 'Remada curvada com barra', 'Costas', 'academia', 'kg', 'Mantenha coluna neutra e joelhos levemente flexionados, puxando a barra na direção do umbigo.'],
  ['superman-row', 'Superman (extensão lombar)', 'Costas', 'casa', 'bw', 'Deite de barriga para baixo, eleve suavemente o peito e puxe os cotovelos aproximando as escápulas.'],

  // Peito (6)
  ['press', 'Supino na polia (sentado)', 'Peito', 'academia', 'kg', 'Empurre à frente mantendo as escápulas apoiadas e abdômen firme, retornando com controle.'],
  ['wall-pushup', 'Flexão de braços na parede', 'Peito', 'casa', 'bw', 'Apoie as mãos na parede na altura do peito, desça em linha reta e empurre suavemente.'],
  ['incline-pushup', 'Flexão inclinada na cadeira', 'Peito', 'casa', 'bw', 'Mantenha o corpo alinhado da cabeça aos pés e leve o peito em direção ao apoio firme.'],
  ['db-bench', 'Supino reto com halteres', 'Peito', 'academia', 'kg', 'Desça os halteres na linha do peito com cotovelos em diagonal e empurre de forma estável.'],
  ['db-incline', 'Supino inclinado com halteres', 'Peito', 'academia', 'kg', 'No banco inclinado, empurre em linha reta acima do peito mantendo os pés firmes no chão.'],
  ['cable-fly', 'Crucifixo na polia', 'Peito', 'academia', 'kg', 'Mantenha cotovelos levemente flexionados e aproxime as mãos à frente sentindo o peitoral.'],

  // Ombros (6)
  ['arms', 'Elevação de braços frontal', 'Ombros', 'casa', 'bw', 'Eleve o braço até a altura dos ombros mantendo o pescoço relaxado e sem balançar o tronco.'],
  ['shoulder-press', 'Desenvolvimento com halteres', 'Ombros', 'academia', 'kg', 'Empurre os halteres acima da cabeça sem arquear a lombar e desça até a altura das orelhas.'],
  ['lateral-raise', 'Elevação lateral em pé', 'Ombros', 'casa', 'bw', 'Levante os cotovelos lateralmente até a linha dos ombros com movimento fluido e sem encolher o trapézio.'],
  ['lateral-raise-db', 'Elevação lateral com halter', 'Ombros', 'academia', 'kg', 'Suba o halter lateralmente com leve flexão no cotovelo e controle total na descida.'],
  ['rear-fly', 'Crucifixo inverso inclinado', 'Ombros', 'academia', 'kg', 'Abra os braços para trás focando na parte posterior dos ombros e mantendo o pescoço alinhado.'],
  ['face-pull', 'Face pull com corda', 'Ombros', 'academia', 'kg', 'Puxe a corda em direção à testa afastando as mãos e abrindo bem o peitoral ao final.'],

  // Braços (4)
  ['bicep-chair', 'Rosca bíceps na cadeira', 'Braços', 'casa', 'bw', 'Mantenha os cotovelos próximos ao corpo, suba flexionando os braços e desça devagar.'],
  ['hammer-curl', 'Rosca martelo na polia', 'Braços', 'academia', 'kg', 'Segure a corda com pegada neutra e flexione os cotovelos sem mover os ombros.'],
  ['tricep-pushdown', 'Tríceps na polia (barra)', 'Braços', 'academia', 'kg', 'Fixe os cotovelos ao lado do corpo e estenda os antebraços para baixo com controle.'],
  ['tricep-overhead', 'Tríceps acima da cabeça', 'Braços', 'casa', 'bw', 'Mantenha os cotovelos apontados para cima enquanto estende e retorna suavemente.'],

  // Abdômen e Core (5)
  ['plank', 'Prancha frontal com elevação', 'Abdômen e Core', 'casa', 'bw', 'Ative abdômen e glúteos mantendo o quadril estável durante o apoio dos antebraços.'],
  ['crunch-band', 'Abdominal supra com elástico', 'Abdômen e Core', 'casa', 'bw', 'Suba enrolando suavemente a coluna sem puxar o pescoço e expire na contração.'],
  ['russian-twist', 'Torção russa sentada', 'Abdômen e Core', 'casa', 'bw', 'Mantenha o peito erguido e gire o tronco de um lado para o outro com ritmo controlado.'],
  ['dead-bug', 'Dead bug (core controlado)', 'Abdômen e Core', 'casa', 'bw', 'Mantenha a lombar em contato com o apoio enquanto move braço e perna alternadamente.'],
  ['mountain-climber', 'Escalador (mountain climber)', 'Abdômen e Core', 'casa', 'bw', 'Em posição de prancha alta, traga um joelho de cada vez em direção ao peito sem elevar demais o quadril.'],

  // Cardio e Mobilidade (7)
  ['mobility', 'Mobilidade de ombros na parede', 'Cardio e Mobilidade', 'casa', 'bw', 'Desenhe um círculo amplo e suave com o braço mantendo o tronco paralelo à parede.'],
  ['cat-cow', 'Mobilidade gato e vaca', 'Cardio e Mobilidade', 'casa', 'bw', 'Alterne entre arredondar e estender suavemente a coluna sincronizando com a respiração.'],
  ['hip-stretch', 'Alongamento de quadril', 'Cardio e Mobilidade', 'casa', 'bw', 'Avance levemente o quadril à frente até sentir alongamento confortável na coxa posterior.'],
  ['hamstring-stretch', 'Alongamento posterior de coxa', 'Cardio e Mobilidade', 'casa', 'bw', 'Sente com coluna ereta, incline o tronco suavemente à frente e respire sem forçar dor.'],
  ['marching', 'Marcha estacionária leve', 'Cardio e Mobilidade', 'casa', 'bw', 'Alterne joelhos e braços em ritmo confortável para aquecimento ou cardio de baixo impacto.'],
  ['treadmill-walk', 'Caminhada inclinada na esteira', 'Cardio e Mobilidade', 'academia', 'bw', 'Mantenha postura erguida, passos naturais e evite se apoiar nos pegadores durante a caminhada.'],
  ['bike', 'Bicicleta ergométrica', 'Cardio e Mobilidade', 'academia', 'bw', 'Ajuste o selim na altura do quadril e mantenha cadência confortável ao longo do tempo planejado.'],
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

export const DEFAULT_REST_SECONDS = 90;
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
    sets: [newSet(), newSet()],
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

export const suggestions = [
  suggestion('home', 'Treino em casa', 'Movimentos guiados sem academia', 'home-workout', [
    { title: 'Treino A · Corpo inteiro', ids: ['chair', 'wall-pushup', 'lat-pulldown', 'glute-bridge', 'plank'] },
    { title: 'Treino B · Pernas e core', ids: ['sumo-squat', 'forward-lunge', 'step-up', 'calf-raise', 'dead-bug'] },
    { title: 'Treino C · Cardio e mobilidade', ids: ['marching', 'mobility', 'cat-cow', 'hip-stretch', 'hamstring-stretch'] },
  ]),
  suggestion('gym', 'Treino na academia', 'Força com máquinas, cabos e halteres', 'gym', [
    { title: 'Treino A · Inferiores e core', ids: ['leg', 'goblet-squat', 'rdl-db', 'leg-extension', 'hip-thrust', 'plank'] },
    { title: 'Treino B · Superiores completos', ids: ['row', 'press', 'shoulder-press', 'pulldown-cable', 'hammer-curl', 'tricep-pushdown'] },
  ]),
  suggestion('muscle', 'Saúde muscular · Força', 'Equilíbrio de força e mobilidade', '', [
    { title: 'Treino A · Empurrar e pernas', ids: ['chair', 'db-bench', 'shoulder-press', 'glute-bridge', 'tricep-overhead'] },
    { title: 'Treino B · Puxar e estabilidade', ids: ['row-rope', 'face-pull', 'bicep-chair', 'step-up-db', 'mobility'] },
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
    exercises,
    series: d.series
      .filter((s) => exercises[s.exerciseIndex])
      .map((s) => ({
        ...s,
        exerciseId: exercises[s.exerciseIndex].id,
        templateSetId: uid(),
        rest: 0,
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
