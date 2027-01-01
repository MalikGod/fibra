/* Fibra — progresso: peso, medidas, força, dieta da semana e casal. */
(function () {
  'use strict';
  const { h, icon, svg, nf, num, toast, sheet } = FP.ui, D = FP.date;
  let tab = 'peso', range = 90;

  const sign = (v, dec) => (Math.abs(v) < 0.5 / Math.pow(10, dec) ? '' : v > 0 ? '+' : '−') + nf(Math.abs(v), dec);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  /* último ponto até a data, sem ser velho demais */
  const refAt = (pts, d, slack) => { const r = pts.filter((p) => p.d <= d).pop(); return r && D.diff(d, r.d) <= slack ? r : null; };
  const change = (pts, days) => { const l = pts[pts.length - 1]; const r = l && refAt(pts, D.add(l.d, -days), days); return r ? { kg: l.trend - r.trend, pct: ((l.trend - r.trend) / r.trend) * 100 } : null; };
  /* kg por semana: regressão linear das últimas 4 semanas */
  function weekRate(ws) {
    if (!ws.length) return null; const end = ws[ws.length - 1].d, w = ws.filter((x) => D.diff(end, x.d) <= 28);
    if (w.length < 3 || D.diff(end, w[0].d) < 7) return null;
    const X = w.map((x) => D.diff(x.d, w[0].d)), mx = X.reduce((a, b) => a + b, 0) / w.length, my = w.reduce((a, b) => a + b.kg, 0) / w.length;
    return (X.reduce((a, x, i) => a + (x - mx) * (w[i].kg - my), 0) / X.reduce((a, x) => a + (x - mx) ** 2, 0)) * 7;
  }
  /* cor da variação segundo o objetivo */
  const tone = (v, goal) => (goal === 'recomp' || Math.abs(v) < 0.05 ? '' : (goal === 'bulk') === v > 0 ? '.pg-good' : '.pg-off');

  /* ---------- gráfico de linha em pixels reais, com leitura ao tocar ----------
     viz({pts:[{d,v,raw?}], goal, dec, unit, height}) — v = linha; raw = pontos discretos */
  function viz(o) {
    const box = h('div.pg-viz', { style: { height: o.height + 'px' } }), tip = h('div.pg-tip'), t = (d) => D.parse(d).getTime();
    const P = o.pts; let W = 0;
    const draw = () => {
      const w = Math.round(box.clientWidth); if (!w || w === W) return; W = w;
      const H = o.height, L = 34, R = 10, T = 10, B = 22, ys = [].concat(...P.map((p) => (p.raw != null ? [p.v, p.raw] : [p.v])), o.goal ? [o.goal] : []);
      let lo = Math.min(...ys), hi = Math.max(...ys); if (hi - lo < 1) { lo -= 0.5; hi += 0.5; }
      const st = [0.5, 1, 2, 5, 10, 20, 50].find((s) => (hi - lo) / s <= 4.2) || 100; lo = Math.floor(lo / st) * st; hi = Math.ceil(hi / st) * st;
      const x0 = t(P[0].d), x1 = Math.max(t(P[P.length - 1].d), x0 + 864e5), X = (d) => L + ((t(d) - x0) / (x1 - x0)) * (w - L - R), Y = (v) => T + (1 - (v - lo) / (hi - lo)) * (H - T - B);
      let s = ''; const txt = (x, y, a, v, c) => '<text x="' + x + '" y="' + y + '" text-anchor="' + a + '"' + (c ? ' class="' + c + '"' : '') + '>' + v + '</text>';
      for (let v = lo; v <= hi + 1e-6; v += st) s += '<line class="gridl" x1="' + L + '" x2="' + (w - R) + '" y1="' + Y(v) + '" y2="' + Y(v) + '"/>' + txt(L - 8, Y(v) + 3.5, 'end', nf(v, st < 1 ? 1 : 0));
      s += txt(L, H - 4, 'start', D.fmt(P[0].d, 'day')); if (P.length > 1) s += txt(w - R, H - 4, 'end', D.fmt(P[P.length - 1].d, 'day'));
      if (D.diff(P[P.length - 1].d, P[0].d) > 10) { const m = D.add(P[0].d, Math.round(D.diff(P[P.length - 1].d, P[0].d) / 2)); s += txt(X(m), H - 4, 'middle', D.fmt(m, 'day')); }
      if (o.goal) s += '<line x1="' + L + '" x2="' + (w - R) + '" y1="' + Y(o.goal) + '" y2="' + Y(o.goal) + '" class="pg-goal"/>' + txt(L + 2, Y(o.goal) - 5, 'start', 'alvo ' + nf(o.goal, o.goal % 1 ? 1 : 0), 'pg-gl');
      P.forEach((p) => { if (p.raw != null) s += '<circle class="pg-raw" cx="' + X(p.d).toFixed(1) + '" cy="' + Y(p.raw).toFixed(1) + '" r="2.5"/>'; });
      s += '<path class="pg-line" d="' + P.map((p, i) => (i ? 'L' : 'M') + X(p.d).toFixed(1) + ' ' + Y(p.v).toFixed(1)).join('') + '"/>';
      const e = P[P.length - 1]; s += '<circle class="pg-end" cx="' + X(e.d) + '" cy="' + Y(e.v) + '" r="4.5"/><g class="pg-cur" visibility="hidden"><line y1="' + T + '" y2="' + (H - B) + '"/><circle r="5"/></g>';
      const g = svg(s, { class: 'chart', width: w, height: H, viewBox: '0 0 ' + w + ' ' + H, role: 'img', 'aria-label': 'De ' + nf(P[0].v, 1) + ' a ' + nf(e.v, 1) + ' ' + o.unit });
      const cur = g.querySelector('.pg-cur'), ln = cur.querySelector('line'), ci = cur.querySelector('circle');
      const move = (ev) => {
        const px = ev.clientX - box.getBoundingClientRect().left; let p = P[0]; P.forEach((q) => { if (Math.abs(X(q.d) - px) < Math.abs(X(p.d) - px)) p = q; });
        const x = X(p.d); ln.setAttribute('x1', x); ln.setAttribute('x2', x); ci.setAttribute('cx', x); ci.setAttribute('cy', Y(p.v)); cur.setAttribute('visibility', 'visible');
        tip.replaceChildren(h('b.num', nf(p.raw != null ? p.raw : p.v, o.dec), ' ' + o.unit), h('span', D.fmt(p.d, 'day') + (p.raw != null ? ' · tend. ' + nf(p.v, o.dec) : '')));
        tip.classList.add('on'); tip.style.left = clamp(x, 64, w - 64) + 'px';
      };
      const out = () => { cur.setAttribute('visibility', 'hidden'); tip.classList.remove('on'); };
      g.addEventListener('pointermove', move); g.addEventListener('pointerdown', move); g.addEventListener('pointerleave', out); g.addEventListener('pointercancel', out);
      box.replaceChildren(g, tip);
    };
    new ResizeObserver(draw).observe(box); requestAnimationFrame(draw); return box;
  }
  const spark = (vals) => {
    const W = 84, H = 30, lo = Math.min(...vals), hi = Math.max(...vals), k = hi - lo || 1, pt = vals.map((v, i) => [3 + (i / (vals.length - 1 || 1)) * (W - 8), hi === lo ? H / 2 : 4 + (1 - (v - lo) / k) * (H - 8)]);
    return svg('<path class="pg-line" d="' + pt.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join('') + '"/><circle class="pg-end" r="3" cx="' + pt[pt.length - 1][0] + '" cy="' + pt[pt.length - 1][1] + '"/>', { class: 'pg-spark', width: W, height: H, viewBox: '0 0 ' + W + ' ' + H, 'aria-hidden': 'true' });
  };
  const columns = (bars, goal, max) => {
    const top = Math.max(goal || 0, max || 0, ...bars.map((b) => b.v), 1) * 1.05;
    return h('div.pg-cols', h('div.pg-plot', goal ? h('i.pg-gline', { style: { bottom: (goal / top) * 100 + '%' } }) : null, bars.map((b) => h('div.pg-col' + (b.cls || ''), { title: b.tip || '' }, b.show === false ? null : h('span.num', b.txt != null ? b.txt : b.v || ''), h('i', { style: { height: (b.v / top) * 100 + '%' } })))), h('div.pg-lbl', bars.map((b) => h('span', b.l))));
  };

  /* ---------- registrar peso ---------- */
  const dateInput = (v) => h('input.input', { type: 'date', max: D.today(), value: v, 'aria-label': 'Data' });
  const validDate = (v) => /^\d{4}-\d{2}-\d{2}$/.test(v) && v <= D.today();
  function openWeight(d0) {
    const d = typeof d0 === 'string' ? d0 : D.today(), ws = FP.me.weights(), ex = ws.find((w) => w.d === d), v = ex ? ex.kg : FP.me.weight();
    const inp = h('input.pf-bignum', { inputmode: 'decimal', autocomplete: 'off', 'aria-label': 'Peso em kg', placeholder: '70,0', value: v ? nf(v, 1).replace('.', '') : '' });
    const date = dateInput(d), err = h('div.pf-err', { role: 'alert' }); inp.addEventListener('input', () => (err.textContent = ''));
    const step = (k) => h('button.btn.pg-step', { type: 'button', 'aria-label': k > 0 ? 'Mais 100 g' : 'Menos 100 g', onclick: () => { inp.value = nf(clamp((num(inp.value) || 70) + k, 30, 300), 1); } }, icon(k > 0 ? 'plus' : 'minus'));
    const s = sheet({ title: 'Peso', body: h('form.col.pg-form', { novalidate: true, onsubmit: (e) => {
      e.preventDefault(); const kg = num(inp.value);
      if (kg == null || kg < 30 || kg > 300) { err.textContent = 'Entre 30 e 300 kg'; return; }
      if (!validDate(date.value)) { err.textContent = 'Confira a data'; return; }
      if (typeof d0 === 'string' && date.value !== d0) FP.store.set('weights', FP.me.weights().filter((w) => w.d !== d0)); // mudou a data de um registro
      FP.me.logWeight(Math.round(kg * 10) / 10, date.value); s.close(); FP.app.refresh(); toast('Peso registrado');
    } }, h('div.row', step(-0.1), h('label.pf-numwrap.grow', inp, h('span', 'kg')), step(0.1)), err, FP.ui.field('Data', date), h('button.btn.primary.block', { type: 'submit' }, 'Salvar')) });
    inp.focus(); inp.select();
  }
  function weightRow(w, prev, redraw) {
    const del = h('button.icon-btn', { 'aria-label': 'Apagar', onclick: () => { FP.store.set('weights', FP.me.weights().filter((x) => x.d !== w.d)); redraw(); undo('weights', w); } }, icon('trash', 18));
    return h('div.item', h('button.grow.pg-rowb', { onclick: () => openWeight(w.d) }, h('span.grow', D.fmt(w.d, 'rel')), prev ? h('span.small.muted.num', sign(w.kg - prev.kg, 1)) : null, h('b.num', nf(w.kg, 1) + ' kg')), del);
  }
  /* aviso com "desfazer" depois de apagar um registro por data */
  function undo(key, rec) {
    toast('Apagado'); const el = document.querySelector('.toast'), id = FP.store.activeId(); if (!el) return;
    el.append(h('button.pg-undo', { onclick: () => { el.remove(); if (FP.store.activeId() !== id) return; FP.store.set(key, FP.store.get(key, []).filter((x) => x.d !== rec.d).concat(rec).sort((a, b) => (a.d < b.d ? -1 : 1))); document.querySelectorAll('.scrim').forEach((s) => s.remove()); FP.app.refresh(); } }, 'Desfazer'));
  }

  /* ---------- PESO ---------- */
  function viewPeso(root) {
    const p = FP.me.profile(), ws = FP.me.weights();
    const side = h('div.pg-c', dietCard(), coupleCard());
    if (!ws.length) { root.append(h('div.cols.pg-g', h('div.card', h('div.empty', icon('scale'), 'Seu primeiro peso começa aqui', h('button.btn.primary', { onclick: () => openWeight() }, 'Registrar'))), side)); return; }
    const tr = FP.calc.trend(ws), last = tr[tr.length - 1];
    const delta = (days) => { const c = change(tr, days); return h('div.pg-delta', h('span.small.muted', days + ' dias'), h('b.num' + (c ? tone(c.kg, p.goal) : ''), c ? sign(c.kg, 1) + ' kg' : '–')); };
    const cut = D.add(D.today(), -range), shown = range ? tr.filter((w) => w.d >= cut) : tr;
    const rangeSeg = FP.ui.seg([{ v: 30, l: '30d' }, { v: 90, l: '90d' }, { v: 0, l: 'Tudo' }], range, (v) => { range = v; FP.app.refresh(); });
    const hero = h('div.card', h('div.row.between', h('div', h('div.pg-hero.num', nf(last.kg, 1), h('span', 'kg')), h('div.small.muted.num', 'Tendência ' + nf(last.trend, 1) + ' · ' + D.fmt(last.d, 'rel'))), h('div.row', delta(7), delta(30))), rangeSeg,
      shown.length > 1 ? viz({ pts: shown.map((w) => ({ d: w.d, v: w.trend, raw: w.kg })), goal: p.goalKg, dec: 1, unit: 'kg', height: 220 }) : h('div.empty', icon('chart'), shown.length ? 'Mais um registro e o gráfico aparece' : 'Nada neste período'),
      shown.length > 1 ? h('div.pg-leg.small.muted', h('span', h('i.l'), 'Tendência'), h('span', h('i.d'), 'Pesagem')) : null);

    /* ritmo e previsão */
    const rate = weekRate(ws), goal = p.goalKg, left = goal ? goal - last.trend : null; let eta = '–', sub = 'Defina um alvo';
    if (goal) {
      sub = 'faltam ' + nf(Math.abs(left), 1) + ' kg'; const start = tr[0].trend, hit = Math.abs(left) < 0.3 || (start - goal) * (last.trend - goal) < 0;
      if (hit) { eta = 'Chegou'; sub = 'alvo ' + nf(goal, 1) + ' kg'; }
      else if (rate != null && left * rate > 0 && Math.abs(rate) >= 0.05) { const days = Math.round((left / rate) * 7); if (days <= 730) { const dt = D.add(D.today(), days), y = dt.slice(0, 4); eta = D.fmt(dt, 'day') + (y !== D.today().slice(0, 4) ? ' ' + y : ''); } else eta = '+2 anos'; }
      else if (rate != null) sub += ' · fora do rumo';
    }
    const pct = rate != null ? (rate / last.trend) * 100 : null, fast = pct != null && pct < -1;
    const pace = h('div.grid2', h('div.card.pg-mini', h('span.label', 'Ritmo'), h('b.mid.num', rate == null ? '–' : sign(rate, 2), rate == null ? null : h('span.unit', 'kg/sem')), fast ? h('span.tag.warn', 'Rápido demais') : h('span.small.muted', rate == null ? '1 semana de registros' : sign(pct, 1) + '% por semana')),
      h('button.card.pg-mini.tap', { onclick: () => { if (!goal) FP.app.go('perfil'); } }, h('span.label', 'Previsão'), h('b.mid', eta), h('span.small.muted', sub)));

    /* registros */
    const log = h('div.card', h('div.row.between', h('span.label', 'Registros'), ws.length > 4 ? h('button.pf-link', { onclick: openLog }, 'Ver todos') : null), h('div.list', ws.slice(-4).reverse().map((w) => weightRow(w, ws[ws.indexOf(w) - 1], FP.app.refresh))));
    side.prepend(pace);
    root.append(h('div.cols.pg-g', h('div.pg-c', hero, log), side));
  }
  function openLog() {
    const box = h('div.list'), draw = () => { const ws = FP.me.weights(); box.replaceChildren(...ws.map((w, i) => weightRow(w, ws[i - 1], () => { draw(); FP.app.refresh(); })).reverse()); };
    draw(); const s = sheet({ title: 'Registros', body: box, full: true });
    box.addEventListener('click', (e) => { if (e.target.closest('.pg-rowb')) s.close(); });
  }

  /* ---------- dieta 7 dias ---------- */
  function dietCard() {
    const today = D.today(), have = new Set(FP.store.keys('food:').map((k) => k.slice(5))), t = FP.me.targets();
    const days = [6, 5, 4, 3, 2, 1, 0].map((n) => { const d = D.add(today, -n), x = have.has(d) ? FP.me.foodTotals(d) : null; return { d, x: x && x.kcal > 0 ? x : null }; });
    const on = days.filter((y) => y.x); if (!on.length) return h('div.card', h('span.label', 'Dieta · 7 dias'), h('div.row.between', h('span.muted', 'Nada registrado'), h('button.btn.sm', { onclick: () => FP.app.go('dieta') }, 'Registrar')));
    const full = on.filter((y) => y.d !== today), use = full.length ? full : on, avg = (k) => use.reduce((a, y) => a + y.x[k], 0) / use.length; // hoje ainda está incompleto
    const ok = (x) => Math.abs(x.kcal - t.kcal) <= t.kcal * 0.1, hits = use.filter((y) => ok(y.x)).length;
    const m = (l, v, g, u, col) => h('div.pg-avg', h('div.row.between', h('span.small.muted', l), h('span.small.muted.num', h('b', nf(v)), ' / ' + nf(g) + ' ' + u)), FP.ui.bar(g ? (v / g) * 100 : 0, col));
    return h('div.card', h('div.row.between', h('span.label', 'Dieta · 7 dias'), h('span.tag' + (hits >= use.length * 0.6 ? '.ok' : ''), hits + '/' + use.length + ' na meta')),
      columns(days.map((y) => ({ v: y.x ? y.x.kcal : 0, show: false, l: D.WD[D.wd(y.d)].slice(0, 3), cls: y.x ? (ok(y.x) ? '.on' : '.mid') : '', tip: D.fmt(y.d, 'day') + (y.x ? ': ' + nf(y.x.kcal) + ' kcal' : ': sem registro') })), t.kcal),
      m('Calorias', avg('kcal'), t.kcal, 'kcal'), m('Proteína', avg('p'), t.p, 'g', 'var(--p)'));
  }

  /* ---------- casal ---------- */
  function coupleCard() {
    const ps = FP.store.profiles().filter((x) => FP.store.getFor(x.id, 'profile', null)); if (ps.length < 2) return null; const mon = D.weekStart(D.today());
    return h('div.card', h('div.row.between', h('span.label', 'Casal'), h('span.small.muted', 'peso em 30 dias · treinos na semana')), ps.map((x) => {
      const pr = FP.store.getFor(x.id, 'profile', {}), c = change(FP.calc.trend(FP.store.getFor(x.id, 'weights', [])), 30), n = new Set(FP.store.getFor(x.id, 'workouts', []).filter((w) => w.d >= mon).map((w) => w.d)).size;
      return h('div.row', h('span.avatar', x.name.slice(0, 1).toUpperCase()), h('b.grow.ellip', x.name), h('b.num' + (c ? tone(c.kg, pr.goal) : '.muted'), c ? sign(c.pct, 1) + '%' : '–'), h('span.pg-wk', { title: 'Treinos na semana' }, icon('dumbbell', 16), h('b.num', n + '/' + (pr.days || '–'))));
    }));
  }

  /* ---------- MEDIDAS ---------- */
  const MS = [['waist', 'Cintura'], ['hip', 'Quadril'], ['chest', 'Peito'], ['arm', 'Braço'], ['thigh', 'Coxa'], ['neck', 'Pescoço']];
  const measures = () => FP.store.get('measures', []);
  const bfOf = (p, m) => FP.calc.navyBf(p, m) || m.bf || null;
  const kgAt = (d) => { const w = FP.me.weights(), b = w.filter((x) => x.d <= d).pop() || w[0]; return b ? b.kg : null; };
  function openMeasures(d0) {
    const p = FP.me.profile(), edit = typeof d0 === 'string', list = measures(), cur = edit ? list.find((m) => m.d === d0) || {} : {}, prev = list[list.length - 1] || {};
    const F = {}, date = dateInput(edit ? d0 : D.today()), live = h('div.pg-live'), err = h('div.pf-err', { role: 'alert' }), need = p.sex === 'f' ? ['waist', 'hip', 'neck'] : ['waist', 'neck'];
    const read = () => { const o = {}; MS.forEach(([k]) => { const v = num(F[k].value); if (v != null) o[k] = Math.round(v * 10) / 10; }); return o; };
    const calc = () => { err.textContent = ''; const bf = FP.calc.navyBf(p, read()); live.replaceChildren(h('span.muted', 'Gordura'), h('b.mid.num', bf ? nf(bf, 1) + '%' : '–'), bf ? '' : h('span.small.muted', need.map((k) => MS.find((m) => m[0] === k)[1].toLowerCase()).join(' + '))); };
    const grid = h('div.grid2', MS.map(([k, l]) => { F[k] = h('input.input', { inputmode: 'decimal', autocomplete: 'off', placeholder: prev[k] ? nf(prev[k], 1) : 'cm', value: cur[k] ? nf(cur[k], 1) : '', oninput: calc }); return FP.ui.field(l + (k === 'waist' ? (p.sex === 'f' ? ' · mais fina' : ' · no umbigo') : ''), F[k]); }));
    calc();
    const s = sheet({ title: 'Medidas', body: h('form.col.pg-form', { novalidate: true, onsubmit: (e) => {
      e.preventDefault(); const o = read(), ks = Object.keys(o);
      if (!ks.length) { err.textContent = 'Preencha ao menos uma'; return; }
      const bad = MS.find(([k]) => o[k] != null && (o[k] < 15 || o[k] > 220)); if (bad) { err.textContent = bad[1] + ': confira o valor em cm'; return; }
      if (!validDate(date.value)) { err.textContent = 'Confira a data'; return; }
      const all = measures(), same = edit && date.value === d0 ? null : all.find((m) => m.d === date.value), rec = { ...(same || {}), ...o, d: date.value }; delete rec.bf;
      const bf = FP.calc.navyBf(p, rec) || (same && same.bf) || cur.bf; if (bf) rec.bf = bf;
      FP.store.set('measures', all.filter((m) => m.d !== date.value && !(edit && m.d === d0)).concat(rec).sort((a, b) => (a.d < b.d ? -1 : 1))); s.close(); FP.app.refresh(); toast('Medidas salvas');
    } }, grid, live, FP.ui.field('Data', date), err, h('button.btn.primary.block', { type: 'submit' }, 'Salvar'),
    edit ? h('button.btn.ghost.danger.block', { type: 'button', onclick: () => { const rec = measures().find((m) => m.d === d0); FP.store.set('measures', measures().filter((m) => m.d !== d0)); s.close(); FP.app.refresh(); if (rec) undo('measures', rec); } }, icon('trash'), 'Apagar') : null) });
    F.waist.focus();
  }
  const openSeries = (title, pts, unit, dec) => sheet({ title, body: [pts.length > 1 ? viz({ pts, dec, unit, height: 220 }) : null, h('div.list', pts.slice(-12).reverse().map((x) => h('div.item', h('span.grow', D.fmt(x.d, 'rel')), h('b.num', nf(x.v, dec) + ' ' + unit))))] });
  function viewMedidas(root) {
    const p = FP.me.profile(), ms = measures();
    if (!ms.length) { root.append(h('div.card', h('div.empty', icon('ruler'), 'A fita mostra o que a balança esconde', h('button.btn.primary', { onclick: () => openMeasures() }, 'Medir agora')))); return; }
    const bfs = ms.map((m) => ({ d: m.d, v: bfOf(p, m) })).filter((x) => x.v), b = bfs[bfs.length - 1]; let comp;
    if (b) {
      const kg = kgAt(b.d), fat = kg ? (kg * b.v) / 100 : null, f0 = bfs[0], d = b.v - f0.v;
      comp = h('div.card', h('div.row.between', h('span.label', 'Composição'), h('span.tag', 'Estimativa')), h('div.row.between', h('div.pg-hero.num', nf(b.v, 1), h('span', '%')), bfs.length > 1 ? h('div.pg-delta', h('span.small.muted', 'desde ' + D.fmt(f0.d, 'day')), h('b.num' + (d < -0.05 ? '.pg-good' : ''), sign(d, 1) + ' pts')) : null),
        fat ? h('div.pg-comp', h('div.pg-split', h('i', { style: { flex: String(kg - fat) } }), h('i.f', { style: { flex: String(fat) } })), h('div.row.between', h('span', h('i.pf-dot', { style: { background: 'var(--p)' } }), h('span.muted', 'Magra '), h('b.num', nf(kg - fat, 1) + ' kg')), h('span', h('i.pf-dot', { style: { background: 'var(--f)' } }), h('span.muted', 'Gorda '), h('b.num', nf(fat, 1) + ' kg')))) : null,
        bfs.length > 1 ? viz({ pts: bfs, dec: 1, unit: '%', height: 150 }) : null);
    } else comp = h('div.card.tap', { onclick: () => openMeasures(ms[ms.length - 1].d) }, h('span.label', 'Composição'), h('div.row.between', h('span.muted', p.sex === 'f' ? 'Falta cintura, quadril ou pescoço' : 'Falta cintura ou pescoço'), icon('right', 18)));
    const tiles = h('div.pg-tiles', MS.map(([k, l]) => {
      const pts = ms.filter((m) => m[k]).map((m) => ({ d: m.d, v: m[k] })), x = pts[pts.length - 1]; if (!x) return null; const dv = x.v - pts[0].v;
      return h('button.card.pg-tile.tap', { onclick: () => openSeries(l, pts, 'cm', 1) }, h('span.small.muted', l), h('b.mid.num', nf(x.v, 1), h('span.unit', 'cm')), h('div.row.between', h('span.small.muted.num', pts.length > 1 ? sign(dv, 1) : ''), pts.length > 1 ? spark(pts.map((q) => q.v)) : null));
    }));
    const log = h('div.card', h('span.label', 'Registros'), h('div.list', ms.slice().reverse().map((m) => h('button.item.tap.pg-rowb', { onclick: () => openMeasures(m.d) }, h('span.grow', D.fmt(m.d, 'rel')), h('span.small.muted.num', [m.waist ? 'cintura ' + nf(m.waist, 1) : null, bfOf(p, m) ? nf(bfOf(p, m), 1) + '%' : null].filter(Boolean).join(' · ')), icon('edit', 16)))));
    root.append(h('div.cols.pg-g', h('div.pg-c', comp), h('div.pg-c', tiles, log)));
  }

  /* ---------- FORÇA ---------- */
  function strength(ws) {
    const by = {};
    ws.forEach((w) => (w.items || []).forEach((it) => (it.sets || []).forEach((s) => { if (s.done === false || !(s.reps > 0)) return; const e = (by[it.exId] = by[it.exId] || { id: it.exId, rm: {}, reps: {} }); if (s.kg > 0 && s.reps <= 15) e.rm[w.d] = Math.max(e.rm[w.d] || 0, FP.calc.e1rm(s.kg, s.reps)); if (!(s.kg > 0)) e.reps[w.d] = Math.max(e.reps[w.d] || 0, s.reps); })));
    return Object.values(by).map((e) => { const load = Object.keys(e.rm).length > 0, o = load ? e.rm : e.reps, ex = (FP.data.exById || {})[e.id]; return { name: ex ? ex.name : 'Exercício', cardio: ex && ex.group === 'cardio', unit: load ? 'kg' : 'reps', pts: Object.keys(o).sort().map((d) => ({ d, v: o[d] })) }; })
      .filter((e) => e.pts.length && !e.cardio).sort((a, b) => b.pts.length - a.pts.length || b.pts[b.pts.length - 1].v - a.pts[a.pts.length - 1].v).slice(0, 8);
  }
  function viewForca(root) {
    const ws = FP.store.get('workouts', []).slice().sort((a, b) => (a.d < b.d ? -1 : 1)), goal = FP.me.profile().days;
    if (!ws.length) { root.append(h('div.card', h('div.empty', icon('dumbbell'), 'Treine uma vez e a força aparece', h('button.btn.primary', { onclick: () => FP.app.go('treino') }, 'Ir treinar')))); return; }
    const mon = D.weekStart(D.today()), weeks = [7, 6, 5, 4, 3, 2, 1, 0].map((n) => { const a = D.add(mon, -7 * n), z = D.add(a, 7); return { a, n: new Set(ws.filter((w) => w.d >= a && w.d < z).map((w) => w.d)).size }; }), now = weeks[7].n;
    const freq = h('div.card', h('div.row.between', h('span.label', 'Frequência'), h('span.small.muted.num', h('b.pg-tx', now + '/' + goal), ' esta semana')), columns(weeks.map((w, i) => ({ v: w.n, l: i % 2 ? D.fmt(w.a, 'day') : '', cls: w.n >= goal ? '.on' : w.n ? '.mid' : '', tip: 'Semana de ' + D.fmt(w.a, 'day') + ': ' + w.n })), goal));
    const list = strength(ws), card = h('div.card', h('div.row.between', h('span.label', 'Força'), h('span.small.muted', '1RM estimado')), list.length ? h('div.list', list.map((e) => {
      const l = e.pts[e.pts.length - 1].v, d = ((l - e.pts[0].v) / e.pts[0].v) * 100;
      return h('button.item.tap.pg-rowb', { onclick: () => openSeries(e.name, e.pts, e.unit, e.unit === 'kg' ? 1 : 0) }, h('span.grow.pg-exn', e.name), e.pts.length > 1 ? spark(e.pts.map((x) => x.v)) : null, h('span.pg-rm', h('b.num', nf(l) + ' ' + e.unit), e.pts.length > 1 ? h('span.small.num.pg-pc' + (d > 0.5 ? '.pg-good' : ''), sign(d, 0) + '%') : null));
    })) : h('div.empty', icon('chart'), 'Registre cargas para ver a evolução'));
    root.append(h('div.cols.pg-g', card, freq));
  }

  FP.progresso = { openWeight: (d) => openWeight(d), openMeasures: (d) => openMeasures(d) };
  const VIEWS = { peso: viewPeso, medidas: viewMedidas, forca: viewForca };
  FP.views.progresso = {
    title: 'Progresso', short: 'Progresso', icon: 'chart',
    render(root) {
      root.append(h('div.pg-tabs', FP.ui.seg([{ v: 'peso', l: 'Peso' }, { v: 'medidas', l: 'Medidas' }, { v: 'forca', l: 'Força' }], tab, (v) => { tab = v; FP.app.refresh(); window.scrollTo(0, 0); })));
      VIEWS[tab](root);
      if (tab !== 'forca') root.append(h('button.fab', { 'aria-label': tab === 'peso' ? 'Registrar peso' : 'Registrar medidas', onclick: () => (tab === 'peso' ? openWeight() : openMeasures()) }, icon('plus')), h('div.pg-fabgap'));
    },
  };
})();
