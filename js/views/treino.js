/* Fibra — Treino: programa, registro ao vivo, histórico, recordes, editor. */
(function () {
  'use strict';
  const { h, icon, nf, num, toast, sheet, confirm } = FP.ui, S = FP.store, D = FP.date;
  Object.assign(FP.icons, {
    up: '<path d="m5 14.500 7-7 7 7"/>',
    restart: '<path d="M4.500 12a7.500 7.500 0 1 0 2.300-5.400L4.500 9M4.500 4.500V9H9"/>',
  });

  /* ---------- helpers ---------- */
  const exOf = (id) => FP.data.exById[id] || { id, name: 'Exercício', group: '', equip: '', muscle: '', cue: '' };
  const kgf = (n) => Number(n || 0).toLocaleString('pt-BR', { maximumFractionDigits: 2 });
  const rf = (r) => String(r).replace('-', '–');
  const range = (r) => { const a = String(r || '8-12').split('-').map(Number); return [a[0] || 1, a[1] || a[0] || 1]; };
  const unit = (ex) => ex.unit || '';
  const clock = (s) => { s = Math.max(0, Math.round(s)); const hh = Math.floor(s / 3600), m = Math.floor(s / 60) % 60, ss = String(s % 60).padStart(2, '0'); return hh ? hh + ':' + String(m).padStart(2, '0') + ':' + ss : m + ':' + ss; };
  const dur = (ms) => { const m = Math.max(1, Math.round(ms / 6e4)); return m < 60 ? m + ' min' : Math.floor(m / 60) + ' h' + (m % 60 ? ' ' + (m % 60) : ''); };
  const estMin = (day) => Math.round((day.exercises.reduce((t, x) => { const ex = exOf(x.exId); return t + (ex.unit === 'min' ? range(x.reps)[1] * 60 : x.sets * (40 + x.rest)); }, 0) / 60) / 5) * 5;
  const nSets = (w) => w.items.reduce((t, i) => t + i.sets.filter((s) => s.done).length, 0);
  const volume = (w) => w.items.reduce((t, i) => (unit(exOf(i.exId)) ? t : t + i.sets.reduce((a, s) => a + (s.done ? (s.kg || 0) * (s.reps || 0) : 0), 0)), 0);
  const setTxt = (s, ex) => (s.kg ? kgf(s.kg) + ' kg × ' : '') + s.reps + (unit(ex) ? ' ' + unit(ex) : s.kg ? '' : ' reps');
  const norm = (s) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const workouts = () => S.get('workouts', []);
  const focusTxt = (day) => (Array.isArray(day.focus) ? day.focus.join(' · ') : day.focus || '');
  const btnIcon = (name, label, fn, cls) => h('button.icon-btn' + (cls || ''), { type: 'button', onclick: fn, 'aria-label': label, title: label }, icon(name));

  function program() {
    let p = S.get('program', null);
    if (!p || !p.days || !p.days.length) {
      p = FP.data.buildProgram(FP.me.profile());
      S.set('program', p); S.set('schedule', FP.data.defaultSchedule(p));
    } else if (!S.get('schedule', null)) S.set('schedule', FP.data.defaultSchedule(p));
    return p;
  }
  const dayById = (id) => program().days.find((d) => d.id === id) || null;
  const todayDay = (d) => { const p = program(), id = (S.get('schedule', null) || [])[D.wd(d || D.today())]; return p.days.find((x) => x.id === id) || null; };
  const doneOn = (d) => workouts().some((w) => w.d === (d || D.today()));
  const nextDay = () => { for (let i = 1; i <= 7; i++) { const d = D.add(D.today(), i), day = todayDay(d); if (day) return { d, day }; } return null; };

  /* última sessão com o exercício → [{kg,reps}] */
  function lastSets(exId) {
    const ws = workouts();
    for (let i = ws.length - 1; i >= 0; i--) for (const it of ws[i].items) if (it.exId === exId && it.sets.length) return it.sets;
    return null;
  }
  /* recordes por exercício: {exId: {kg, kgReps, rm, reps, d}} */
  function records(list) {
    const r = {};
    list.forEach((w) => w.items.forEach((it) => it.sets.forEach((s) => {
      if (!s.done) return;
      const x = r[it.exId] || (r[it.exId] = { kg: 0, kgReps: 0, rm: 0, reps: 0, d: w.d }), rm = s.kg ? FP.calc.e1rm(s.kg, s.reps) : 0;
      if (s.kg > x.kg || (s.kg === x.kg && s.kg && s.reps > x.kgReps)) { x.kg = s.kg; x.kgReps = s.reps; x.d = w.d; }
      if (rm > x.rm) x.rm = rm;
      if (s.reps > x.reps) { x.reps = s.reps; if (!x.kg) x.d = w.d; }
    })));
    return r;
  }
  /* progressão: todas as séries no topo da faixa → mais carga (ou repetição) */
  function suggest(it) {
    const ex = exOf(it.exId), last = lastSets(it.exId), top = range(it.reps)[1];
    if (!last || ex.unit === 'min' || !last.every((s) => s.reps >= top)) return null;
    if (ex.unit === 's') return { label: '+5 s', reps: 5 };
    if (ex.bw || !last.some((s) => s.kg)) return { label: '+1 rep', reps: 1 };
    return { label: '+2,5 kg', kg: 2.5 };
  }

  /* ---------- tela principal ---------- */
  function hero() {
    const act = S.get('activeWorkout', null), today = D.today(), day = todayDay(), done = workouts().filter((w) => w.d === today).pop();
    if (act) {
      const tot = act.items.reduce((t, i) => t + i.sets.length, 0), n = nSets(act);
      return h('section.card.tr-hero', h('div.label', 'Em andamento'), h('div.tr-hero-name', act.name), FP.ui.bar(tot ? (n / tot) * 100 : 0),
        h('div.row', h('span.muted.grow.num', n + '/' + tot + ' séries'), h('button.btn.primary', { onclick: openLive }, icon('play'), 'Continuar')));
    }
    if (done) {
      return h('section.card.tap.tr-hero', { onclick: () => openWorkout(done.id) }, h('div.row.between', h('div.label', 'Hoje'), h('span.tag.ok', 'Feito')), h('div.tr-hero-name', done.name), stats(done));
    }
    if (day) {
      return h('section.card.tr-hero', h('div.label', 'Hoje'),
        h('button.tr-hero-tap', { onclick: () => openDay(day.id) }, h('div.tr-hero-name', day.name), h('div.muted', focusTxt(day))),
        h('div.row', h('span.muted.grow.num', day.exercises.length + ' exercícios · ' + estMin(day) + ' min')),
        h('button.btn.primary.block', { onclick: () => start(day.id) }, icon('play'), 'Iniciar'));
    }
    const nx = nextDay();
    return h('section.card.tr-hero', h('div.row', h('div.grow', h('div.label', 'Hoje'), h('div.tr-hero-name', 'Descanso')), h('span.tr-moon', icon('moon', 26))),
      nx && h('button.row.tr-next', { onclick: () => openDay(nx.day.id) }, h('span.muted', D.fmt(nx.d, 'rel')), h('b.grow.ellip', nx.day.name), icon('right', 18)));
  }
  const stat = (v, l, u) => h('div.tr-stat', h('div.mid.num', v, u && h('span.unit', u)), h('div.small.muted', l));
  const stats = (w) => h('div.grid3', stat(dur(w.end - w.start), 'duração'), stat(nf(volume(w)), 'volume', 'kg'), stat(nSets(w), 'séries'));

  function render(root) {
    const p = program(), sch = S.get('schedule', []) || [], ws = workouts(), wk = D.weekStart(D.today());
    const doneDays = new Set(ws.filter((w) => w.d >= wk).map((w) => w.dayId));
    const prog = h('section.card', h('div.row.between', h('div.label.ellip', p.name), btnIcon('edit', 'Editar programa', () => openEditor(p.days[0].id), '.tr-tight')),
      h('div.list', p.days.map((d) => {
        const wds = sch.map((id, i) => (id === d.id ? D.WD[i] : null)).filter(Boolean);
        return h('button.item.tap.tr-day', { onclick: () => openDay(d.id) },
          h('span.tr-wd' + (doneDays.has(d.id) ? '.ok' : ''), doneDays.has(d.id) ? icon('check', 18) : wds[0] || '–'),
          h('div.grow', h('div.tr-name.ellip', d.name), h('div.small.muted.ellip', focusTxt(d))), icon('right', 18));
      })));
    const rec = records(ws), top = Object.keys(rec).filter((k) => rec[k].rm).sort((a, b) => (rec[a].d < rec[b].d ? 1 : rec[a].d > rec[b].d ? -1 : rec[b].rm - rec[a].rm)).slice(0, 3);
    const hist = h('section.card', h('div.row.between', h('div.label', 'Histórico'), ws.length > 3 && h('button.btn.ghost.sm.tr-more', { onclick: openHistory }, 'Ver todos')),
      ws.length ? h('div.list', ws.slice(-3).reverse().map((w) => histItem(w))) : h('div.empty', icon('dumbbell'), 'Nenhum treino ainda'));
    const recs = top.length ? h('section.card', h('div.row.between', h('div.label', 'Recordes'), h('button.btn.ghost.sm.tr-more', { onclick: openRecords }, 'Ver todos')),
      h('div.list', top.map((id) => recItem(id, rec[id])))) : null;
    root.append(h('div.cols', h('div.tr-col', hero(), prog), h('div.tr-col', hist, recs)));
  }
  const histItem = (w, after) => h('button.item.tap.tr-day', { onclick: () => openWorkout(w.id, after) }, h('div.grow', h('div.tr-name.ellip', w.name), h('div.small.muted', D.fmt(w.d, 'rel'))), h('div.small.muted.num.tr-right', dur(w.end - w.start), h('br'), nf(volume(w)) + ' kg'));
  const recItem = (id, r) => h('button.item.tap.tr-day', { onclick: () => openExercise(id) }, h('div.grow', h('div.tr-name.ellip', exOf(id).name), h('div.small.muted', D.fmt(r.d, 'day'))),
    h('div.tr-right', r.kg ? [h('b.num', kgf(r.kg) + ' kg'), h('div.small.muted.num', '1RM ' + nf(r.rm))] : h('b.num', r.reps + ' ' + (exOf(id).unit || 'reps'))));

  /* ---------- sheets de consulta ---------- */
  function openDay(id) {
    const day = dayById(id); if (!day) return;
    const s = sheet({ title: day.name, body: [
      h('div.list', day.exercises.map((x) => { const ex = exOf(x.exId); return h('button.item.tap.tr-day', { onclick: () => openExercise(x.exId) }, h('div.grow', h('div.tr-name', ex.name), h('div.small.muted', ex.equip)), h('b.num.tr-right', x.sets + ' × ' + rf(x.reps) + (ex.unit ? ' ' + ex.unit : ''))); })),
      h('div.row.tr-foot', h('button.btn', { onclick: () => { s.close(); openEditor(id); }, 'aria-label': 'Editar' }, icon('edit')), h('button.btn.primary.grow', { onclick: () => { s.close(); start(id); } }, icon('play'), 'Iniciar')),
    ] });
  }
  function openExercise(id) {
    const ex = exOf(id), ws = workouts(), r = records(ws)[id];
    const pts = []; ws.forEach((w) => { const q = records([w])[id]; if (q && q.rm) { const l = pts[pts.length - 1]; if (l && l.x === w.d) l.y = Math.max(l.y, q.rm); else pts.push({ x: w.d, y: q.rm }); } });
    sheet({ title: ex.name, body: [
      h('div.row.wrap.tr-tags', h('span.tag', FP.data.exGroups[ex.group] || ''), h('span.tag', ex.equip)),
      ex.cue && h('div.row.tr-cue', icon('info', 18), h('span.grow', ex.cue)),
      r && h('div.grid3', r.kg ? [stat(kgf(r.kg), 'maior carga', 'kg'), stat(nf(r.rm, 1), '1RM est.', 'kg')] : null, stat(r.reps, ex.unit ? 'recorde' : 'mais reps', ex.unit)),
      pts.length > 1 && FP.ui.lineChart({ height: 170, series: [{ points: pts, dots: true, area: true }] }),
    ] });
  }
  function openWorkout(id, after) {
    const w = workouts().find((x) => x.id === id); if (!w) return;
    const s = sheet({ title: w.name, body: [
      h('div.muted.small', D.fmt(w.d, 'rel')), stats(w),
      h('div.list', w.items.map((it) => { const ex = exOf(it.exId); return h('div.item.tr-top', h('div.grow.tr-name', ex.name), h('div.small.num.muted.tr-right', it.sets.map((x) => h('div', setTxt(x, ex))))); })),
      h('button.btn.ghost.danger', { onclick: async () => { if (await confirm('Apagar treino?', 'Apagar')) { S.set('workouts', workouts().filter((x) => x.id !== id)); s.close(); FP.app.refresh(); if (after) after(); } } }, icon('trash'), 'Apagar'),
    ] });
  }
  function openHistory() {
    const box = h('div.list'), draw = () => { const ws = workouts().slice().reverse(); box.replaceChildren(...(ws.length ? ws.map((w) => histItem(w, draw)) : [h('div.empty', 'Nenhum treino')])); };
    draw(); sheet({ title: 'Histórico', full: true, body: box });
  }
  function openRecords() {
    const r = records(workouts());
    sheet({ title: 'Recordes', full: true, body: h('div.list', Object.keys(r).filter((k) => exOf(k).group !== 'cardio').sort((a, b) => exOf(a).name.localeCompare(exOf(b).name)).map((id) => recItem(id, r[id]))) });
  }

  /* busca de exercício. picker({title, group, exclude, onPick}) */
  function picker(o) {
    let g = o.group || null, q = '', home = (FP.me.profile() || {}).place === 'home';
    const list = h('div.list'), chips = h('div.chips.tr-chips');
    const input = h('input.input', { type: 'search', placeholder: 'Buscar', 'aria-label': 'Buscar exercício', oninput: (e) => { q = norm(e.target.value.trim()); draw(); } });
    const chip = (l, on, fn) => h('button.chip' + (on ? '.on' : ''), { type: 'button', 'aria-pressed': String(on), onclick: fn }, l);
    function drawChips() {
      const x = chips.scrollLeft;
      chips.replaceChildren(chip([icon('home', 15), 'Casa'], home, () => { home = !home; drawChips(); draw(); }), chip('Todos', !g, () => { g = null; drawChips(); draw(); }),
        ...Object.keys(FP.data.exGroups).map((k) => chip(FP.data.exGroups[k], g === k, () => { g = k; drawChips(); draw(); })));
      chips.scrollLeft = x;
    }
    function draw() {
      const words = q.split(/\s+/).filter(Boolean);
      const r = FP.data.exercises.filter((e) => (!g || e.group === g) && (!home || e.home) && !(o.exclude || []).includes(e.id) && words.every((w) => norm(e.name + ' ' + e.muscle + ' ' + e.equip).includes(w)));
      list.replaceChildren(...(r.length ? r.map((e) => h('button.item.tap.tr-day', { type: 'button', onclick: () => { s.close(); o.onPick(e.id); } }, h('div.grow', h('div.tr-name', e.name), h('div.small.muted', e.muscle + ' · ' + e.equip)), icon('plus', 18))) : [h('div.empty', icon('search'), 'Nada encontrado')]));
    }
    drawChips(); draw();
    const s = sheet({ title: o.title || 'Exercícios', full: true, body: [h('div.tr-search', input, chips), list] });
    const on = chips.querySelectorAll('.on'); const last = on[on.length - 1]; if (g && last) chips.scrollLeft = last.offsetLeft - chips.offsetLeft - 60;
  }

  /* ---------- editor do programa ---------- */
  function openEditor(dayId) {
    let p = program(), cur = dayId, open = -1;
    const body = h('div.tr-col');
    const save = () => { const d = day(); d.focus = FP.data.dayFocus(d.exercises); S.set('program', p); };
    const day = () => p.days.find((d) => d.id === cur) || p.days[0];
    const step = (label, val, dec, inc) => h('div.tr-step', h('span.small.muted', label), h('div.row', btnIcon('minus', 'Menos ' + label, dec), h('b.num', val), btnIcon('plus', 'Mais ' + label, inc)));
    function draw() {
      const d = day(), xs = d.exercises, upd = (fn) => () => { fn(); save(); draw(); };
      body.replaceChildren(
        h('div.chips.tr-chips', p.days.map((x) => h('button.chip' + (x === d ? '.on' : ''), { onclick: () => { cur = x.id; open = -1; draw(); } }, x.name))),
        h('input.input', { value: d.name, maxlength: 24, 'aria-label': 'Nome do dia', onchange: (e) => { d.name = e.target.value.trim() || d.name; save(); draw(); } }),
        h('div.list', xs.map((x, i) => {
          const ex = exOf(x.exId), [lo, hi] = range(x.reps), k = ex.unit ? 5 : 1;
          const setR = (a, b) => upd(() => { a = Math.max(1, a); x.reps = a + '-' + Math.max(a, b); });
          return h('div.tr-edit' + (open === i ? '.on' : ''),
            h('div.row', h('button.grow.tr-edit-main', { onclick: () => { open = open === i ? -1 : i; draw(); }, 'aria-expanded': String(open === i) }, h('div.tr-name', ex.name), h('div.small.muted.num', x.sets + ' × ' + rf(x.reps) + (ex.unit ? ' ' + ex.unit : '') + ' · ' + x.rest + ' s')),
              h('button.icon-btn', { disabled: i === 0, 'aria-label': 'Subir', onclick: upd(() => { xs.splice(i - 1, 0, xs.splice(i, 1)[0]); open = -1; }) }, icon('up')),
              h('button.icon-btn', { disabled: i === xs.length - 1, 'aria-label': 'Descer', onclick: upd(() => { xs.splice(i + 1, 0, xs.splice(i, 1)[0]); open = -1; }) }, icon('down'))),
            open === i && h('div.tr-steps',
              step('Séries', x.sets, upd(() => (x.sets = Math.max(1, x.sets - 1))), upd(() => (x.sets = Math.min(10, x.sets + 1)))),
              step('Descanso', x.rest + ' s', upd(() => (x.rest = Math.max(15, x.rest - 15))), upd(() => (x.rest = Math.min(300, x.rest + 15)))),
              step('Mín.', lo, setR(lo - k, hi), setR(lo + k, hi)), step('Máx.', hi, setR(Math.min(lo, hi - k), hi - k), setR(lo, hi + k)),
              h('button.btn.sm', { onclick: () => picker({ title: 'Trocar', group: ex.group, exclude: xs.map((y) => y.exId), onPick: (id) => { x.exId = id; if (exOf(id).unit !== ex.unit) x.reps = defReps(id); save(); draw(); } }) }, icon('swap'), 'Trocar'),
              h('button.btn.sm.danger', { onclick: upd(() => { xs.splice(i, 1); open = -1; }) }, icon('trash'), 'Remover')));
        })),
        h('button.btn.block', { onclick: () => picker({ title: 'Adicionar', exclude: xs.map((y) => y.exId), onPick: (id) => { xs.push({ exId: id, sets: exOf(id).unit === 'min' ? 1 : 3, reps: defReps(id), rest: 60 }); save(); draw(); } }) }, icon('plus'), 'Exercício'),
        h('button.btn.ghost.block', { onclick: async () => { if (await confirm('Gerar programa de novo?', 'Gerar')) { p = regenerate(); cur = p.days[0].id; open = -1; draw(); toast('Programa novo'); } } }, icon('restart'), 'Gerar de novo'));
    }
    draw();
    sheet({ title: 'Programa', full: true, body, onClose: () => FP.app.refresh() });
  }
  const defReps = (id) => ({ s: '30-60', min: '15-20' }[exOf(id).unit] || '8-12');
  /* recria a partir do perfil; mantém os dias da semana escolhidos se a quantidade bater */
  function regenerate() {
    const old = S.get('schedule', null) || [], p = FP.data.buildProgram(FP.me.profile()), on = old.filter(Boolean).length;
    let k = 0; const sch = on === p.days.length ? old.map((x) => (x ? p.days[k++].id : null)) : FP.data.defaultSchedule(p);
    S.set('program', p); S.set('schedule', sch); return p;
  }

  /* ---------- treino ao vivo ---------- */
  let live = null; // {el, body, head…, open}
  let wake = null, audio = null;

  const newSets = (exId, n, reps) => {
    const last = lastSets(exId), ex = exOf(exId);
    return Array.from({ length: n }, (_, i) => { const l = last && (last[i] || last[last.length - 1]); return { kg: l ? l.kg : ex.bw || ex.unit ? 0 : null, reps: l ? l.reps : range(reps)[0], done: false }; });
  };
  const newItem = (x) => ({ exId: x.exId, reps: x.reps, rest: x.rest, sets: newSets(x.exId, x.sets, x.reps) });

  function start(dayId) {
    const act = S.get('activeWorkout', null);
    if (act && (act.dayId === dayId || nSets(act))) { if (act.dayId !== dayId) toast('Conclua o treino em andamento'); return openLive(); }
    const day = dayById(dayId); if (!day) return;
    S.set('activeWorkout', { id: FP.uid(), d: D.today(), dayId, name: day.name, start: Date.now(), items: day.exercises.map(newItem) });
    openLive();
  }

  function openLive() {
    if (live) return;
    const w = S.get('activeWorkout', null); if (!w) return;
    const time = h('div.small.muted.num'), count = h('span'), bar = h('i'), body = h('div.tr-live-body'), rest = h('div.tr-rest', { hidden: true });
    const el = h('div.tr-live', { role: 'dialog', 'aria-label': w.name },
      h('div.tr-live-head', btnIcon('down', 'Minimizar', closeLive), h('div.grow', h('div.tr-live-name.ellip', w.name), h('div.row.tr-sub', time, count)), h('button.btn.primary.sm', { onclick: finish }, 'Concluir')),
      h('div.tr-live-bar', bar), body, rest);
    live = { el, w, time, count, bar, body, rest, open: Math.max(0, w.items.findIndex((i) => i.sets.some((s) => !s.done))), cue: false, profile: S.activeId() };
    document.body.append(el); document.documentElement.classList.add('tr-lock');
    drawLive(); tick(); live.timer = setInterval(tick, 250); lockScreen();
  }
  function closeLive() {
    if (!live) return;
    clearInterval(live.timer); live.el.remove(); live = null; document.documentElement.classList.remove('tr-lock');
    if (wake) { wake.release().catch(() => {}); wake = null; }
    FP.app.refresh();
  }
  const saveLive = () => S.set('activeWorkout', live.w);
  async function lockScreen() { try { if (navigator.wakeLock && live && document.visibilityState === 'visible') wake = await navigator.wakeLock.request('screen'); } catch (e) { /* sem suporte */ } }
  document.addEventListener('visibilitychange', () => { if (live) { lockScreen(); tick(); } });
  window.addEventListener('hashchange', () => closeLive());
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && live && !document.querySelector('.scrim')) closeLive(); });

  function tick() {
    if (!live) return;
    const w = live.w, now = Date.now();
    live.time.textContent = clock((now - w.start) / 1000);
    if (!w.rest) { live.rest.hidden = true; return; }
    const left = (w.rest.until - now) / 1000;
    if (left <= 0) {
      const fresh = left > -3; delete w.rest; saveLive(); live.rest.hidden = true; live.el.classList.remove('resting');
      if (fresh) { if (navigator.vibrate && (!navigator.userActivation || navigator.userActivation.hasBeenActive)) navigator.vibrate([200, 100, 200]); beep(); toast('Próxima série'); }
      return;
    }
    if (live.rest.hidden || !live.restT) drawRest();
    live.restT.textContent = clock(Math.ceil(left)); live.restB.style.width = Math.min(100, (left / w.rest.total) * 100) + '%';
  }
  function drawRest() {
    live.restT = h('b.num'); live.restB = h('i');
    live.rest.replaceChildren(h('div.tr-rest-bar', live.restB), h('div.row', icon('timer'), live.restT, h('span.grow'),
      h('button.btn.sm', { onclick: () => { const r = live.w.rest; if (r) { r.until += 15e3; r.total += 15; saveLive(); tick(); } } }, '+15 s'),
      h('button.btn.sm', { onclick: () => { delete live.w.rest; saveLive(); live.rest.hidden = true; live.el.classList.remove('resting'); } }, 'Pular')));
    live.rest.hidden = false; live.el.classList.add('resting');
  }
  function beep() {
    try {
      if (!audio) return; const t = audio.currentTime;
      [0, 0.18].forEach((dt) => { const o = audio.createOscillator(), g = audio.createGain(); o.frequency.value = 880; g.gain.setValueAtTime(0.12, t + dt); g.gain.exponentialRampToValueAtTime(0.001, t + dt + 0.14); o.connect(g).connect(audio.destination); o.start(t + dt); o.stop(t + dt + 0.15); });
    } catch (e) { /* sem áudio */ }
  }
  const armAudio = () => { try { const A = window.AudioContext || window.webkitAudioContext; if (A && !audio) audio = new A(); if (audio && audio.state === 'suspended') audio.resume(); } catch (e) { /* sem áudio */ } };

  function drawLive(scrollTo) {
    const w = live.w, y = live.body.scrollTop, tot = w.items.reduce((t, i) => t + i.sets.length, 0), n = nSets(w);
    live.count.textContent = n + '/' + tot + ' séries'; live.count.className = 'small muted num'; live.bar.style.width = (tot ? (n / tot) * 100 : 0) + '%';
    const cards = w.items.map((it, i) => (i === live.open ? openCard(it, i) : closedCard(it, i)));
    live.body.replaceChildren(h('div.tr-live-in', cards,
      h('button.btn.block', { onclick: () => picker({ title: 'Adicionar', exclude: w.items.map((x) => x.exId), onPick: (id) => { w.items.push(newItem({ exId: id, sets: exOf(id).unit === 'min' ? 1 : 3, reps: defReps(id), rest: 60 })); live.open = w.items.length - 1; saveLive(); drawLive(true); } }) }, icon('plus'), 'Exercício'),
      h('button.btn.ghost.danger.block', { onclick: discard }, 'Descartar treino')));
    live.body.scrollTop = y;
    if (scrollTo && cards[live.open]) cards[live.open].scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }
  function closedCard(it, i) {
    const done = it.sets.filter((s) => s.done).length, all = it.sets.length && done === it.sets.length;
    return h('button.card.tr-closed' + (all ? '.ok' : ''), { onclick: () => { live.open = i; live.cue = false; drawLive(true); } }, h('div.row', h('span.tr-mark', all ? icon('check', 16) : i + 1), h('span.grow.tr-name.ellip', exOf(it.exId).name), h('span.small.muted.num', done + '/' + it.sets.length)));
  }
  function openCard(it, i) {
    const w = live.w, ex = exOf(it.exId), last = lastSets(it.exId), sug = suggest(it), u = ex.unit;
    const touched = it.sets.some((s) => s.done), rows = [];
    const inp = (k, s, j, label) => h('input.input.sm.num', {
      type: 'text', inputmode: k === 'kg' ? 'decimal' : 'numeric', autocomplete: 'off', value: s[k] == null || (k === 'kg' && !s.kg) ? '' : k === 'kg' ? kgf(s.kg).replace(/\./g, '') : String(s.reps), placeholder: k === 'kg' ? (ex.bw ? '+0' : '–') : '–', 'aria-label': label + ' série ' + (j + 1),
      onfocus: (e) => e.target.select(),
      oninput: (e) => {
        const old = s[k]; let v = num(e.target.value); if (v != null) v = Math.max(0, k === 'reps' ? Math.round(v) : v); s[k] = v;
        /* repete a carga nas próximas séries ainda iguais */
        if (k === 'kg') for (let n = j + 1; n < it.sets.length; n++) { const t = it.sets[n]; if (t.done || t.kg !== old) break; t.kg = v; rows[n].kg.value = e.target.value; }
        saveLive();
      },
      onkeydown: (e) => { if (e.key === 'Enter') e.target.blur(); },
    });
    const check = (s, j) => () => {
      if (s.done) { s.done = false; saveLive(); return drawLive(); }
      if (!s.reps) { rows[j].reps.focus(); return toast(u ? 'Informe o tempo' : 'Informe as repetições'); }
      if (s.kg == null && ex.equip !== 'Elástico' && !rows[j].warned) { rows[j].warned = true; rows[j].kg.focus(); return toast('Informe a carga'); }
      if (s.kg == null) s.kg = 0;
      s.done = true; w.lastAt = Date.now(); armAudio(); if (document.activeElement) document.activeElement.blur();
      const full = it.sets.every((x) => x.done), left = w.items.findIndex((x, n) => n > i && x.sets.some((y) => !y.done)), any = w.items.findIndex((x) => x.sets.some((y) => !y.done));
      if (any >= 0) { w.rest = { until: Date.now() + it.rest * 1000, total: it.rest }; live.restT = null; } else delete w.rest;
      if (full && any >= 0) { live.open = left >= 0 ? left : any; live.cue = false; }
      if (navigator.vibrate) navigator.vibrate(15);
      saveLive(); drawLive(full); tick();
    };
    it.sets.forEach((s, j) => {
      const kg = u === 'min' || u === 's' ? null : inp('kg', s, j, 'Carga'), reps = inp('reps', s, j, u ? 'Tempo' : 'Repetições');
      const el = h('div.tr-set' + (s.done ? '.done' : '') + (kg ? '' : '.one'), h('span.tr-n.num', j + 1), kg, reps, h('button.tr-check' + (s.done ? '.on' : ''), { onclick: check(s, j), 'aria-label': 'Série ' + (j + 1) + ' feita', 'aria-pressed': String(!!s.done) }, icon('check')));
      rows.push({ kg, reps, el });
    });
    const sameKg = last && last.every((s) => s.kg === last[0].kg);
    const lastTxt = last && (sameKg ? (last[0].kg ? kgf(last[0].kg) + ' kg × ' : '') + last.map((s) => s.reps).join(', ') + (u ? ' ' + u : '') : last.map((s) => (s.kg ? kgf(s.kg) + '×' : '') + s.reps).join(' · '));
    return h('section.card.tr-open',
      h('div.row.tr-open-head', h('div.grow', h('div.mid', ex.name), h('div.small.muted.num', it.sets.length + ' × ' + rf(it.reps) + (u ? ' ' + u : '') + ' · ' + it.rest + ' s')),
        btnIcon('info', 'Dica', () => { live.cue = !live.cue; drawLive(); }, live.cue ? '.tr-on' : ''), btnIcon('more', 'Opções', () => itemMenu(i))),
      live.cue && h('div.row.tr-cue', icon('info', 18), h('span.grow', ex.cue)),
      (lastTxt || sug) && h('div.row.tr-last', lastTxt && h('span.small.muted.grow.num', 'Última  ' + lastTxt),
        sug && !touched && !it.bumped && h('button.chip.on.tr-sug', { 'aria-label': 'Aplicar ' + sug.label, onclick: () => { it.sets.forEach((s) => { if (sug.kg) { s.kg = (s.kg || 0) + sug.kg; s.reps = range(it.reps)[0]; } else s.reps += sug.reps; }); it.bumped = true; saveLive(); drawLive(); } }, icon('up', 14), sug.label)),
      h('div.tr-set.tr-head' + (u ? '.one' : ''), h('span'), !u && h('span', ex.bw ? '+ kg' : 'kg'), h('span', u === 's' ? 'seg' : u || 'reps'), h('span')),
      rows.map((r) => r.el),
      h('div.row.tr-setbtns', h('button.btn.sm.grow', { disabled: it.sets.length < 2 || it.sets[it.sets.length - 1].done, onclick: () => { it.sets.pop(); const d = it.sets.every((s) => s.done); saveLive(); if (d) { const n = w.items.findIndex((x) => x.sets.some((y) => !y.done)); if (n >= 0) live.open = n; } drawLive(); } }, icon('minus'), 'Série'),
        h('button.btn.sm.grow', { onclick: () => { const l = it.sets[it.sets.length - 1] || newSets(it.exId, 1, it.reps)[0]; it.sets.push({ kg: l.kg, reps: l.reps, done: false }); saveLive(); drawLive(); } }, icon('plus'), 'Série')));
  }
  function itemMenu(i) {
    const w = live.w, it = w.items[i], done = it.sets.filter((s) => s.done);
    const row = (ic, l, fn, cls) => h('button.item.tap.tr-day' + (cls || ''), { onclick: () => { s.close(); fn(); } }, icon(ic), h('span.grow.tr-name', l));
    const move = (d) => () => { w.items.splice(i + d, 0, w.items.splice(i, 1)[0]); live.open = i + d; saveLive(); drawLive(true); };
    const s = sheet({ title: exOf(it.exId).name, body: h('div.list',
      row('swap', 'Trocar exercício', () => picker({ title: 'Trocar', group: exOf(it.exId).group, exclude: w.items.map((x) => x.exId), onPick: (id) => {
        const reps = exOf(id).unit === exOf(it.exId).unit ? it.reps : defReps(id), left = it.sets.length - done.length;
        const nw = newItem({ exId: id, sets: Math.max(1, left), reps, rest: it.rest });
        if (done.length) { it.sets = done; w.items.splice(i + 1, 0, nw); live.open = i + 1; } else w.items[i] = nw; // séries já feitas ficam no exercício original
        saveLive(); drawLive(true);
      } })),
      row('chart', 'Recordes', () => openExercise(it.exId)),
      i > 0 && row('up', 'Subir', move(-1)), i < w.items.length - 1 && row('down', 'Descer', move(1)),
      w.items.length > 1 && row('trash', 'Remover', async () => { if (done.length && !(await confirm('Remover séries feitas?', 'Remover'))) return; w.items.splice(i, 1); live.open = Math.min(i, w.items.length - 1); saveLive(); drawLive(); }, '.tr-bad')) });
  }

  async function discard() { if (await confirm('Descartar treino?', 'Descartar')) { S.set('activeWorkout', null); closeLive(); } }
  async function finish() {
    const w = live.w, n = nSets(w), tot = w.items.reduce((t, i) => t + i.sets.length, 0);
    if (!n) return discard();
    if (n < tot && !(await confirm((tot - n === 1 ? 'Falta 1 série.' : 'Faltam ' + (tot - n) + ' séries.') + ' Concluir?', 'Concluir'))) return;
    const now = Date.now(), prev = records(workouts());
    /* esquecido aberto: conta até a última série */
    const end = w.lastAt && now - w.lastAt > 30 * 6e4 ? w.lastAt : now;
    const items = []; w.items.forEach((i) => { const sets = i.sets.filter((s) => s.done).map((s) => ({ kg: s.kg || 0, reps: s.reps || 0, done: true })); if (!sets.length) return; const e = items.find((x) => x.exId === i.exId); if (e) e.sets.push(...sets); else items.push({ exId: i.exId, sets }); });
    const out = { id: w.id, d: w.d, dayId: w.dayId, name: w.name, start: w.start, end, items }, cur = records([out]), pr = [];
    Object.keys(cur).forEach((id) => {
      const a = prev[id], b = cur[id], ex = exOf(id); if (!a || ex.unit === 'min') return;
      if (b.kg > a.kg) pr.push([ex.name, kgf(b.kg) + ' kg']); else if (b.rm > a.rm + 0.01) pr.push([ex.name, '1RM ' + nf(b.rm, 1) + ' kg']); else if (!a.kg && !b.kg && b.reps > a.reps) pr.push([ex.name, b.reps + ' ' + (ex.unit || 'reps')]);
    });
    S.set('workouts', workouts().concat(out).sort((a, b) => a.start - b.start)); S.set('activeWorkout', null); closeLive();
    const s = sheet({ title: 'Treino concluído', body: [h('div.tr-done', icon('check', 34)), h('div.mid.tr-center', w.name), stats(out),
      pr.length > 0 && h('div.list', h('div.row.label', icon('trophy', 16), pr.length === 1 ? '1 recorde' : pr.length + ' recordes'), pr.map(([a, b]) => h('div.item', h('span.grow.tr-name', a), h('b.num', b)))),
      h('button.btn.primary.block', { onclick: () => s.close() }, 'Pronto')] });
  }

  FP.views.treino = { title: 'Treino', short: 'Treino', icon: 'dumbbell', render };
  FP.treino = { todayDay, start, doneOn, resume: openLive, openDay, openExercise, regenerate };

  /* recarregou no meio do treino → volta direto ao registro */
  window.addEventListener('load', () => { const a = S.activeId() && FP.me.profile() && S.get('activeWorkout', null); if (a && Date.now() - (a.lastAt || a.start) < 2 * 36e5) openLive(); });
})();
