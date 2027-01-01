/* Plano — semana de treino, meta, check-in semanal, compras e regras. */
(function () {
  'use strice';
  const { h, icon, nf } = FP.ui, D = FP.date, dia = FP.dia, sg = dia.sg;
  Object.assign(FP.icons, {
    steps: '<path d="M8 3.500c2 0 3 2 3 4.500s-.700 4-1 5H6c-.300-1-1.500-2.500-1.500-5S6 3.500 8 3.500zM6.300 16h3.500c0 1.800-.500 3-1.800 3s-1.700-1.200-1.700-3zM16.500 6.500c1.800 0 3 2 3 4.300 0 2-.900 3.200-1.200 4.200h-3.800c-.300-1-1-2.500-1-4.500 0-2.300 1.200-4 3-4zM14.600 18h3.500c0 1.700-.500 2.800-1.800 2.800s-1.700-1.100-1.700-2.800z"/>',
  });

  /* ritmo semanal em % do peso: faixa planejada e limites para ajustar calorias */
  const PACE = {
    cut: { lo: -1, hi: -0.5, aim: -0.7, fast: -1, stall: -0.1 },
    recomp: { lo: -0.5, hi: 0.1, aim: -0.25, fast: -0.75, stall: 0.25 },
    bulk: { lo: 0.15, hi: 0.5, aim: 0.3, fast: 0.05, stall: 0.6 },
  };
  const pace = (p) => PACE[p.goal] || PACE.recomp;

  let weekOff = 0; // 0 = semana atual, −1 = anterior…

  /* ---------- semana de treino ---------- */
  function week() {
    const prog = FP.store.get('program', null), today = D.today(), s0 = D.add(D.weekStart(today), weekOff * 7), past = weekOff < 0;
    const all = FP.store.get('workouts', []), first = all.length ? all.reduce((m, w) => (w.d < m ? w.d : m), today) : today;
    const nav = h('div.pl-nav',
      h('button.icon-btn', { onclick: () => { weekOff--; FP.app.refresh(); }, disabled: D.add(s0, -1) < first, 'aria-label': 'Semana anterior' }, icon('left')),
      h('span', weekOff === 0 ? 'Esta semana' : weekOff === -1 ? 'Semana passada' : D.fmt(s0, 'day') + ' – ' + D.fmt(D.add(s0, 6), 'day')),
      h('button.icon-btn', { onclick: () => { weekOff++; FP.app.refresh(); }, disabled: weekOff >= 0, 'aria-label': 'Próxima semana' }, icon('right')));
    if (!prog) return h('section.card', h('span.label', 'Treinos'), h('div.empty', icon('dumbbell'), h('button.btn.primary', { onclick: () => FP.app.go('treino') }, 'Montar treino')));

    let nDone = 0, nPlan = 0;
    const rows = D.WD.map((w, i) => {
      const d = D.add(s0, i), done = dia.workoutsOn(d), plan = past && d < first ? null : dia.planned(d), is = done.length > 0;
      if (is) nDone++; if (plan) nPlan++;
      const miss = !is && plan && d < today, title = is ? done[done.length - 1].name || 'Treino' : plan ? plan.name : 'Descanso', sub = is ? null : plan && dia.focus(plan);
      return h('button.pl-day' + (d === today ? '.now' : '') + (is ? '' : miss ? '.miss' : plan ? '' : '.rest'), { disabled: past, onclick: () => pick(i), 'aria-label': D.WDL[i] + ': ' + title + (is ? ', feito' : miss ? ', não feito' : '') },
        h('span', w), h('span.grow', h('b.ellip', title), sub && h('small.ellip', sub)),
        is ? h('span.pl-st', icon('check', 15)) : miss ? h('span.pl-st.no', icon('minus', 13)) : past ? null : icon('swap', 17));
    });
    return h('section.card', h('div.row.between', h('span.label', 'Treinos ', h('span.num', { style: 'color:var(--text)' }, nDone + '/' + Math.max(nPlan, nDone))), nav), h('div.pl-week', rows));
  }

  function pick(i) {
    const prog = FP.store.get('program', null), sch = Array.from({ length: 7 }, (_, k) => (FP.store.get('schedule', null) || [])[k] || null);
    const set = (id) => { sch[i] = id; FP.store.set('schedule', sch); s.close(); FP.app.refresh(); };
    const opt = (id, name, sub, ic) => {
      const on = sch[i] === id, at = id ? sch.map((x, k) => (x === id && k !== i ? D.WD[k] : null)).filter(Boolean) : [];
      return h('button.item.pl-opt', { onclick: () => set(id), style: 'text-align:left;width:100%' }, h('span.hj-ico', { style: on ? 'background:var(--accent-soft);color:var(--accent)' : '' }, icon(on ? 'check' : ic, 20)), h('span.grow', h('b.ellip', { style: 'display:block' }, name), sub && h('span.small.muted.ellip', { style: 'display:block' }, sub)), at.length ? h('span.tag', at.join(' · ')) : null);
    };
    const s = FP.ui.sheet({ title: D.WDL[i], body: h('div.list', (prog.days || []).map((x) => opt(x.id, x.name, dia.focus(x), 'dumbbell')), opt(null, 'Descanso', null, 'moon')) });
  }

  /* ---------- meta ---------- */
  function rate() { // ritmo medido nas duas últimas semanas, ou null
    const ws = FP.me.weights(), tr = FP.calc.trend(ws); if (!tr.length) return null;
    const last = tr[tr.length - 1]; if (D.diff(D.today(), last.d) > 7) return null;
    let ref = dia.trendAt(tr, D.add(last.d, -14)); if (!ref && D.diff(last.d, tr[0].d) >= 12 && D.diff(last.d, tr[0].d) <= 14) ref = tr[0];
    if (!ref) return null;
    const mid = dia.trendAt(tr, D.add(last.d, -7)), days = D.diff(last.d, ref.d), kg = ((last.trend - ref.trend) / days) * 7;
    if (ws.filter((w) => w.d >= ref.d).length < 4) return null;
    return { kg, pct: (kg / last.trend) * 100, now: last.trend, w1: mid && mid.d > ref.d ? last.trend - mid.trend : kg, w2: mid && mid.d > ref.d ? mid.trend - ref.trend : kg };
  }

  function editGoal() {
    const p = FP.me.profile(), inp = h('input.input', { type: 'text', inputmode: 'decimal', value: p.goalKg ? nf(p.goalKg, 1) : '', placeholder: 'kg', 'aria-label': 'Peso alvo' });
    const min = Math.ceil(18.5 * Math.pow(p.height / 100, 2));
    const save = () => {
      const v = FP.ui.num(inp.value); if (!v || v > 300) return FP.ui.toast('Informe o peso em kg');
      if (v < min) return FP.ui.toast('Mínimo saudável: ' + min + ' kg');
      FP.store.set('profile', { ...FP.me.profile(), goalKg: v }); s.close(); FP.app.refresh();
    };
    inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') save(); });
    const s = FP.ui.sheet({ title: 'Peso alvo', body: [inp, h('button.btn.primary.block', { onclick: save }, 'Salvar')] });
    inp.focus(); inp.select();
  }

  function goal() {
    const p = FP.me.profile(), ws = FP.me.weights(), tr = FP.calc.trend(ws), pc = pace(p), head = (b) => h('div.row.between', h('span.label', 'Meta'), b);
    if (!ws.length) return h('section.card', head(), h('div.empty', icon('scale'), h('button.btn.primary', { onclick: () => (FP.progresso && FP.progresso.openWeight ? FP.progresso.openWeight() : FP.app.go('progresso')) }, 'Pesar')));
    const now = tr[tr.length - 1].trend, start = ws[0].kg, g = p.goalKg;
    const band = h('div', h('b.num', sg((pc.lo / 100) * now, 1) + ' a ' + sg((pc.hi / 100) * now, 1)), h('span', 'kg/sem ideal'));
    const edit = h('button.icon-btn', { onclick: editGoal, style: 'margin:-8px -10px -8px 0', 'aria-label': 'Editar peso alvo' }, icon('edit'));
    if (!g) return h('section.card', head(), h('div.pl-goal', h('div', h('span.big.num', nf(now, 1)), h('span.unit', 'kg')), h('button.btn.primary', { onclick: editGoal }, icon('target'), 'Definir alvo')), h('div.pl-kv.two', band, h('div', h('b', (FP.calc.GOALS[p.goal] || FP.calc.GOALS.recomp).name), h('span', 'objetivo'))));

    const left = g - now, dir = Math.sign(g - start) || Math.sign(left), done = Math.abs(left) < 0.3 || (dir && Math.sign(left) !== dir);
    /* projeta no ritmo medido quando ele vai na direção do alvo; senão, no ritmo planejado */
    const r = rate(), real = r && Math.sign(r.kg) === Math.sign(left) && Math.abs(r.pct) >= 0.15 && Math.abs(r.pct) <= 1.2;
    let perWeek = real ? r.kg : (pc.aim / 100) * now; if (Math.sign(perWeek) !== Math.sign(left)) perWeek = (Math.sign(left) * 0.3 * now) / 100;
    const weeks = left / perWeek, when = weeks < 156 ? D.add(D.today(), Math.round(weeks * 7)) : null;
    const clash = !done && ((p.goal === 'bulk' && left < 0) || (p.goal === 'cut' && left > 0)); // alvo contrário ao objetivo
    const pct = g === start ? 100 : ((now - start) / (g - start)) * 100, dt = when && D.parse(when);
    return h('section.card', head(edit),
      h('div.pl-goal', h('div', h('div.small.muted', 'Agora'), h('span.big.num', nf(now, 1)), h('span.unit', 'kg')), h('div', h('div.small.muted', 'Alvo'), h('span.big.num', { style: 'color:var(--accent)' }, nf(g, 1)), h('span.unit', 'kg'))),
      FP.ui.bar(done ? 100 : pct), h('div.pl-ends.num', h('span', 'Início ' + nf(start, 1)), h('span', done ? 'Alcançada' : 'Faltam ' + nf(Math.abs(left), 1) + ' kg')),
      h('div.pl-kv.two', band, clash ? h('div', h('b', { style: 'color:var(--warn)' }, 'Rever alvo'), h('span.ellip', { style: 'display:block' }, 'objetivo: ' + FP.calc.GOALS[p.goal].name.toLowerCase())) : h('div', h('b.num', done ? 'Manter' : dt ? dt.getDate() + ' ' + D.MO[dt.getMonth()] + (dt.getFullYear() !== new Date().getFullYear() ? ' ' + dt.getFullYear() : '') : '–'), h('span', done ? 'meta batida' : real ? 'no ritmo atual' : 'no ritmo ideal'))));
  }

  /* ---------- check-in ---------- */
  function suggest() {
    const p = FP.me.profile(), r = rate(), pc = pace(p), t = FP.me.targets(); if (!r) return null;
    const floor = Math.max(p.sex === 'f' ? 1200 : 1500, FP.calc.bmr(p, r.now) * 1.05), today = D.today();
    let delta = 0, why = 'No ritmo', ok = true;
    if (p.goal === 'bulk') {
      if (r.pct > pc.stall) { delta = -100; why = 'Subindo rápido'; } else if (r.pct < pc.fast) { delta = 100; why = 'Peso parado'; }
    } else if (r.pct < pc.fast) { delta = 100; why = 'Caindo rápido'; }
    else if (r.pct > pc.stall) { delta = p.goal === 'cut' && r.pct > 0.1 ? -150 : -100; why = r.pct > 0.1 ? 'Peso subindo' : 'Peso parado'; }
    else if (r.pct > pc.hi) why = 'Um pouco lento';
    if (delta < 0) {
      const logged = Array.from({ length: 14 }, (_, i) => D.add(today, -1 - i)).filter((d) => dia.fed(d)), avg = logged.reduce((s, d) => s + dia.totals(d).kcal, 0) / (logged.length || 1);
      const recent = FP.store.get('checkins', []).some((c) => c.kcalDelta && D.diff(today, c.d) < 14);
      if (recent) { delta = 0; ok = false; why = 'Ajuste recente, aguarde'; }
      else if (logged.length >= 4 && avg > t.kcal * 1.08) { delta = 0; ok = false; why = 'Primeiro, bater a meta'; }
      else if (t.kcal + delta < floor) { delta = -Math.floor(Math.max(0, t.kcal - floor) / 10) * 10; if (delta > -50) { delta = 0; ok = false; why = 'Calorias no mínimo, ande mais'; } }
    }
    return { ...r, delta, why, ok: ok && !delta, pc };
  }

  function apply(s, delta) {
    if (delta) {
      const t = FP.me.targets(), kcal = t.kcal + delta, rest = Math.max(0, kcal - t.p * 4), share = (t.f * 9) / (t.f * 9 + t.c * 4 || 1);
      const f = Math.round(Math.min(Math.max((rest * share) / 9, 0.6 * s.now), rest / 9)), c = Math.max(0, Math.round((rest - f * 9) / 4));
      FP.store.set('targets', { ...t, custom: true, kcal, p: t.p, c, f });
    }
    const d = D.today(); FP.store.set('checkins', FP.store.get('checkins', []).filter((x) => x.d !== d).concat({ d, kg: FP.me.weight(), kcalDelta: delta, note: s.why }));
    FP.ui.toast(delta ? 'Nova meta: ' + nf(FP.me.targets().kcal) + ' kcal' : 'Check-in feito'); FP.app.refresh();
  }

  function checkin() {
    const today = D.today(), days = Array.from({ length: 7 }, (_, i) => D.add(today, -1 - i)), fed = days.filter((d) => dia.fed(d));
    const done = days.filter((d) => dia.workoutsOn(d).length).length, plan = days.filter((d) => dia.planned(d)).length, prot = days.filter(dia.protOk).length, avg = fed.reduce((s, d) => s + dia.totals(d).kcal, 0) / (fed.length || 1);
    const adh = h('div.pl-kv', h('div', h('b.num', done, h('small', '/' + Math.max(plan, done))), h('span', 'treinos')), h('div', h('b.num', prot, h('small', '/7')), h('span', 'proteína')), h('div', h('b.num', fed.length ? nf(avg) : '–'), h('span', 'kcal/dia')));
    const list = FP.store.get('checkins', []), last = list[list.length - 1], wait = last ? 7 - D.diff(today, last.d) : 0;
    const card = (tag, ...kids) => h('section.card', h('div.row.between', h('span.label', 'Check-in'), tag), kids, h('div.small.muted', { style: 'margin-bottom:-6px;font-weight:600' }, 'Últimos 7 dias'), adh);
    const s = suggest();
    const gauge = (x) => {
      const A = -1.5, B = 1, P = (v) => Math.max(1, Math.min(99, ((v - A) / (B - A)) * 100)) + '%', pc = pace(FP.me.profile());
      return [h('div.row.between', h('div', h('span.big.num', sg(x.kg, 2)), h('span.unit', 'kg/sem')), h('div.small.num.muted', { style: 'text-align:right' }, h('div', 'Passada ' + sg(x.w2, 1)), h('div', 'Atual ' + sg(x.w1, 1)))),
        h('div.pl-gauge', { role: 'img', 'aria-label': 'Ritmo ' + sg(x.pct, 1) + '% por semana' }, h('span.band', { style: 'left:' + P(pc.lo) + ';width:calc(' + P(pc.hi) + ' - ' + P(pc.lo) + ')' }), h('span.pin', { style: 'left:' + P(x.pct) }), h('span.z', { style: 'left:' + P((pc.lo + pc.hi) / 2) }, 'ideal'), h('span.z', { style: 'left:' + P(0), hidden: Math.abs((pc.lo + pc.hi) / 2) < 0.35 }, '0'))];
    };
    if (wait > 0) return card(h('span.tag.ok', wait === 1 ? 'Próximo amanhã' : 'Próximo em ' + wait + ' dias'), s && gauge(s), h('div.pl-sug', icon('check'), h('b.grow', last.kcalDelta ? sg(last.kcalDelta) + ' kcal' : 'Meta mantida'), h('span.small.muted.num', nf(FP.me.targets().kcal) + ' kcal/dia')));
    if (!s) return card(h('span.tag', 'Em breve'), h('div.pl-sug', icon('scale'), h('b.grow', 'Pese-se por 2 semanas'), h('span.small.muted.num', Math.min(14, new Set(FP.me.weights().filter((w) => D.diff(today, w.d) < 14).map((w) => w.d)).size) + '/14 dias')));
    const k = FP.me.targets().kcal;
    return card(h('span.tag.warn', 'Pronto'), gauge(s),
      h('div.pl-sug', h('span', { style: 'color:var(--' + (s.ok ? 'ok' : 'warn') + ')' }, icon(s.ok ? 'check' : 'info')), h('b.grow', s.why), h('span.small.num.muted', s.delta ? nf(k) + ' → ' + nf(k + s.delta) : nf(k) + ' kcal')),
      h('div.pl-acts', h('button.btn.primary', { onclick: () => apply(s, s.delta) }, s.delta ? sg(s.delta) + ' kcal' : 'Manter meta'), s.delta ? h('button.btn', { onclick: () => apply(s, 0) }, 'Manter') : null));
  }

  /* ---------- compras ---------- */
  /* junta todo {foodId|name, g} de um objeto de formato livre */
  function collect(x, out, depth) {
    if (!x || typeof x !== 'object' || depth > 8) return;
    if (Array.isArray(x)) return x.forEach((y) => collect(y, out, depth + 1));
    const g = Number(x.g), id = x.foodId || (x.id && FP.data.foodById && FP.data.foodById[x.id] ? x.id : null);
    if (g > 0 && (id || typeof x.name === 'string')) { out.push({ foodId: id, name: x.name, g }); return; }
    Object.keys(x).forEach((k) => collect(x[k], out, depth + 1));
  }
  const keyOf = (i) => i.foodId || 'n:' + String(i.name).trim().toLowerCase();
  /* gramas por semana de uma pessoa: {key: {name, cat, g}} */
  function weekly(pid) {
    const sum = (items, k) => items.reduce((o, i) => {
      const fd = (FP.data.foodById || {})[i.foodId], key = keyOf(i), nm = (fd && fd.name) || i.name; if (!nm) return o;
      (o[key] = o[key] || { name: nm, cat: (fd && fd.cat) || 'Outros', fd, g: 0 }).g += i.g * k; return o;
    }, {});
    const plan = dia.read(pid, 'mealPlan', null);
    if (plan) {
      const items = []; dia.safe(() => collect(plan, items, 0));
      const n = Array.isArray(plan) ? (plan.some((x) => x && x.meals) ? plan.length : 1) : Array.isArray(plan.days) ? plan.days.length : 1;
      if (items.length) return sum(items, 7 / (n || 1));
    }
    const logs = Array.from({ length: 14 }, (_, i) => dia.read(pid, 'food:' + D.add(D.today(), -i), null)).filter(Boolean), items = []; let n = 0;
    logs.forEach((f) => { const a = [].concat(...(f.meals || []).map((m) => m.items || [])).filter((i) => i.g > 0); if (a.length) { n++; items.push(...a); } });
    const all = sum(items, 7 / (n || 1)), top = Object.keys(all).sort((a, b) => all[b].g - all[a].g).slice(0, 20);
    return top.reduce((o, k) => ((o[k] = all[k]), o), {});
  }
  const qty = (x) => {
    /* porções contáveis viram unidades; o resto, peso */
    const po = x.fd && x.fd.portion, m = po && po.g && /^(?:1 )?(unidade|fatia|scoop|pote|lata|garrafa)\b/i.exec(po.name || '');
    if (m && (m[1].toLowerCase() === 'unidade' ? po.g >= 25 : !/^fatia/i.test(m[1]) || /^Pães/.test(x.cat))) { const n = Math.max(1, Math.round(x.g / po.g)), u = m[1].toLowerCase(); return n + ' ' + (u === 'unidade' ? 'un' : u + (n > 1 ? 's' : '')); }
    return x.g >= 950 ? nf(x.g / 1000, 1) + ' kg' : nf(Math.max(10, Math.ceil(x.g / 10) * 10)) + ' g';
  };

  /* setores do mercado: junta as categorias do catálogo em poucos grupos */
  const AISLE = { Carnes: 'Açougue', Peixes: 'Açougue', Frutas: 'Hortifruti', 'Legumes e verduras': 'Hortifruti', 'Tubérculos': 'Hortifruti', 'Ovos e laticínios': 'Ovos e laticínios' };
  const aisle = (c) => AISLE[c] || (c === 'Outros' ? c : 'Mercearia');
  let openList = false;

  function shopping() {
    const me = FP.store.activeId(), others = FP.store.profiles().filter((p) => p.id !== me && FP.store.getFor(p.id, 'profile', null)), wk = D.weekStart(D.today());
    /* compartilhada pelo casal: quem for ao mercado marca; zera a cada semana */
    let st = FP.store.getShared('shopping', null) || {}; if (st.week !== wk) st = { week: wk, both: st.both !== false, done: {} };
    const both = st.both && others.length > 0, save = () => FP.store.setShared('shopping', st), all = weekly(null);
    if (both) others.forEach((p) => { const o = weekly(p.id); for (const k in o) all[k] ? (all[k].g += o[k].g) : (all[k] = o[k]); });
    const keys = Object.keys(all), count = h('span.num', { style: 'color:var(--text)' }), upd = () => (count.textContent = keys.filter((k) => st.done[k]).length + '/' + keys.length); upd();
    const head = h('div.row.between', h('span.label', 'Compras ', keys.length ? count : null), others.length ? h('div.pl-segw', FP.ui.seg([{ v: false, l: 'Eu' }, { v: true, l: 'Casal' }], !!both, (v) => { st.both = v; save(); FP.app.refresh(); })) : null);
    if (!keys.length) return h('section.card', head, h('div.empty', icon('cart'), h('button.btn', { onclick: () => { FP.app.go('dieta'); if (FP.dieta && FP.dieta.openPlan) setTimeout(FP.dieta.openPlan, 80); } }, 'Montar cardápio')));
    const cats = {}; keys.forEach((k) => (cats[aisle(all[k].cat)] = cats[aisle(all[k].cat)] || []).push(k));
    const row = (k) => h('button.pl-buy' + (st.done[k] ? '.on' : ''), { role: 'checkbox', 'aria-checked': String(!!st.done[k]), onclick: (e) => { const b = e.currentTarget; if (st.done[k]) delete st.done[k]; else st.done[k] = true; save(); b.classList.toggle('on', !!st.done[k]); b.setAttribute('aria-checked', String(!!st.done[k])); upd(); } }, h('i', icon('check', 15)), h('span.grow.ellip', all[k].name), h('span.small.muted.num', qty(all[k])));
    const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
    const list = h('div.pl-list' + (keys.length > 9 && !openList ? '.cut' : ''), Object.keys(cats).sort((a, b) => (a === 'Outros') - (b === 'Outros') || a.localeCompare(b, 'pt')).map((c) => h('div.pl-cat', h('div.small', cap(c)), cats[c].sort((a, b) => all[b].g - all[a].g).map(row))));
    return h('section.card', head, list, keys.length > 9 && !openList ? h('button.btn.sm', { onclick: (e) => { openList = true; list.classList.remove('cut'); e.currentTarget.remove(); } }, icon('down'), 'Ver tudo') : null);
  }

  function rules() {
    const t = FP.me.targets(), r = (ic, a, b) => h('div', icon(ic), a, h('span.num', b));
    return h('section.card', h('span.label', 'Regras do jogo'), h('div.pl-rules', r('food', 'Proteína alta', nf(t.p) + ' g'), r('dumbbell', 'Subir a carga', '+1 rep ou kg'), r('moon', 'Dormir bem', '7–9 h'), r('steps', 'Caminhar', '8 mil passos'), r('flame', 'Constância', 'todo dia')));
  }

  FP.views.plano = {
    title: 'Plano', short: 'Plano', icon: 'calendar',
    render(root) {
      dia.ensure();
      const box = (o, fn) => { const el = dia.safe(fn, null); if (el) el.style.order = o; return el; };
      root.append(h('div.cols.pl-cols', h('div.pl-col', box(1, week), box(4, shopping)), h('div.pl-col', box(2, checkin), box(3, goal), box(5, rules))));
    },
  };
  window.addEventListener('hashchange', () => { if (FP.app.route() !== 'plano') weekOff = 0; });
})();
