import { saveWorkoutHistory } from './workout-records.mjs';
import { removeById } from './personal-records.mjs';
import { format } from './model.mjs';
import * as T from './training.mjs';

function normalizeSearch(value) {
  return String(value ?? '')
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .trim();
}

export function workoutUI({
  S,
  today,
  root,
  render,
  esc,
  ic,
  btn,
  back,
  title,
  meta,
  row,
  field,
  form,
  section,
  empty,
  show,
  go,
  toast,
  commitPatch,
}) {
  const api = {};
  const draft = () => S.workoutDraft;
  const personal = () => S.trainingRoutines;
  const groups = () => [...T.suggestions, ...personal()];

  let tab = 'suggest';
  let libGroup = 'Todos';
  let libEnv = 'todos';
  let libQuery = '';
  let pickerGroup = 'Todos';
  let pickerEnv = 'todos';
  let pickerQuery = '';
  let gid = null;
  let tid = null;
  let editor = null;
  let editorReturn = 'workout-group';
  let dialog = null;
  let summaryName = '';
  let historyId = null;
  let historyEdit = null;

  const grp = () => groups().find((g) => g.id === gid);
  const training = () => grp()?.trainings.find((t) => t.id === tid);
  const own = () => personal().some((g) => g.id === gid);
  const current = () => S.workouts.find((x) => x.id === historyId);
  const source = () =>
    personal()
      .find((g) => g.id === draft()?.routineId)
      ?.trainings.find((t) => t.id === draft()?.trainingId);
  const model = () => (S.page === 'workout-editor' ? editor : draft());
  const live = () => S.page === 'workout';
  const fmt = (n) => {
    n = Math.max(0, Math.floor(n || 0));
    return String(Math.floor(n / 60)).padStart(2, '0') + ':' + String(n % 60).padStart(2, '0');
  };
  const elapsed = () =>
    draft()?.startedAt ? Math.max(0, Math.floor((Date.now() - Date.parse(draft().startedAt)) / 1000)) : null;
  const days = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
  const save = (d) => commitPatch({ workoutDraft: d });
  const open = (p) => {
    dialog = null;
    show(p);
  };
  const home = () => {
    dialog = null;
    go('exercise');
  };
  const error = (message) => {
    const el = root.querySelector('.workout-dialog[open] .workout-error');
    if (el) {
      el.hidden = false;
      el.textContent = message;
    } else toast(message);
  };
  const refresh = () => render();
  const sheet = (kind, id = '', extra = '') => {
    dialog = { kind, id, extra, page: S.page };
    refresh();
  };
  const close = () => {
    dialog = null;
    refresh();
  };
  const act = (a, label, v = '', cls = 'secondary') => btn('workout-' + a, label, v, cls);
  const labelBtn = (a, label, v = '', cls = 'action-text') => act(a, esc(label), v, cls);
  const menu = (a, v, label) =>
    '<button type="button" class="workout-menu" data-action="workout-' +
    a +
    '" data-value="' +
    esc(v) +
    '" aria-label="' +
    esc(label) +
    '">' +
    ic('ellipsis', 18) +
    '</button>';

  const pending = () =>
    draft()
      ? '<div class="hero-dose"><div class="inline-row"><div><h2>Treino em andamento</h2>' +
        meta(draft().name) +
        '</div><strong data-workout-clock>' +
        (elapsed() === null ? '—' : fmt(elapsed())) +
        '</strong></div>' +
        act('resume', 'Retomar treino', '', 'primary') +
        '</div>'
      : '';

  const photo = (g) =>
    '<button class="exercise-card ' +
    (g.image ? 'photo-card' : 'dark') +
    '" data-action="workout-group" data-value="' +
    esc(g.id) +
    '">' +
    (g.image ? '<img src="/editorial/' + esc(g.image) + '.webp" alt="" width="600" height="400" decoding="sync" fetchpriority="high">' : '<span class="workout-art">' + ic('activity', 72) + '</span>') +
    '<div class="text-group">' +
    meta(g.trainings.length + (g.trainings.length === 1 ? ' treino' : ' treinos')) +
    '<strong>' +
    esc(g.name) +
    '</strong>' +
    meta(g.desc) +
    '</div><span class="workout-arrow">' +
    ic('chevron-right') +
    '</span></button>';

  const info =
    '<p class="smallprint">Adapte séries, cargas e intervalos ao seu nível. Em caso de dor articular ou desconforto incomum, interrompa o movimento e procure orientação profissional.</p>';

  function filterExercises(group, envKind, query) {
    const q = normalizeSearch(query);
    return T.exerciseCatalog.filter((x) => {
      if (envKind && envKind !== 'todos' && x.env !== envKind) return false;
      if (group && group !== 'Todos' && x.group !== group) return false;
      if (!q) return true;
      return normalizeSearch(`${x.name} ${x.group} ${x.env}`).includes(q);
    });
  }

  function renderEnvChips(activeEnv, actionName) {
    const opts = [
      ['todos', 'Todos os locais'],
      ['academia', 'Academia'],
      ['casa', 'Casa'],
    ];
    return (
      '<div class="ex-env-tabs" role="group" aria-label="Filtrar por local">' +
      opts
        .map(
          ([v, label]) =>
            '<button type="button" class="ex-env-tab" data-action="workout-' +
            actionName +
            '" data-value="' +
            v +
            '" aria-pressed="' +
            (activeEnv === v) +
            '">' +
            label +
            '</button>',
        )
        .join('') +
      '</div>'
    );
  }

  function renderChips(activeGroup, actionName) {
    const items = ['Todos', ...T.exerciseGroups];
    return (
      '<div class="ex-chips" role="group" aria-label="Filtrar por grupo muscular">' +
      items
        .map(
          (g) =>
            '<button type="button" class="ex-chip" data-action="workout-' +
            actionName +
            '" data-value="' +
            esc(g) +
            '" aria-pressed="' +
            (activeGroup === g) +
            '">' +
            esc(g) +
            '</button>',
        )
        .join('') +
      '</div>'
    );
  }

  function renderLibraryRows(items, actionName) {
    if (!items.length) return empty('Nenhum exercício encontrado com esse filtro.');
    return items
      .map(
        (x) =>
          '<button type="button" class="list-row ex-lib-row" data-action="workout-' +
          actionName +
          '" data-value="' +
          esc(x.id) +
          '">' +
          '<span class="ex-thumb"><img src="' +
          esc(x.gif) +
          '" alt="" width="64" height="44" loading="lazy" decoding="async"></span>' +
          '<span class="text-group"><strong>' +
          esc(x.name) +
          '</strong>' +
          meta(x.group + ' · ' + (x.env === 'casa' ? 'Casa' : 'Academia') + ' · ' + (x.type === 'kg' ? 'Carga e reps' : 'Repetições')) +
          '</span><span class="chev">' +
          ic('chevron-right') +
          '</span></button>',
      )
      .join('');
  }

  function libraryContent() {
    const filtered = filterExercises(libGroup, libEnv, libQuery);
    return (
      '<label class="search">' +
      ic('search') +
      '<input type="search" data-workout-lib-search="1" aria-label="Buscar exercício na biblioteca" placeholder="Buscar entre ' +
      T.exerciseCatalog.length +
      ' exercícios" value="' +
      esc(libQuery) +
      '"></label>' +
      renderEnvChips(libEnv, 'lib-env') +
      renderChips(libGroup, 'lib-group') +
      meta(filtered.length + ' de ' + T.exerciseCatalog.length + ' exercícios com demonstração animada') +
      '<div class="list" id="mfp-ex-lib-rows">' +
      renderLibraryRows(filtered, 'lib-preview') +
      '</div>' +
      info
    );
  }

  const homeContent = () =>
    title('Exercícios', '', act('history-list', ic('calendar-days') + ' Histórico', '', 'action-text')) +
    pending() +
    '<div class="tabs" role="tablist">' +
    [
      ['suggest', 'Sugestões'],
      ['library', 'Biblioteca'],
      ['own', 'Monte o seu'],
    ]
      .map(
        ([v, n]) =>
          '<button type="button" role="tab" aria-selected="' +
          (tab === v) +
          '" data-action="workout-tab" data-value="' +
          v +
          '">' +
          n +
          '</button>',
      )
      .join('') +
    '</div>' +
    (tab === 'suggest'
      ? T.suggestions.map(photo).join('') + info
      : tab === 'library'
        ? libraryContent()
        : act('new-group', ic('plus') + ' Nova rotina', '', 'primary') +
          (personal()
            .map((g) => row('dumbbell', g.name, g.trainings.length + (g.trainings.length === 1 ? ' treino' : ' treinos'), 'workout-group', g.id))
            .join('') || empty('Suas rotinas aparecem aqui. Crie uma ou copie uma sugestão.')) +
          act('free', 'Iniciar treino livre'));

  api.home = () => homeContent() + modal();
  const editRows = (e, isLive) => (isLive ? T.rowsFor(draft(), e.id) : e.sets);
  const progress = () => {
    const st = T.sessionStats(draft());
    return (
      '<div class="inline-row">' +
      meta(st.done + ' de ' + st.total + ' séries confirmadas') +
      '<strong data-workout-progress>' +
      Math.round(st.total ? (st.done / st.total) * 100 : 0) +
      '%</strong></div><div class="workout-progress"><span style="width:' +
      (st.total ? (st.done / st.total) * 100 : 0) +
      '%"></span></div>'
    );
  };
  const input = (r, e, i, key, isLive) =>
    '<input inputmode="' +
    (key === 'load' ? 'decimal' : 'numeric') +
    '" aria-label="' +
    (key === 'load' ? 'Carga' : 'Repetições') +
    ' da série ' +
    (i + 1) +
    '" data-workout-field="' +
    key +
    '" data-workout-set="' +
    esc(r.id) +
    '" data-workout-ex="' +
    esc(e.id) +
    '" value="' +
    esc(r[key]) +
    '" placeholder="' +
    esc(isLive ? (key === 'load' ? r.previousLoad || r.targetLoad : r.previousReps || r.targetReps) || '—' : '—') +
    '">';

  const exerciseCard = (e, isLive) =>
    '<div class="mfp-card workout-ex-card"><div class="inline-row"><div class="text-group workout-text"><h2>' +
    esc(e.name) +
    '</h2>' +
    meta((e.group ? e.group + ' · ' : '') + (e.type === 'kg' ? 'Carga e repetições' : 'Repetições')) +
    '</div>' +
    labelBtn('gif', 'Ver GIF', e.id) +
    menu('exercise-menu', e.id, 'Opções de ' + e.name) +
    '</div><div class="series-row workout-series ' +
    (e.type === 'bw' ? 'bodyweight' : '') +
    ' workout-labels"><span>Descanso</span>' +
    (e.type === 'kg' ? '<span>kg</span>' : '') +
    '<span>Reps</span><span class="series-head-ic">' +
    (isLive ? ic('check', 14) : '') +
    '</span></div>' +
    editRows(e, isLive)
      .map(
        (r, i) =>
          '<div class="series-row workout-series ' +
          (e.type === 'bw' ? 'bodyweight ' : '') +
          (r.done ? 'confirmed' : '') +
          '" data-workout-row="' +
          esc(r.id) +
          '">' +
          act('rest', fmt(r.rest), r.id, 'workout-rest') +
          (e.type === 'kg' ? input(r, e, i, 'load', isLive) : '') +
          input(r, e, i, 'reps', isLive) +
          (isLive
            ? '<button type="button" data-action="workout-check" data-value="' +
              esc(r.id) +
              '" aria-label="Concluir série ' +
              (i + 1) +
              '" aria-pressed="' +
              !!r.done +
              '">' +
              ic('check') +
              '</button>'
            : '<button type="button" data-action="workout-remove-set" data-value="' +
              esc(r.id) +
              '" aria-label="Remover série ' +
              (i + 1) +
              '">' +
              ic('trash-2') +
              '</button>') +
          '</div>',
      )
      .join('') +
    act('add-set', ic('plus') + ' Adicionar série', e.id) +
    '</div>';

  function restPopupHtml(d) {
    if (!d?.restUntil || d.restUntil <= Date.now()) return '';
    const rem = Math.max(0, Math.ceil((d.restUntil - Date.now()) / 1000));
    const total = Math.max(d.restTotal || rem || 1, rem);
    const pct = Math.max(0, Math.min(100, Math.round((rem / total) * 100)));
    const ownerRow = d.series.find((s) => s.id === d.restOwner);
    const ownerEx = ownerRow ? d.exercises.find((ex) => ex.id === ownerRow.exerciseId) : null;
    return (
      '<aside class="rest-popup" role="timer" aria-live="off" aria-label="Temporizador de descanso">' +
      '<div class="rest-popup__top">' +
      '<div class="rest-popup__label">' +
      ic('timer', 18) +
      '<div><strong>Descanso</strong>' +
      (ownerEx ? '<span>' + esc(ownerEx.name) + '</span>' : '') +
      '</div></div>' +
      '<strong class="rest-popup__clock" data-workout-rest-clock>' +
      fmt(rem) +
      '</strong></div>' +
      '<div class="rest-popup__bar" aria-hidden="true"><span data-workout-rest-bar style="width:' +
      pct +
      '%"></span></div>' +
      '<div class="rest-popup__actions">' +
      '<button type="button" class="rest-popup__btn" data-action="workout-rest-adjust" data-value="-15">' +
      ic('minus', 15) +
      ' 15s</button>' +
      '<button type="button" class="rest-popup__btn" data-action="workout-rest-adjust" data-value="15">' +
      ic('plus', 15) +
      ' 15s</button>' +
      '<button type="button" class="rest-popup__btn rest-popup__btn--skip" data-action="workout-skip-rest">' +
      ic('skip-forward', 15) +
      ' Pular</button>' +
      '</div></aside>'
    );
  }

  function chimeRestDone() {
    try {
      if (typeof navigator.vibrate === 'function') navigator.vibrate(120);
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = 660;
      gain.gain.setValueAtTime(0.08, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.35);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.36);
      setTimeout(() => ctx.close?.().catch(() => {}), 500);
    } catch {}
  }

  const stat = (label, val) => '<div><span class="meta">' + label + '</span><strong>' + esc(val) + '</strong></div>';
  const historyStats = (x) => {
    const volume = x.series.reduce((n, r) => n + (r.type === 'bw' ? 0 : Number(r.load || 0) * Number(r.reps)), 0);
    return (
      '<div class="workout-stats">' +
      stat('Duração', x.duration == null ? '—' : fmt(x.duration)) +
      stat('Séries', x.series.length) +
      stat('Volume', format(volume) + ' kg') +
      '</div>'
    );
  };
  const dayStrip = (t) =>
    '<div class="workout-days">' +
    days
      .map(
        (d, i) =>
          '<button type="button" data-action="workout-day" data-value="' +
          i +
          '" aria-pressed="' +
          t.days.includes(i) +
          '">' +
          d +
          '</button>',
      )
      .join('') +
    '</div>';

  function resolveGifExercise(id) {
    const direct = T.exerciseCatalog.find((x) => x.id === id);
    if (direct) return direct;
    const fromModel = model()?.exercises?.find((x) => x.id === id);
    const fromTraining = training()?.exercises?.find((x) => x.id === id);
    const ex = fromModel || fromTraining;
    if (!ex) return null;
    const catalogMatch = T.resolveExerciseCatalogItem(ex);
    return {
      ...ex,
      gif: ex.gif || catalogMatch?.gif || null,
      group: ex.group || catalogMatch?.group || '',
      env: ex.env || catalogMatch?.env || '',
      cue: ex.cue || catalogMatch?.cue || '',
    };
  }

  function modal() {
    if (!dialog || dialog.page !== S.page) return '';
    const { kind, id } = dialog;
    const m = model();
    const e = m?.exercises?.find((ex) => ex.id === id);
    const r = live() ? draft()?.series.find((s) => s.id === id) : editor?.exercises.flatMap((ex) => ex.sets).find((s) => s.id === id);
    let heading = '';
    let body = '';
    if (kind === 'gif') {
      const ex = resolveGifExercise(id);
      heading = ex?.name || 'Execução';
      const metaBadges = [
        ex?.group ? '<span class="tag">' + esc(ex.group) + '</span>' : '',
        ex?.env ? '<span class="tag">' + esc(ex.env === 'casa' ? 'Casa' : 'Academia') + '</span>' : '',
        ex?.type ? '<span class="tag">' + esc(ex.type === 'kg' ? 'Carga e repetições' : 'Peso corporal') + '</span>' : '',
      ]
        .filter(Boolean)
        .join(' ');
      body =
        (metaBadges ? '<div class="ex-badges">' + metaBadges + '</div>' : '') +
        '<div class="workout-gif workout-gif--active">' +
        (ex?.gif
          ? '<img src="' +
            esc(ex.gif) +
            '" alt="Demonstração animada de ' +
            esc(ex.name) +
            '" loading="eager" decoding="async">'
          : ic('play') + '<strong>Execução guiada</strong>') +
        '</div>' +
        (ex?.cue ? '<p class="ex-cue"><strong>Dica de execução:</strong> ' + esc(ex.cue) + '</p>' : '') +
        act('close', 'Fechar');
    }
    if (kind === 'name-group') {
      heading = id ? 'Editar rotina' : 'Nova rotina';
      body = form('workout-group-name', field('Nome da rotina', 'name', 'text', id ? grp().name : ''), 'Salvar');
    }
    if (kind === 'group-menu') {
      heading = 'Rotina';
      body = act('rename-group', 'Editar nome') + act('delete-group-ask', 'Excluir rotina', '', 'danger');
    }
    if (kind === 'training-menu') {
      heading = 'Treino';
      body = act('edit-training', 'Editar treino') + act('delete-training-ask', 'Excluir treino', '', 'danger');
    }
    if (kind === 'delete-group' || kind === 'delete-training') {
      heading = kind === 'delete-group' ? 'Excluir rotina?' : 'Excluir treino?';
      body =
        '<p>O histórico das sessões concluídas será preservado.</p>' +
        act(kind, 'Excluir', '', 'danger') +
        act('close', 'Cancelar');
    }
    if (kind === 'rest') {
      heading = 'Descanso da série';
      body =
        form('workout-rest-save', field('Segundos', 'seconds', 'number', r?.rest ?? 0), 'Salvar descanso') +
        (live() && draft()?.restOwner === id ? act('skip-rest', 'Pular descanso') : '');
    }
    if (kind === 'exercise-menu') {
      heading = e?.name || 'Exercício';
      body =
        act('rename-ex', 'Editar nome', id) +
        act('move-ex', 'Mover para cima', id + '|-1') +
        act('move-ex', 'Mover para baixo', id + '|1') +
        act('replace-ex', 'Substituir exercício', id) +
        (live() ? act('remove-set-list', 'Remover série', id) : '') +
        act('remove-ex-ask', 'Remover exercício', id, 'danger');
    }
    if (kind === 'rename-ex') {
      heading = 'Editar exercício';
      body = form('workout-ex-name', field('Nome', 'name', 'text', e?.name || ''), 'Salvar');
    }
    if (kind === 'catalog' || kind === 'replace-ex') {
      const filtered = filterExercises(pickerGroup, pickerEnv, pickerQuery);
      heading = kind === 'catalog' ? 'Adicionar exercício' : 'Substituir exercício';
      body =
        '<label class="search">' +
        ic('search') +
        '<input type="search" data-workout-picker-search="1" aria-label="Buscar exercício" placeholder="Buscar entre ' +
        T.exerciseCatalog.length +
        ' exercícios" value="' +
        esc(pickerQuery) +
        '"></label>' +
        renderEnvChips(pickerEnv, 'picker-env') +
        renderChips(pickerGroup, 'picker-group') +
        '<div class="list" id="mfp-picker-rows">' +
        renderLibraryRows(filtered, 'pick') +
        '</div>';
    }
    if (kind === 'remove-set-list') {
      heading = 'Remover série';
      body = editRows(e, true)
        .map((s, i) => act('remove-set', 'Série ' + (i + 1) + (s.done ? ' · confirmada' : ''), s.id))
        .join('');
    }
    if (kind === 'remove-set-confirm' || kind === 'remove-ex-confirm' || kind === 'replace-confirm') {
      heading = 'Remover registros desta sessão?';
      body =
        '<p>As séries confirmadas afetadas serão descartadas.</p>' +
        act('confirm-removal', 'Confirmar remoção', '', 'danger') +
        act('close', 'Cancelar');
    }
    if (kind === 'actions') {
      heading = 'Ações do treino';
      body =
        act('minimize', 'Voltar · manter sessão') +
        act('finish', 'Finalizar treino', '', 'primary') +
        act('discard-ask', 'Cancelar treino', '', 'danger');
    }
    if (kind === 'discard') {
      heading = 'Cancelar treino?';
      body =
        '<p>Os registros em andamento serão descartados. Sessões já salvas serão preservadas.</p>' +
        act('discard', 'Descartar sessão', '', 'danger') +
        act('close', 'Continuar treino');
    }
    return (
      '<dialog class="workout-dialog" aria-label="' +
      esc(heading) +
      '"><div class="workout-sheet"><div class="inline-row"><h2>' +
      esc(heading) +
      '</h2><button type="button" class="workout-menu" data-action="workout-close" aria-label="Fechar">' +
      ic('x', 18) +
      '</button></div>' +
      body +
      '<p role="alert" class="workout-error" hidden></p></div></dialog>'
    );
  }

  function detail(p) {
    const g = grp();
    const t = training();
    const d = draft();
    if (p === 'workout-group') {
      return !g
        ? back('Exercícios') + title('Rotina indisponível')
        : back('Exercícios') +
            title(g.name, '', own() ? menu('group-menu', g.id, 'Opções da rotina') : '') +
            (!own()
              ? '<div class="exercise-card photo-card workout-hero ' +
                (!g.image ? 'dark' : '') +
                '">' +
                (g.image ? '<img src="/editorial/' + esc(g.image) + '.webp" alt="" width="600" height="400" decoding="sync" fetchpriority="high">' : '') +
                '<div class="text-group"><strong>' +
                esc(g.name) +
                '</strong>' +
                meta(g.desc) +
                '</div></div>'
              : '') +
            section('Treinos da rotina') +
            (g.trainings
              .map((w) =>
                row(
                  'clipboard-list',
                  w.name,
                  w.exercises.length +
                    ' exercício(s)' +
                    (w.days.length ? ' · ' + w.days.map((i) => days[i]).join(', ') : '') +
                    (w.time ? ' · ' + w.time : ''),
                  'workout-training',
                  w.id,
                ),
              )
              .join('') || empty('Adicione o primeiro treino.')) +
            (own() ? act('new-training', ic('plus') + ' Adicionar treino') : act('copy-group', 'Adicionar às minhas rotinas'));
    }
    if (p === 'workout-training') {
      return !t
        ? back('Rotina') + title('Treino indisponível')
        : back(g.name) +
            title(t.name, '', own() ? menu('training-menu', t.id, 'Opções do treino') : '') +
            '<div class="mfp-card"><div class="inline-row"><div><h2>' +
            t.exercises.length +
            ' exercícios</h2>' +
            meta(t.exercises.reduce((n, e) => n + e.sets.length, 0) + ' séries planejadas') +
            '</div></div>' +
            (d ? act('resume', 'Retomar treino · ' + esc(d.name), '', 'primary') : act('start', 'Iniciar treino', '', 'primary')) +
            '</div>' +
            t.exercises
              .map((e) => {
                const resolved = resolveGifExercise(e.catalogId || e.id);
                const thumb = e.gif || resolved?.gif;
                return (
                  '<div class="list-row ex-lib-row">' +
                  (thumb
                    ? '<span class="ex-thumb"><img src="' + esc(thumb) + '" alt="" width="64" height="44" loading="lazy" decoding="async"></span>'
                    : '<span class="tile-icon">' + ic('dumbbell') + '</span>') +
                  '<span class="text-group workout-text"><strong>' +
                  esc(e.name) +
                  '</strong>' +
                  meta(e.sets.length + ' série(s)' + (resolved?.group ? ' · ' + resolved.group : '')) +
                  '</span>' +
                  labelBtn('gif', 'Ver', e.id) +
                  '</div>'
                );
              })
              .join('') +
            (own() ? act('edit-training', 'Editar treino') : '') +
            info;
    }
    if (p === 'workout-editor') {
      return (
        back('Treinos') +
        title(editorReturn === 'workout-training' ? 'Editar treino' : 'Novo treino') +
        '<div class="mfp-card fields"><label class="field">Nome do treino<input data-workout-editor="name" value="' +
        esc(editor.name) +
        '"></label>' +
        meta('Dias da semana (opcional)') +
        dayStrip(editor) +
        '<label class="field">Horário (opcional)<input type="time" data-workout-editor="time" value="' +
        esc(editor.time) +
        '"></label></div>' +
        editor.exercises.map((e) => exerciseCard(e, false)).join('') +
        act('catalog', ic('plus') + ' Adicionar exercício') +
        act('save-training', 'Salvar treino', '', 'primary')
      );
    }
    if (p === 'workout') {
      return !d
        ? back('Exercícios') + title('Sessão indisponível')
        : back('Exercícios') +
            title(d.name, '', '<strong class="date-chip" data-workout-clock>' + (elapsed() === null ? '—' : fmt(elapsed())) + '</strong>') +
            '<div data-workout-progress-box>' +
            progress() +
            '</div>' +
            d.exercises.map((e) => exerciseCard(e, true)).join('') +
            act('catalog', ic('plus') + ' Adicionar exercício') +
            '<div class="workout-action-bar">' +
            act('actions', 'Ações', '', 'primary') +
            '</div>' +
            restPopupHtml(d);
    }
    if (p === 'workout-summary') {
      if (!d) return back('Exercícios') + title('Sessão indisponível');
      const st = T.sessionStats(d);
      const src = source();
      return (
        back('Execução') +
        title('Finalizar treino') +
        form(
          'workout-finalize',
          field('Nome da sessão', 'name', 'text', summaryName || d.name) +
            '<div class="workout-stats">' +
            stat('Duração', elapsed() === null ? '—' : fmt(elapsed())) +
            stat('Séries', st.done + '/' + st.total) +
            stat('Volume', format(st.volume) + ' kg') +
            '</div>' +
            (src && T.hasStructureChanges(d, src)
              ? '<label class="workout-switch"><input type="checkbox" name="apply"> Aplicar alterações de estrutura ao treino original</label>'
              : '') +
            meta('A sessão salva permanece independente da rotina.'),
          'Salvar sessão',
        )
      );
    }
    if (p === 'workout-history-list') {
      const sorted = [...S.workouts].sort((a, b) => (b.finishedAt || b.date).localeCompare(a.finishedAt || a.date));
      let month = '';
      return (
        back('Exercícios') +
        title('Histórico') +
        (sorted
          .map((x) => {
            const m = x.date.slice(0, 7);
            const head =
              m !== month
                ? section(new Intl.DateTimeFormat('pt-BR', { month: 'long', year: 'numeric' }).format(new Date(m + '-01T12:00:00')))
                : '';
            month = m;
            return (
              head +
              row(
                'dumbbell',
                x.name,
                x.date.split('-').reverse().join('/') + ' · ' + x.series.length + ' série(s)' + (x.duration != null ? ' · ' + fmt(x.duration) : ''),
                'workout-history',
                x.id,
              )
            );
          })
          .join('') || empty('Nenhuma sessão registrada.'))
      );
    }
    if (p === 'workout-history') {
      const x = current();
      if (!x) return back('Histórico') + title('Sessão indisponível');
      const grouped = new Map();
      for (const s of x.series) {
        const k = s.exerciseId || s.exercise;
        if (!grouped.has(k)) grouped.set(k, []);
        grouped.get(k).push(s);
      }
      return (
        back('Histórico') +
        title(x.name, x.date.split('-').reverse().join('/')) +
        '<div class="mfp-card">' +
        historyStats(x) +
        '</div>' +
        [...grouped.values()]
          .map(
            (list) =>
              '<div class="mfp-card"><h2>' +
              esc(list[0].exercise) +
              '</h2>' +
              list
                .map(
                  (s, i) =>
                    '<p class="meta">Série ' +
                    (i + 1) +
                    ' · ' +
                    esc(s.load !== '' && s.load != null ? s.load + ' kg · ' : '') +
                    esc(s.reps) +
                    ' repetições</p>',
                )
                .join('') +
              '</div>',
          )
          .join('') +
        act('history-edit', 'Editar sessão', '', 'primary') +
        act('history-delete-ask', 'Excluir sessão')
      );
    }
    if (p === 'workout-history-edit') {
      const editData = historyEdit;
      return (
        back('Sessão') +
        title('Editar sessão', editData.name) +
        form(
          'workout-history-save',
          field('Data', 'date', 'date', editData.date) +
            section('Séries registradas', act('history-add', 'Adicionar série', '', 'action-text')) +
            editData.series
              .map(
                (x, i) =>
                  '<div class="recipe-ingredient"><div class="section-head"><strong>Série ' +
                  (i + 1) +
                  '</strong>' +
                  act('history-remove', ic('trash-2'), x.id, 'trash') +
                  '</div>' +
                  field('Exercício realizado', 'exercise-' + x.id, 'text', x.exercise) +
                  '<div class="routine-date-grid"><label class="field">Carga (kg, opcional)<input inputmode="decimal" name="load-' +
                  esc(x.id) +
                  '" value="' +
                  esc(x.load) +
                  '"></label>' +
                  field('Repetições', 'reps-' + x.id, 'number', x.reps) +
                  '</div></div>',
              )
              .join(''),
          'Salvar alterações',
        )
      );
    }
    if (p === 'workout-history-delete') {
      return (
        back('Sessão') +
        title('Excluir sessão', current()?.name || '') +
        '<div class="mfp-card">' +
        meta('As séries desta sessão serão excluídas do histórico.') +
        act('history-delete', 'Excluir', '', 'danger') +
        act('back-history', 'Cancelar') +
        '</div>'
      );
    }
    return null;
  }

  api.detail = (p) => {
    const html = detail(p);
    return html === null ? null : html + modal();
  };
  api.mount = () => {
    const el = root.querySelector('.workout-dialog');
    if (el && !el.open) {
      el.showModal();
      el.addEventListener('cancel', (ev) => {
        ev.preventDefault();
        close();
      });
    }
    if (dialog && (dialog.page !== S.page || S.tab !== 'exercise')) dialog = null;
  };
  api.tick = () => {
    const d = draft();
    if (!d) return;
    if (d.restUntil && d.restUntil <= Date.now()) {
      const cleared = T.clearExpiredRest(d);
      if (cleared) {
        save(cleared);
        root.querySelector('.rest-popup')?.remove();
        chimeRestDone();
        toast('Descanso concluído! Hora da próxima série.');
      }
      return;
    }
    if (S.tab !== 'exercise') return;
    root.querySelectorAll('[data-workout-clock]').forEach((el) => (el.textContent = elapsed() === null ? '—' : fmt(elapsed())));
    const popup = root.querySelector('.rest-popup');
    const c = root.querySelector('[data-workout-rest-clock]');
    const bar = root.querySelector('[data-workout-rest-bar]');
    if (c && d.restUntil) {
      const rem = Math.max(0, Math.ceil((d.restUntil - Date.now()) / 1000));
      const total = Math.max(d.restTotal || rem || 1, rem);
      c.textContent = fmt(rem);
      if (bar) bar.style.width = Math.max(0, Math.min(100, Math.round((rem / total) * 100))) + '%';
      if (popup) popup.hidden = rem <= 0;
    }
  };
  const editSet = (id, fn) => {
    const e = editor.exercises.find((ex) => ex.sets.some((s) => s.id === id));
    if (!e) throw Error('Série indisponível.');
    e.sets = e.sets.map((s) => (s.id === id ? fn(s) : s));
  };
  function updateModel(next) {
    if (live()) {
      if (save(next)) {
        dialog = null;
        refresh();
      }
    } else {
      editor = next;
      dialog = null;
      refresh();
    }
  }
  function start(t, g) {
    if (draft()) {
      open('workout');
      return;
    }
    if (save(T.beginSession(t, g, S.workouts))) open('workout');
  }
  function removeSet(id) {
    if (live()) {
      const r = draft().series.find((s) => s.id === id);
      if (r?.done) {
        sheet('remove-set-confirm', id);
        return;
      }
      updateModel(T.removeSessionSet(draft(), id));
    } else {
      const e = editor.exercises.find((ex) => ex.sets.some((s) => s.id === id));
      if (e.sets.length <= 1) throw Error('Mantenha pelo menos uma série.');
      e.sets = e.sets.filter((s) => s.id !== id);
      close();
    }
  }
  function removeEx(id) {
    if (live()) {
      if (T.rowsFor(draft(), id).some((s) => s.done)) {
        sheet('remove-ex-confirm', id);
        return;
      }
      updateModel(T.removeSessionExercise(draft(), id));
    } else updateModel({ ...editor, exercises: editor.exercises.filter((ex) => ex.id !== id) });
  }
  function pick(cid, replaceId) {
    if (live()) {
      if (replaceId && T.rowsFor(draft(), replaceId).some((s) => s.done)) {
        sheet('replace-confirm', replaceId, cid);
        return;
      }
      updateModel(replaceId ? T.replaceExercise(draft(), replaceId, cid) : T.addSessionExercise(draft(), cid));
    } else {
      if (!replaceId && editor.exercises.length >= 40) throw Error('Limite de 40 exercícios.');
      const e = T.newExercise(cid);
      updateModel({ ...editor, exercises: replaceId ? editor.exercises.map((x) => (x.id === replaceId ? e : x)) : [...editor.exercises, e] });
    }
  }

  api.action = (a, v) => {
    if (a === 'nav' && S.page === 'workout-editor') {
      if (!confirm('Sair sem salvar as alterações?')) return true;
      editor = null;
      dialog = null;
      return false;
    }
    if (!a.startsWith('workout-')) return false;
    const k = a.slice(8);
    try {
      switch (k) {
        case 'tab':
          tab = v;
          home();
          break;
        case 'lib-group':
          libGroup = v;
          refresh();
          break;
        case 'lib-env':
          libEnv = v;
          refresh();
          break;
        case 'lib-preview':
          sheet('gif', v);
          break;
        case 'picker-env': {
          pickerEnv = v;
          const wrap = root.querySelector('#mfp-picker-rows');
          if (wrap) {
            wrap.innerHTML = renderLibraryRows(filterExercises(pickerGroup, pickerEnv, pickerQuery), 'pick');
            root.querySelectorAll('.workout-dialog .ex-env-tab').forEach((c) => {
              c.setAttribute('aria-pressed', String(c.dataset.value === pickerEnv));
            });
          } else refresh();
          break;
        }
        case 'picker-group': {
          pickerGroup = v;
          const wrap = root.querySelector('#mfp-picker-rows');
          if (wrap) {
            wrap.innerHTML = renderLibraryRows(filterExercises(pickerGroup, pickerEnv, pickerQuery), 'pick');
            root.querySelectorAll('.workout-dialog .ex-chip').forEach((c) => {
              c.setAttribute('aria-pressed', String(c.dataset.value === pickerGroup));
            });
          } else refresh();
          break;
        }
        case 'group':
          gid = v;
          tid = null;
          open('workout-group');
          break;
        case 'training':
          tid = v;
          open('workout-training');
          break;
        case 'new-group':
          sheet('name-group');
          break;
        case 'rename-group':
          sheet('name-group', gid);
          break;
        case 'group-menu':
        case 'training-menu':
        case 'gif':
        case 'exercise-menu':
        case 'rest':
          sheet(k, v);
          break;
        case 'copy-group': {
          const g = T.copyRoutine(grp());
          if (commitPatch({ trainingRoutines: [...personal(), g] })) {
            gid = g.id;
            tab = 'own';
            open('workout-group');
          }
          break;
        }
        case 'delete-group-ask':
          sheet('delete-group');
          break;
        case 'delete-group':
          if (commitPatch({ trainingRoutines: personal().filter((g) => g.id !== gid) })) home();
          break;
        case 'delete-training-ask':
          sheet('delete-training');
          break;
        case 'delete-training':
          if (commitPatch({ trainingRoutines: personal().map((g) => (g.id === gid ? { ...g, trainings: g.trainings.filter((t) => t.id !== tid) } : g)) }))
            open('workout-group');
          break;
        case 'new-training':
          editor = T.newTraining();
          editorReturn = 'workout-group';
          open('workout-editor');
          break;
        case 'edit-training':
          editor = structuredClone(training());
          editorReturn = 'workout-training';
          open('workout-editor');
          break;
        case 'save-training':
          if (commitPatch({ trainingRoutines: T.saveTraining(personal(), gid, editor) })) {
            tid = editor.id;
            editor = null;
            open('workout-training');
            toast('Treino salvo.');
          }
          break;
        case 'day': {
          const n = +v;
          editor.days = editor.days.includes(n) ? editor.days.filter((d) => d !== n) : [...editor.days, n];
          refresh();
          break;
        }
        case 'start':
          start(training(), gid);
          break;
        case 'free':
          start({ ...T.newTraining(), name: 'Treino livre' }, null);
          break;
        case 'resume':
          if (draft()) open('workout');
          else home();
          break;
        case 'minimize':
          home();
          break;
        case 'catalog':
          pickerGroup = 'Todos';
          pickerEnv = 'todos';
          pickerQuery = '';
          sheet('catalog');
          break;
        case 'close':
          close();
          break;
        case 'rename-ex':
          sheet('rename-ex', v);
          break;
        case 'replace-ex':
          pickerGroup = 'Todos';
          pickerEnv = 'todos';
          pickerQuery = '';
          sheet('replace-ex', v);
          break;
        case 'pick':
          pick(v, dialog?.kind === 'replace-ex' ? dialog.id : null);
          break;
        case 'move-ex': {
          const [id, delta] = v.split('|');
          updateModel(T.moveExercise(model(), id, +delta));
          break;
        }
        case 'remove-ex-ask':
          removeEx(v);
          break;
        case 'remove-set-list':
          sheet('remove-set-list', v);
          break;
        case 'remove-set':
          removeSet(v);
          break;
        case 'confirm-removal': {
          const { kind, id, extra } = dialog;
          updateModel(
            kind === 'remove-set-confirm'
              ? T.removeSessionSet(draft(), id)
              : kind === 'replace-confirm'
                ? T.replaceExercise(draft(), id, extra)
                : T.removeSessionExercise(draft(), id),
          );
          break;
        }
        case 'add-set':
          if (live()) updateModel(T.addSessionSet(draft(), v));
          else {
            const e = editor.exercises.find((x) => x.id === v);
            if (e.sets.length >= 40) throw Error('Limite de 40 séries.');
            const prior = e.sets.at(-1);
            e.sets.push({ ...prior, id: crypto.randomUUID() });
            refresh();
          }
          break;
        case 'check':
          updateModel(T.confirmSessionSet(draft(), v));
          break;
        case 'skip-rest':
          updateModel(T.skipRest(draft()));
          break;
        case 'rest-adjust':
          updateModel(T.adjustRest(draft(), Number(v)));
          break;
        case 'actions':
          sheet('actions');
          break;
        case 'finish':
          if (!T.sessionStats(draft()).done) throw Error('Conclua pelo menos uma série realizada antes de finalizar.');
          summaryName = draft().name;
          open('workout-summary');
          break;
        case 'discard-ask':
          sheet('discard');
          break;
        case 'discard':
          if (save(null)) {
            home();
            toast('Sessão descartada.');
          }
          break;
        case 'history-list':
          open('workout-history-list');
          break;
        case 'history':
          historyId = v;
          open('workout-history');
          break;
        case 'back-history':
          open('workout-history');
          break;
        case 'history-edit':
          historyEdit = structuredClone(current());
          historyEdit.series = historyEdit.series.map((x) => ({
            ...x,
            id: x.id || crypto.randomUUID(),
            load: String(x.load ?? ''),
            reps: String(x.reps ?? ''),
          }));
          open('workout-history-edit');
          break;
        case 'history-add':
          historyEdit.series.push({ id: crypto.randomUUID(), exercise: '', load: '', reps: '' });
          refresh();
          break;
        case 'history-remove':
          historyEdit.series = historyEdit.series.filter((x) => x.id !== v);
          refresh();
          break;
        case 'history-delete-ask':
          open('workout-history-delete');
          break;
        case 'history-delete':
          if (commitPatch({ workouts: removeById(S.workouts, historyId) })) {
            open('workout-history-list');
            toast('Sessão excluída.');
          }
          break;
      }
    } catch (e) {
      error(e.message);
    }
    return true;
  };

  api.input = (el) => {
    if (el.dataset.workoutLibSearch) {
      libQuery = el.value;
      const list = root.querySelector('#mfp-ex-lib-rows');
      if (list) list.innerHTML = renderLibraryRows(filterExercises(libGroup, libEnv, libQuery), 'lib-preview');
      return true;
    }
    if (el.dataset.workoutPickerSearch) {
      pickerQuery = el.value;
      const list = root.querySelector('#mfp-picker-rows');
      if (list) list.innerHTML = renderLibraryRows(filterExercises(pickerGroup, pickerEnv, pickerQuery), 'pick');
      return true;
    }
    const key = el.dataset.workoutEditor;
    if (key && editor) {
      editor[key] = el.value;
      return true;
    }
    const id = el.dataset.workoutSet;
    const k = el.dataset.workoutField;
    if (id) {
      try {
        if (live()) {
          const prev = draft().series.find((s) => s.id === id);
          const next = T.updateSessionSet(draft(), id, k, el.value);
          if (save(next)) {
            const r = next.series.find((s) => s.id === id);
            const line = el.closest('.series-row');
            line.classList.toggle('confirmed', r.done);
            line.querySelector('[aria-pressed]').setAttribute('aria-pressed', String(r.done));
            const p = root.querySelector('[data-workout-progress-box]');
            if (p) p.innerHTML = progress();
            api.tick();
          } else el.value = prev[k];
        } else editSet(id, (s) => ({ ...s, [k]: el.value.slice(0, 20) }));
      } catch (e) {
        error(e.message);
      }
      return true;
    }
    if (el.form?.dataset.form === 'workout-finalize') {
      if (el.name === 'name') summaryName = el.value;
      return true;
    }
    if (el.form?.dataset.form !== 'workout-history-save') return false;
    if (el.name === 'date') historyEdit.date = el.value;
    else {
      const [keyName, ...parts] = el.name.split('-');
      const x = historyEdit.series.find((s) => s.id === parts.join('-'));
      if (x && ['exercise', 'load', 'reps'].includes(keyName)) x[keyName] = el.value;
    }
    return true;
  };

  api.submit = (kind, F) => {
    if (!kind.startsWith('workout-')) return false;
    try {
      if (kind === 'workout-group-name') {
        const name = String(F.name || '').trim().slice(0, 160);
        if (!name) throw Error('Informe um nome.');
        const g = dialog.id ? { ...grp(), name } : T.newRoutine(name);
        const list = dialog.id ? personal().map((x) => (x.id === g.id ? g : x)) : [...personal(), g];
        if (commitPatch({ trainingRoutines: list })) {
          gid = g.id;
          tab = 'own';
          open('workout-group');
        }
      } else if (kind === 'workout-rest-save') {
        const id = dialog.id;
        const n = Number(F.seconds);
        if (!String(F.seconds).trim() || !Number.isInteger(n) || n < 0 || n > 3600) throw Error('Informe de 0 a 3600 segundos.');
        if (live()) updateModel(T.setRest(draft(), id, n));
        else {
          editSet(id, (s) => ({ ...s, rest: n }));
          close();
        }
      } else if (kind === 'workout-ex-name') {
        const name = String(F.name || '').trim().slice(0, 160);
        if (!name) throw Error('Informe um nome.');
        updateModel({ ...model(), exercises: model().exercises.map((ex) => (ex.id === dialog.id ? { ...ex, name } : ex)) });
      } else if (kind === 'workout-finalize') {
        const d = draft();
        const x = T.sessionRecord(d, F.name, new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10));
        const patch = { workouts: [...S.workouts, x], workoutDraft: null };
        if (d.series.some((s) => !s.done && (s.load || s.reps)) && !confirm('Existem séries preenchidas não confirmadas. Salvar apenas as séries confirmadas?'))
          return true;
        if (F.apply === 'on') patch.trainingRoutines = T.applyStructure(personal(), d);
        if (commitPatch(patch)) {
          historyId = x.id;
          open('workout-history');
          toast('Sessão salva.');
        }
      } else if (kind === 'workout-history-save') {
        const editData = historyEdit;
        const list = editData.series.map((x) => ({
          ...x,
          exercise: F['exercise-' + x.id],
          load: F['load-' + x.id],
          reps: F['reps-' + x.id],
        }));
        if (commitPatch({ workouts: saveWorkoutHistory(S.workouts, editData.id, F, list, today) })) {
          open('workout-history');
          toast('Sessão atualizada.');
        }
      }
    } catch (e) {
      error(e.message);
    }
    return true;
  };

  api.back = (p) => {
    if (p === 'workout-group' || p === 'workout' || p === 'workout-history-list') {
      home();
      return true;
    }
    if (p === 'workout-training') {
      open('workout-group');
      return true;
    }
    if (p === 'workout-editor') {
      if (!confirm('Sair sem salvar as alterações?')) return true;
      editor = null;
      open(editorReturn);
      return true;
    }
    if (p === 'workout-summary') {
      open('workout');
      return true;
    }
    if (p === 'workout-history') {
      open('workout-history-list');
      return true;
    }
    if (p === 'workout-history-edit' || p === 'workout-history-delete') {
      open('workout-history');
      return true;
    }
    return false;
  };

  return api;
}
