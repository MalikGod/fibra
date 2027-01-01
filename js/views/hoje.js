/* Hoje — painel do dia. Também expõe FP.dia: leituras compartilhadas com a tela Plano. */
(function () {
  'use strict';
  const { h, icon, nf } = FP.ui, D = FP.date;

  /* número com sinal: −0,4 / +0,4 */
  const sg = (n, dec) => { const s = nf(Math.abs(n), dec); return (Number(s.replace(/\./g, '').replace(',', '.')) === 0 ? '' : n < 0 ? '−' : '+') + s; };
  const safe = (fn, fb) => { try { return fn(); } catch (e) { console.warn(e); return fb; } };

  /* id = null → perfil ativo */
  const read = (id, key, fb) => { const v = id ? FP.store.getFor(id, key, fb) : FP.store.get(key, fb); return v == null ? fb : v; };
  const hasFood = (f) => !!f && (f.meals || []).some((m) => (m.items || []).length);

  const dia = (FP.dia = {
    sg, safe, read,
    workoutsOn: (d, id) => read(id, 'workouts', []).filter((w) => w.d === d),
    focus: (day) => (day ? [].concat(day.focus || []).join(' · ') : ''),
    /* o módulo de treino cria o programa no primeiro acesso */
    ensure() { if (!FP.store.get('program', null) && FP.treino && FP.treino.todayDay) safe(() => FP.treino.todayDay(), null); },
    /* dia do programa agendado para a data, ou null */
    planned(d, id) {
      const prog = read(id, 'program', null), sch = read(id, 'schedule', null);
      if (!prog || !sch) return null;
      const dayId = sch[D.wd(d)];
      return (dayId && (prog.days || []).find((x) => x.id === dayId)) || null;
    },
    totals(d, id) {
      const t = { kcal: 0, p: 0, c: 0, f: 0 }, f = read(id, 'food:' + d, null);
      if (f) (f.meals || []).forEach((m) => (m.items || []).forEach((i) => { for (const k in t) t[k] += i[k] || 0; }));
      return t;
    },
    targets(id) {
      if (!id) return FP.me.targets();
      const t = read(id, 'targets', null); if (t && t.custom) return t;
      const p = read(id, 'profile', null), w = read(id, 'weights', []);
      return p && w.length ? FP.calc.targets(p, w[w.length - 1].kg) : t;
    },
    fed: (d, id) => hasFood(read(id, 'food:' + d, null)),
    /* calorias a ±10% da meta */
    dietOk(d) { if (!dia.fed(d)) return false; const t = FP.me.targets(), k = dia.totals(d).kcal; return Math.abs(k - t.kcal) <= t.kcal * 0.1; },
    protOk(d) { return dia.fed(d) && dia.totals(d).p >= FP.me.targets().p * 0.9; },
    /* dias seguidos com algum registro; hoje em branco não quebra a sequência */
    streak() {
      const days = new Set(read(null, 'weights', []).map((w) => w.d).concat(read(null, 'workouts', []).map((w) => w.d)));
      FP.store.keys('food:').forEach((k) => { const f = FP.store.get(k, null); if (f && (hasFood(f) || f.water > 0)) days.add(k.slice(5)); });
      let d = D.today(), n = 0; if (!days.has(d)) d = D.add(d, -1);
      while (days.has(d)) { n++; d = D.add(d, -1); }
      return n;
    },
    /* tendência do peso em uma data (último registro até ela, no máximo 7 dias antes) */
    trendAt(tr, d) { for (let i = tr.length - 1; i >= 0; i--) if (tr[i].d <= d) return D.diff(d, tr[i].d) <= 7 ? tr[i] : null; return null; },
  });

  const go = (name) => () => FP.app.go(name);
  const addFood = () => (FP.dieta && FP.dieta.openAdd ? FP.dieta.openAdd() : FP.app.go('dieta'));
  const openWeight = () => (FP.progresso && FP.progresso.openWeight ? FP.progresso.openWeight() : FP.app.go('progresso'));
  const startWorkout = (id) => (FP.treino && FP.treino.start ? FP.treino.start(id) : FP.app.go('treino'));
  function addWater(ml) {
    const d = D.today(), now = FP.me.food(d).water || 0; if (now + ml < 0) ml = -now; if (!ml) return;
    if (FP.dieta && FP.dieta.addWater) FP.dieta.addWater(ml, d);
    else { const f = FP.me.food(d); f.water = now + ml; FP.store.set('food:' + d, f); }
    FP.app.refresh();
  }
  /* cartão inteiro clicável sem perder teclado nem engolir botões internos */
  const tap = (fn, label) => ({ onclick: fn, role: 'link', tabindex: '0', 'aria-label': label, onkeydown: (e) => { if (e.key === 'Enter' && e.target === e.currentTarget) fn(); } });
  const stop = (fn) => (e) => { e.stopPropagation(); fn(); };

  function week() {
    const today = D.today(), s0 = D.weekStart(today), n = dia.streak();
    return h('section.card.hj-week', { 'aria-label': 'Semana' },
      h('div.row.between', h('span.label', 'Semana'), h('div.hj-legend', h('span', h('i.w'), 'Treino'), h('span', h('i.d'), 'Dieta'), n > 0 && h('span.chip.on', { title: 'Dias seguidos', 'aria-label': n + ' dias seguidos' }, icon('flame', 15), h('b.num', n)))),
      h('div.hj-days', D.WD.map((w, i) => {
        const d = D.add(s0, i), done = dia.workoutsOn(d).length > 0, plan = dia.planned(d), ok = dia.dietOk(d);
        const st = done ? 'done' : plan ? (d < today ? 'miss' : 'plan') : 'rest';
        const txt = { done: 'treino feito', miss: 'treino não feito', plan: 'treino planejado', rest: 'descanso' }[st];
        return h('button.hj-day.' + st + (d === today ? '.now' : ''), { onclick: go('plano'), 'aria-label': D.WDL[i] + ': ' + txt + (ok ? ', dieta na meta' : '') }, h('span', w), h('b', done ? icon('check', 17) : plan ? icon('dumbbell', 15) : null), h('i' + (ok ? '.ok' : '')));
      })));
  }

  function calories() {
    const t = FP.me.targets(), e = FP.me.foodTotals(), left = Math.round(t.kcal - e.kcal), over = left < 0;
    const mac = (k, name) => h('div.hj-mac.' + k, h('div.row.between', h('span', name), h('span.num', h('b', nf(e[k])), h('small', ' / ' + nf(t[k]) + ' g'))), FP.ui.bar(t[k] ? (e[k] / t[k]) * 100 : 0, 'var(--' + k + ')'));
    return h('section.card.tap.hj-kcal', tap(go('dieta'), 'Dieta'),
      h('div.hj-ring', FP.ui.ring({ value: e.kcal, max: t.kcal, size: 158, stroke: 13, color: over ? 'var(--warn)' : 'var(--accent)', center: [h('div.hj-left.num', nf(Math.abs(left))), h('div.small.muted', over ? 'kcal acima' : 'kcal restam')] })),
      h('div.hj-macs', mac('p', 'Proteína'), h('div.hj-cf', mac('c', 'Carbo'), mac('f', 'Gordura'))),
      h('button.btn.hj-add', { onclick: stop(addFood) }, icon('plus'), 'Comida'));
  }

  function workout() {
    const today = D.today(), act = FP.store.get('activeWorkout', null), done = dia.workoutsOn(today), prog = FP.store.get('program', null), day = dia.planned(today);
    const wrap = (ic, title, sub, btn, cls) => h('section.card.hj-wk' + (cls || ''), h('div.row', h('span.hj-ico', icon(ic, 22)), h('div.grow', h('div.mid.ellip', title), sub && h('div.small.muted.ellip', sub)), btn));
    if (act) {
      const sets = [].concat(...(act.items || []).map((i) => i.sets || [])), ok = sets.filter((s) => s.done).length;
      return wrap('timer', act.name || 'Treino', ok + ' de ' + sets.length + ' séries', h('button.btn.hj-inv', { onclick: () => startWorkout(act.dayId) }, icon('play'), 'Continuar'), '.accent');
    }
    if (done.length) {
      const w = done[done.length - 1], sets = [].concat(...(w.items || []).map((i) => i.sets || [])).filter((s) => s.done !== false), min = w.end && w.start ? Math.round((w.end - w.start) / 6e4) : 0;
      return wrap('check', w.name || 'Treino', [min && min + ' min', sets.length + ' séries'].filter(Boolean).join(' · '), h('span.tag.ok', 'Feito'), '.done');
    }
    if (!prog) return wrap('dumbbell', 'Treino', null, h('button.btn.primary', { onclick: go('treino') }, 'Montar'));
    if (!day) return wrap('moon', 'Descanso', 'Recuperar também conta', h('button.btn.sm', { onclick: go('treino') }, 'Treinar'));
    return wrap('dumbbell', day.name, [dia.focus(day), (day.exercises || []).length + ' exercícios'].filter(Boolean).join(' · '), h('button.btn.hj-inv', { onclick: () => startWorkout(day.id) }, icon('play'), 'Iniciar'), '.accent');
  }

  function water() {
    const ml = FP.me.food().water || 0, max = FP.me.targets().water || 2500;
    return h('section.card.hj-mini',
      h('div.row.between', h('span.label', 'Água'), h('button.icon-btn.hj-min', { onclick: () => addWater(-250), disabled: !ml, 'aria-label': 'Tirar 250 ml' }, icon('minus'))),
      h('div.num', h('span.big', nf(ml / 1000, 2)), h('span.unit', '/ ' + nf(max / 1000, 1) + ' L')),
      FP.ui.bar((ml / max) * 100, 'var(--p)'),
      h('div.hj-btns', h('button.btn.sm', { onclick: () => addWater(250), 'aria-label': 'Mais 250 ml' }, '+250'), h('button.btn.sm', { onclick: () => addWater(500), 'aria-label': 'Mais 500 ml' }, '+500')));
  }

  function weight() {
    const ws = FP.me.weights(), last = ws[ws.length - 1], today = D.today(), tr = FP.calc.trend(ws);
    const ref = last && dia.trendAt(tr, D.add(last.d, -7)), dif = ref && tr[tr.length - 1].trend - ref.trend, now = last && last.d === today;
    return h('section.card.hj-mini',
      h('div.row.between', h('span.label', 'Peso'), h('span.hj-when' + (now ? '' : '.due'), last ? (now ? icon('check', 14) : h('i')) : null, last ? (now ? 'Hoje' : D.diff(today, last.d) === 1 ? 'Ontem' : D.fmt(last.d, 'day')) : '')),
      h('div.num', h('span.big', last ? nf(last.kg, 1) : '–'), h('span.unit', 'kg')),
      h('div.small.muted.num', dif != null ? sg(dif, 1) + ' kg em 7 dias' : ' '),
      h('button.btn.sm' + (now ? '' : '.hj-soft'), { onclick: openWeight }, icon(now ? 'edit' : 'scale'), now ? 'Editar' : 'Pesar'));
  }

  function pair() {
    const me = FP.store.activeId(), today = D.today();
    const list = FP.store.profiles().filter((p) => p.id !== me && FP.store.getFor(p.id, 'profile', null)); if (!list.length) return null;
    return h('section.card', h('div.row.between', h('span.label', 'Dupla'), h('span.muted', icon('users', 18))), list.map((p) => {
      const done = dia.workoutsOn(today, p.id).length > 0, plan = dia.planned(today, p.id), t = dia.targets(p.id), pc = t && t.p ? Math.round((dia.totals(today, p.id).p / t.p) * 100) : 0;
      return h('div.row', h('span.avatar', (p.name || '?').slice(0, 1).toUpperCase()),
        h('div.grow.hj-pr', h('div.row.between', h('b.ellip', p.name), h('span.small.num.muted', 'Proteína ' + pc + '%')), FP.ui.bar(pc, 'var(--p)')),
        h('span.tag' + (done ? '.ok' : ''), done ? 'Treinou' : plan ? 'A treinar' : 'Descanso'));
    }));
  }

  FP.views.hoje = {
    title: () => 'Oi, ' + ((FP.store.active() || {}).name || '').trim().split(/\s+/)[0],
    short: 'Hoje', icon: 'home',
    render(root, ctx) {
      dia.ensure();
      const t1 = ctx && ctx.top && ctx.top.querySelector('h1'); if (t1) t1.append(h('span.sub', D.WDL[D.wd(D.today())] + ', ' + D.fmt(D.today(), 'day')));
      const box = (o, make) => { const el = safe(make, null); if (el) el.style.order = o; return el; };
      root.append(h('div.cols.hj-cols',
        h('div.hj-col', box(1, calories), h('div.grid2', { style: 'order:3' }, safe(water), safe(weight))),
        h('div.hj-col', box(2, workout), box(4, week), box(5, pair))));
    },
  };
})();
