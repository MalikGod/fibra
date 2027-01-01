/* Fibra — dieta: diário, busca de alimentos, água, metas e cardápio sugerido.
   Chaves próprias além do contrato: favMeals [{id,name,items}] e mealSlots [{id,name}] (refeições padrão do perfil). */
(function () {
  'use strict';
  const { h, icon, nf, num, toast, seg, field, ring, bar } = FP.ui;
  const S = FP.store, D = FP.date;
  const SLOTS = [{ id: 'cafe', name: 'Café da manhã' }, { id: 'almoco', name: 'Almoço' }, { id: 'lanche', name: 'Lanche' }, { id: 'jantar', name: 'Jantar' }];
  const MACROS = [['p', 'Proteína', 'P'], ['c', 'Carbo', 'C'], ['f', 'Gordura', 'G']];
  const COMMON = ['arroz-branco', 'feijao-carioca', 'frango-peito', 'ovo', 'pao-frances', 'banana-prata', 'whey', 'aveia', 'tapioca', 'patinho-moido', 'batata-doce', 'iogurte-natural', 'queijo-minas', 'cafe', 'cafe-leite', 'salada-mista', 'azeite', 'mamao', 'cuscuz', 'tilapia'];
  FP.icons.star = '<path d="m12 3.500 2.600 5.400 5.900.800-4.300 4.100 1 5.900-5.200-2.800-5.200 2.800 1-5.900L3.500 9.700l5.900-.800z"/>';
  FP.icons.glass = '<path d="M6 4h12l-1.500 16h-9zM6.700 11h10.600"/>';
  FP.icons.bottle = '<path d="M10 2.500h4V6l2 3v10.500a2 2 0 0 1-2 2h-4a2 2 0 0 1-2-2V9l2-3zM8 13h8"/>';
  FP.icons.refresh = '<path d="M19.500 12a7.500 7.500 0 1 1-2.200-5.300L20 9.300M20 4.500v4.800h-4.800"/>';

  /* ---------- dados ---------- */
  let cur = D.today(), seenToday = cur;
  const norm = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9%]+/g, ' ').trim();
  const r1 = (n) => Math.round(n * 10) / 10;
  const gf = (n) => nf(n, Number.isInteger(r1(n)) ? 0 : 1);
  const customs = () => S.get('customFoods', []);
  const findFood = (id) => (id && (FP.data.foodById[id] || customs().find((x) => x.id === id))) || null;
  const slots = () => { const s = S.get('mealSlots', null); return s && s.length ? s : SLOTS; };

  function getDay(d) {
    const o = FP.me.food(d);
    return { ...o, meals: o.meals && o.meals.length ? o.meals : slots().map((s) => ({ ...s, items: [] })), water: o.water || 0 };
  }
  const putDay = (d, o) => { S.set('food:' + d, o); FP.app.refresh(); };
  function editDay(d, fn) { const o = getDay(d); fn(o); putDay(d, o); }
  const sum = (items) => items.reduce((t, i) => { ['kcal', 'p', 'c', 'f', 'fiber'].forEach((k) => (t[k] += i[k] || 0)); return t; }, { kcal: 0, p: 0, c: 0, f: 0, fiber: 0 });
  const clone = (items) => items.map((i) => ({ ...i, id: FP.uid() }));
  const scale = (food, g) => { const k = g / 100; return { kcal: Math.round(food.kcal * k), p: r1(food.p * k), c: r1(food.c * k), f: r1(food.f * k), fiber: r1((food.fiber || 0) * k) }; };
  const mkItem = (food, g) => ({ id: FP.uid(), foodId: food.id, name: food.name, g: r1(g), ...scale(food, g) });

  function addItems(d, mealId, items) {
    editDay(d, (o) => { const m = o.meals.find((x) => x.id === mealId) || o.meals[0]; m.items = (m.items || []).concat(items); });
  }
  const saveSlots = (d, o) => { if (d >= D.today()) S.set('mealSlots', o.meals.map((m) => ({ id: m.id, name: m.name }))); };
  const hasFood = (d) => FP.me.food(d).meals.some((m) => (m.items || []).length);
  const lastDay = (d) => S.keys('food:').map((k) => k.slice(5)).filter((x) => x < d && hasFood(x)).pop() || null;

  /* junta as refeições de outro dia/plano nas refeições do dia, casando por id e depois pelo nome */
  function mergeMeals(o, meals) {
    meals.forEach((src) => {
      if (!(src.items || []).length) return;
      let m = o.meals.find((x) => x.id === src.id) || o.meals.find((x) => norm(x.name) === norm(src.name));
      if (!m) { m = { id: src.id, name: src.name, items: [] }; o.meals.push(m); }
      m.items = (m.items || []).concat(clone(src.items));
    });
  }

  /* uso recente → {foodId: {score, g}} */
  function usage() {
    const u = {}, t = D.today();
    S.keys('food:').slice(-60).forEach((k) => {
      const d = k.slice(5), w = 1 / (1 + Math.abs(D.diff(t, d)) / 7);
      FP.me.food(d).meals.forEach((m) => (m.items || []).forEach((i) => { if (!i.foodId) return; const e = (u[i.foodId] = u[i.foodId] || { score: 0 }); e.score += w; e.g = i.g; }));
    });
    return u;
  }
  function defaultG(food, use) {
    if (use && use.g) return use.g;
    const p = food.portion; if (!p) return 100;
    if (/colher de sopa/.test(p.name) && /Gr|Legu|Carnes|Tub/.test(food.cat || '')) return p.g * (food.kcal > 300 ? 2 : 4);
    return p.g;
  }

  /* ---------- porções ---------- */
  const frac = (x) => { const i = Math.floor(x), r = x - i, t = { 0.25: '¼', 0.5: '½', 0.75: '¾' }[r]; return r === 0 ? String(i) : t ? (i || '') + t : nf(x, 1); };
  const unitName = (p) => p.name.replace(/^1 /, '');
  const plural = (s) => s.replace(/^\S+/, (w) => (/[rz]$/.test(w) ? w + 'es' : /m$/.test(w) ? w.slice(0, -1) + 'ns' : /s$/.test(w) ? w : w + 's'));
  function qty(food, g) {
    if (!g) return '';
    const p = food && food.portion, x = p ? g / p.g : 0, r = Math.round(x * 2) / 2;
    return p && r > 0 && r <= 30 && Math.abs(x - r) < 0.03 ? frac(r) + ' ' + (r > 1 ? plural(unitName(p)) : unitName(p)) + ' · ' + gf(g) + ' g' : gf(g) + ' g';
  }

  /* ---------- peças de UI ---------- */
  /* sheet com Esc e fechamento ao trocar de rota */
  const stack = [];
  const closeTop = (e) => { const top = [...document.querySelectorAll('.scrim')].pop(); if (e.key === 'Escape' && stack.length && top.contains(stack[stack.length - 1].el)) { if (document.activeElement) document.activeElement.blur(); stack[stack.length - 1].close(); } };
  document.addEventListener('keydown', closeTop);
  window.addEventListener('hashchange', () => stack.slice().reverse().forEach((s) => s.close()));
  function sheet(o) {
    const s = FP.ui.sheet({ ...o, onClose: () => { const i = stack.indexOf(s); if (i >= 0) stack.splice(i, 1); if (o.onClose) o.onClose(); } });
    s.el.setAttribute('role', 'dialog'); s.el.classList.add('di-sheet');
    if (o.foot) s.el.append(h('div.di-foot', o.foot));
    stack.push(s); return s;
  }
  const iconBtn = (name, label, fn, cls) => h('button.icon-btn' + (cls || ''), { type: 'button', 'aria-label': label, title: label, onclick: fn }, icon(name));
  const mini = (t) => h('span.di-mini.num', MACROS.map(([k, , s]) => h('span', h('b', { style: { color: 'var(--' + k + ')' } }, s), ' ' + nf(t[k]))));
  const trio = (t) => h('div.grid3', MACROS.map(([k, l]) => h('div.di-stat', h('span.mid.num', gf(t[k]), h('span.unit', 'g')), h('span.small', { style: { color: 'var(--' + k + ')' } }, l))));
  const numInput = (v, ph, attrs) => h('input.input.num', { type: 'text', inputmode: 'decimal', autocomplete: 'off', value: v == null ? '' : String(r1(v)).replace('.', ','), placeholder: ph || '0', ...attrs });
  const val = (i) => { const n = num(i.value); return n == null || n < 0 ? 0 : n; };

  /* ---------- tela principal ---------- */
  FP.views.dieta = {
    title: 'Dieta', short: 'Dieta', icon: 'food',
    render(root, ctx) {
      const today = D.today(); if (seenToday !== today) { cur = seenToday = today; }
      const d = cur, day = getDay(d), t = sum([].concat(...day.meals.map((m) => m.items || []))), T = FP.me.targets();
      if (ctx && ctx.top) ctx.top.insertBefore(iconBtn('target', 'Calculadora de metas', openCalc), ctx.top.lastChild);

      const move = (n) => () => { cur = D.add(cur, n); FP.app.refresh(); };
      root.append(h('div.di-nav',
        iconBtn('left', 'Dia anterior', move(-1)),
        h('div.di-day', h('b', D.fmt(d, 'rel')), D.fmt(d, 'rel') !== D.fmt(d) && h('span.small.muted', D.fmt(d))),
        d !== today && h('button.chip.on.di-today', { onclick: () => { cur = D.today(); FP.app.refresh(); } }, 'Hoje'),
        iconBtn('right', 'Próximo dia', move(1))));

      root.append(h('div.di-layout',
        h('div.di-side', summary(t, T), waterCard(d, day.water, T.water)),
        h('div.di-meals', day.meals.map((m) => mealCard(d, m)), dayActions(d)),
        planCard()));
    },
  };

  function summary(t, T) {
    const left = T.kcal - t.kcal, over = left < 0;
    return h('section.card.di-sum',
      h('div.row.di-sumrow',
        ring({ value: t.kcal, max: T.kcal, size: 132, stroke: 11, color: !t.kcal ? 'transparent' : t.kcal > T.kcal * 1.05 ? 'var(--warn)' : '', center: h('div', h('div.big.num', (over ? '+' : '') + nf(Math.abs(left))), h('span.small.muted', over ? 'acima' : 'restam')) }),
        h('div.col.grow.di-bars',
          MACROS.map(([k, l]) => h('div', h('div.row.between.small', h('span.muted', l), h('span.num', h('b', nf(t[k])), h('span.muted', ' / ' + nf(T[k]) + ' g'))), bar((t[k] / (T[k] || 1)) * 100, 'var(--' + k + ')'))))),
      h('div.row.between.small.muted.num', h('span', h('b.di-strong', nf(t.kcal)), ' / ' + nf(T.kcal) + ' kcal'), t.fiber > 0 && h('span', 'Fibra ', h('b.di-strong', nf(t.fiber)), T.fiber ? ' / ' + nf(T.fiber) + ' g' : ' g')));
  }

  function waterCard(d, ml, goal) {
    const done = ml >= goal;
    return h('section.card.di-water',
      h('div.row',
        h('span.di-drop', icon(done ? 'check' : 'water')),
        h('div.grow.di-ml.num', h('b.mid', nf(ml / 1000, 2)), h('span.small.muted', '/ ' + nf(goal / 1000, 1) + ' L')),
        ml > 0 && iconBtn('minus', 'Tirar 250 ml', () => addWater(-250, d), '.di-less'),
        h('button.btn.sm.di-w', { onclick: () => addWater(250, d), 'aria-label': 'Mais 250 ml' }, icon('glass'), '250'),
        h('button.btn.sm.di-w', { onclick: () => addWater(500, d), 'aria-label': 'Mais 500 ml' }, icon('bottle'), '500')),
      bar((ml / (goal || 1)) * 100, 'var(--p)'));
  }
  function addWater(ml, d) { editDay(d || D.today(), (o) => { o.water = Math.max(0, o.water + ml); }); }

  function mealCard(d, m) {
    const items = m.items || [], t = sum(items);
    return h('section.card.di-meal',
      h('div.row.di-mealhead',
        h('button.grow.di-mealname', { onclick: () => openMeal(d, m.id), 'aria-label': 'Opções: ' + m.name }, h('b.ellip', m.name), items.length ? mini(t) : null),
        items.length > 0 && h('span.mid.num', nf(t.kcal)),
        iconBtn('more', 'Opções', () => openMeal(d, m.id)),
        iconBtn('plus', 'Adicionar em ' + m.name, () => openAdd(d, m.id), '.di-plus')),
      items.length > 0 && h('div.list.di-items', items.map((i) => h('button.item.tap', { onclick: () => (i.g ? openQty(findFood(i.foodId) || fromItem(i), { d, mealId: m.id, item: i }) : openQuick(d, m.id, i)) },
        h('span.grow', h('span.ellip.di-block', i.name), i.g ? h('span.small.muted', qty(findFood(i.foodId), i.g)) : null),
        h('span.num.muted', nf(i.kcal))))));
  }
  /* alimento que já não existe no catálogo: refaz os valores por 100 g a partir do próprio item */
  const fromItem = (i) => { const k = 100 / i.g, o = { id: i.foodId, name: i.name }; ['kcal', 'p', 'c', 'f', 'fiber'].forEach((x) => (o[x] = (i[x] || 0) * k)); return o; };

  function dayActions(d) {
    const last = lastDay(d);
    return h('div.row.di-actions',
      h('button.btn.sm.ghost', { onclick: () => openNewMeal(d) }, icon('plus'), 'Refeição'),
      last && h('button.btn.sm.ghost', { onclick: async () => {
        if (hasFood(d) && !(await FP.ui.confirm('Somar ao que já tem?', 'Somar'))) return;
        editDay(d, (o) => mergeMeals(o, FP.me.food(last).meals)); toast('Dia copiado');
      } }, icon('copy'), 'Repetir ' + D.fmt(last, 'rel').toLowerCase()));
  }

  const planCard = () => h('button.card.tap.di-plan', { onclick: openPlan }, h('span.di-drop.di-acc', icon('list')), h('b.grow', 'Cardápio sugerido'), icon('right'));

  /* ---------- refeição ---------- */
  function openNewMeal(d) {
    const inp = h('input.input', { placeholder: 'Ceia', maxlength: 30, 'aria-label': 'Nome' });
    const save = () => { const name = inp.value.trim() || 'Ceia'; s.close(); editDay(d, (o) => { o.meals.push({ id: FP.uid(), name, items: [] }); saveSlots(d, o); }); };
    inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') save(); });
    const s = sheet({ title: 'Nova refeição', body: [inp, h('button.btn.primary.block', { onclick: save }, 'Criar')] });
    inp.focus();
  }

  function openMeal(d, id) {
    const day = getDay(d), m = day.meals.find((x) => x.id === id), items = m.items || [], last = lastDay(d);
    const act = (ic, l, fn, cls) => h('button.item.tap.di-act' + (cls || ''), { onclick: fn }, icon(ic), h('span.grow', l));
    const name = h('input.input', { value: m.name, maxlength: 30, 'aria-label': 'Nome da refeição', onchange: () => { const v = name.value.trim(); if (v) editDay(d, (o) => { o.meals.find((x) => x.id === id).name = v; saveSlots(d, o); }); }, onkeydown: (e) => { if (e.key === 'Enter') { name.blur(); s.close(); } } });
    const prev = last && (FP.me.food(last).meals.find((x) => x.id === id || norm(x.name) === norm(m.name)) || {}).items;
    const s = sheet({ title: m.name, body: [items.length ? trio(sum(items)) : null, name, h('div.list',
      prev && prev.length ? act('download', 'Repetir de ' + D.fmt(last, 'rel').toLowerCase(), () => { s.close(); addItems(d, id, clone(prev)); toast('Refeição copiada'); }) : null,
      items.length ? act('copy', 'Copiar para…', () => { s.close(); openCopy(d, m); }) : null,
      items.length ? act('star', 'Salvar como favorita', () => { s.close(); openFav(m.name, items); }) : null,
      items.length ? act('x', 'Esvaziar', () => { s.close(); editDay(d, (o) => { o.meals.find((x) => x.id === id).items = []; }); }) : null,
      day.meals.length > 1 ? act('trash', 'Remover refeição', async () => {
        s.close(); if (items.length && !(await FP.ui.confirm('Remover ' + m.name + '?', 'Remover'))) return;
        editDay(d, (o) => { o.meals = o.meals.filter((x) => x.id !== id); saveSlots(d, o); });
      }, '.di-bad') : null)] });
  }

  function openCopy(d, m) {
    const date = h('input.input', { type: 'date', value: d === D.today() ? D.add(d, 1) : D.today() });
    const sel = h('select.input'); const fill = () => { const v = sel.value; sel.replaceChildren(...getDay(date.value || d).meals.map((x) => h('option', { value: x.id }, x.name))); const o = [...sel.options].find((x) => x.value === (v || m.id)) || sel.options[0]; if (o) o.selected = true; };
    date.addEventListener('change', fill); fill();
    const s = sheet({ title: 'Copiar ' + m.name, body: [h('div.grid2', field('Dia', date), field('Refeição', sel)), h('button.btn.primary.block', { onclick: () => { const to = date.value; if (!to) return; s.close(); addItems(to, sel.value, clone(m.items)); toast('Copiado para ' + D.fmt(to, 'rel').toLowerCase()); } }, 'Copiar')] });
  }

  function openFav(name, items) {
    const inp = h('input.input', { value: name, maxlength: 40, 'aria-label': 'Nome da favorita' });
    const s = sheet({ title: 'Nova favorita', body: [inp, h('button.btn.primary.block', { onclick: () => { S.set('favMeals', S.get('favMeals', []).concat({ id: FP.uid(), name: inp.value.trim() || name, items: clone(items) })); s.close(); toast('Favorita salva'); } }, 'Salvar')] });
  }

  /* ---------- adicionar alimento ---------- */
  function mealNow(meals) { const n = new Date().getHours(), id = n < 11 ? 'cafe' : n < 15 ? 'almoco' : n < 18 ? 'lanche' : 'jantar'; return (meals.find((m) => m.id === id) || meals[0]).id; }

  function openAdd(d, mealId) {
    d = d || D.today();
    const meals = getDay(d).meals; let meal = mealId || mealNow(meals), tab = 'rec', q = '';
    const title = h('select.di-select', { 'aria-label': 'Refeição', onchange: () => { meal = title.value; foot(); } }, meals.map((m) => h('option', { value: m.id, selected: m.id === meal }, m.name)));
    const input = h('input.input', { type: 'search', placeholder: 'Buscar alimento', autocomplete: 'off', enterkeyhint: 'search', 'aria-label': 'Buscar alimento', oninput: () => { q = norm(input.value); results(); } });
    const chips = h('div.chips.di-chips'), list = h('div.list'), tot = h('span.grow.small.muted.num');
    const cats = [...new Set(FP.data.foods.map((x) => x.cat))];
    let use = usage(), index = [];
    const build = () => { index = customs().map((x) => ({ x, n: norm(x.name), mine: 1 })).concat(FP.data.foods.map((x) => ({ x, n: norm(x.name) }))); };

    const drawChips = () => chips.replaceChildren(...[['rec', 'Recentes'], ['fav', 'Favoritas'], ['mine', 'Meus']].concat(cats.map((c) => [c, c])).map(([v, l]) => h('button.chip.di-chip' + (v === tab ? '.on' : ''), { onclick: () => { tab = v; drawChips(); results(); s.body.scrollTop = 0; } }, l)));
    const done = () => { use = usage(); foot(); tot.classList.remove('di-flash'); void tot.offsetWidth; tot.classList.add('di-flash'); };
    const tick = (btn) => { btn.replaceChildren(icon('check')); setTimeout(() => btn.replaceChildren(icon('plus')), 900); };
    chips.addEventListener('wheel', (e) => { if (!e.deltaX && e.deltaY) { chips.scrollLeft += e.deltaY; e.preventDefault(); } }, { passive: false });

    function results() {
      if (tab === 'fav' && !q) return favs();
      let r;
      if (q) {
        const tk = q.split(' ');
        r = index.filter((e) => tk.every((w) => e.n.includes(w))).map((e) => ({ e, s: (e.n.startsWith(q) ? 3 : tk.every((w) => (' ' + e.n).includes(' ' + w)) ? 1.5 : 0) + Math.min(3, (use[e.x.id] || { score: 0 }).score * 2) - e.n.length / 100 })).sort((a, b) => b.s - a.s).map((o) => o.e);
      } else if (tab === 'mine') r = index.filter((e) => e.mine);
      else if (tab !== 'rec') r = index.filter((e) => e.x.cat === tab).sort((a, b) => ((use[b.x.id] || { score: 0 }).score - (use[a.x.id] || { score: 0 }).score) || (a.n < b.n ? -1 : 1));
      else {
        r = index.filter((e) => use[e.x.id]).sort((a, b) => use[b.x.id].score - use[a.x.id].score).slice(0, 30);
        if (r.length < 12) r = r.concat(COMMON.filter((id) => !use[id]).map((id) => index.find((e) => e.x.id === id)).filter(Boolean));
      }
      chips.style.display = q ? 'none' : '';
      list.replaceChildren(...r.slice(0, 80).map(({ x }) => {
        const g = defaultG(x, use[x.id]), v = scale(x, g);
        return h('div.item.di-food',
          h('button.grow.di-foodmain', { onclick: () => openQty(x, { d, mealId: meal, g, onDone: done, onFood: () => { build(); results(); } }) }, h('span.ellip.di-block', x.name), h('span.small.muted.ellip.di-block', qty(x, g))),
          h('span.di-kc.num', h('b', nf(v.kcal)), h('span.small', { style: { color: 'var(--p)' } }, 'P ' + nf(v.p))),
          iconBtn('plus', 'Adicionar ' + x.name, (e) => { tick(e.currentTarget); addItems(d, meal, [mkItem(x, g)]); done(); }, '.di-plus'));
      }));
      if (!r.length) list.append(h('div.empty', icon('search'), tab === 'mine' && !q ? 'Nenhum alimento seu' : 'Nada encontrado', h('button.btn.sm', { onclick: newFood }, 'Criar alimento')));
    }
    function favs() {
      const f = S.get('favMeals', []);
      list.replaceChildren(...f.map((m) => { const t = sum(m.items); return h('div.item.di-food',
        h('div.grow', h('span.ellip.di-block', m.name), h('span.small.muted.ellip.di-block', m.items.map((i) => i.name).join(', '))),
        h('span.di-kc.num', h('b', nf(t.kcal)), h('span.small', { style: { color: 'var(--p)' } }, 'P ' + nf(t.p))),
        iconBtn('trash', 'Apagar favorita', async () => { if (await FP.ui.confirm('Apagar ' + m.name + '?', 'Apagar')) { S.set('favMeals', S.get('favMeals', []).filter((x) => x.id !== m.id)); results(); } }),
        iconBtn('plus', 'Adicionar ' + m.name, (e) => { tick(e.currentTarget); addItems(d, meal, clone(m.items)); done(); }, '.di-plus')); }));
      if (!f.length) list.append(h('div.empty', icon('star'), 'Nenhuma favorita'));
    }
    function foot() { const m = getDay(d).meals.find((x) => x.id === meal), n = m ? (m.items || []).length : 0; tot.textContent = n ? nf(sum(m.items).kcal) + ' kcal · ' + n + (n > 1 ? ' itens' : ' item') : ''; }
    const newFood = () => openFood({ name: input.value.trim() }, (x) => { build(); results(); openQty(x, { d, mealId: meal, onDone: done, onFood: () => { build(); results(); } }); });

    const s = sheet({ title, full: true, body: [
      h('div.di-search', h('div.di-searchbox', icon('search', 18), input), iconBtn('bolt', 'Adição rápida', () => openQuick(d, meal, null, done), '.di-tool'), iconBtn('edit', 'Criar alimento', newFood, '.di-tool')),
      chips, list], foot: [tot, h('button.btn.primary.sm', { onclick: () => s.close() }, 'Pronto')] });
    build(); drawChips(); results(); foot();
    if (window.matchMedia('(pointer:fine)').matches) input.focus();
  }

  /* quantidade: o = {d, mealId, item? (edição), g?, onDone?, onFood?} */
  function openQty(food, o) {
    const P = food.portion, g0 = o.item ? o.item.g : o.g || defaultG(food), mine = customs().some((x) => x.id === food.id);
    const fits = P && Math.abs((g0 / P.g) * 2 - Math.round((g0 / P.g) * 2)) < 0.06 && g0 / P.g >= 0.47;
    let unit = fits ? 'u' : 'g', n = fits ? Math.round((g0 / P.g) * 2) / 2 : g0;
    const grams = () => Math.min(5000, unit === 'g' ? n : n * P.g);
    const inp = numInput(n, '0', { 'aria-label': 'Quantidade' }), out = h('div.di-live'), quick = h('div.row.wrap.di-quick');
    const set = (v) => { n = Math.max(0, Math.round(v * 100) / 100); inp.value = String(n).replace('.', ','); draw(); };
    const step = () => (unit === 'u' ? 0.5 : 10);
    inp.addEventListener('input', () => { n = val(inp); draw(); });
    inp.addEventListener('focus', () => inp.select());
    inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') save(); });
    function draw() {
      const v = scale(food, grams());
      out.replaceChildren(h('div.row.between', h('div.big.num', nf(v.kcal), h('span.unit', 'kcal')), h('span.muted.num', unit === 'u' ? gf(grams()) + ' g' : '')), trio(v));
      quick.replaceChildren(...(unit === 'u' ? [0.5, 1, 2, 3, 4] : [50, 100, 150, 200, 250]).map((x) => h('button.chip.di-chip' + (x === n ? '.on' : ''), { onclick: () => set(x) }, unit === 'u' ? frac(x) : x + ' g')));
      ok.disabled = !(grams() > 0);
    }
    function save() {
      const g = grams(); if (!(g > 0)) return; s.close();
      if (o.item) editDay(o.d, (x) => { const m = x.meals.find((y) => y.id === o.mealId); m.items = m.items.map((i) => (i.id === o.item.id ? { ...i, g: r1(g), ...scale(food, g) } : i)); });
      else { addItems(o.d, o.mealId, [mkItem(food, g)]); if (o.onDone) o.onDone(); }
    }
    const ok = h('button.btn.primary.grow', { onclick: save }, o.item ? 'Salvar' : 'Adicionar');
    const s = sheet({ title: food.name, body: [out,
      P && seg([{ v: 'u', l: unitName(P)[0].toUpperCase() + unitName(P).slice(1) }, { v: 'g', l: 'Gramas' }], unit, (v) => { if (v === unit) return; const g = grams(); unit = v; set(v === 'g' ? r1(g) : Math.max(0.25, Math.round((g / P.g) * 4) / 4)); }),
      h('div.row.di-step', iconBtn('minus', 'Menos', () => set(n - step()), '.di-tool'), inp, iconBtn('plus', 'Mais', () => set(n + step()), '.di-tool')),
      quick,
      h('div.row',
        o.item && iconBtn('trash', 'Remover', () => { s.close(); removeItem(o.d, o.mealId, o.item.id); }, '.di-tool.di-bad'),
        mine && o.onFood && iconBtn('edit', 'Editar alimento', () => { s.close(); openFood(food, o.onFood, o.onFood); }, '.di-tool'),
        ok)] });
    draw();
  }
  function removeItem(d, mealId, id) { editDay(d, (o) => { const m = o.meals.find((x) => x.id === mealId); m.items = m.items.filter((i) => i.id !== id); }); }

  /* campos kcal + macros; kcal vazio = calculado pelos macros */
  function macroFields(v) {
    const k = numInput(v && v.kcal), m = MACROS.map(([key]) => numInput(v && v[key]));
    const calc = () => Math.round(val(m[0]) * 4 + val(m[1]) * 4 + val(m[2]) * 9);
    const sync = () => { k.placeholder = String(calc()); }; m.forEach((i) => i.addEventListener('input', sync)); sync();
    return { el: [field('Calorias', k), h('div.grid3', MACROS.map(([, l], i) => field(l + ' (g)', m[i])))], read: () => ({ kcal: k.value.trim() === '' ? calc() : val(k), p: val(m[0]), c: val(m[1]), f: val(m[2]) }) };
  }

  function openQuick(d, mealId, item, done) {
    const name = h('input.input', { value: item ? item.name : '', placeholder: 'Adição rápida', maxlength: 60 }), F = macroFields(item);
    const save = () => {
      const v = F.read(); if (!(v.kcal > 0)) return toast('Informe as calorias');
      v.kcal = Math.round(v.kcal); v.name = name.value.trim() || 'Adição rápida'; s.close();
      if (item) editDay(d, (o) => { const m = o.meals.find((x) => x.id === mealId); m.items = m.items.map((i) => (i.id === item.id ? { ...i, ...v } : i)); });
      else { addItems(d, mealId, [{ id: FP.uid(), g: 0, ...v }]); if (done) done(); }
    };
    const s = sheet({ title: item ? item.name : 'Adição rápida', body: [F.el, field('Nome', name), h('div.row', item && iconBtn('trash', 'Remover', () => { s.close(); removeItem(d, mealId, item.id); }, '.di-tool.di-bad'), h('button.btn.primary.grow', { onclick: save }, item ? 'Salvar' : 'Adicionar'))] });
  }

  /* criar/editar alimento próprio; os valores podem ser digitados por 100 g ou por porção (como no rótulo) */
  function openFood(food, onSave, onDelete) {
    const edit = !!food.id, name = h('input.input', { value: food.name || '', maxlength: 60 }), F = macroFields(edit ? food : null);
    const pn = h('input.input', { value: food.portion ? unitName(food.portion) : '', placeholder: 'unidade', maxlength: 24 }), pg = numInput(food.portion && food.portion.g, '30');
    let per = '100';
    const s = sheet({ title: edit ? 'Editar alimento' : 'Novo alimento', body: [
      field('Nome', name), h('div.grid2', field('Porção', pn), field('Gramas', pg)),
      h('div.field', h('span', 'Valores por'), seg([{ v: '100', l: '100 g' }, { v: 'u', l: 'Porção' }], per, (v) => { per = v; })), F.el,
      h('div.row', edit && iconBtn('trash', 'Apagar alimento', async () => { if (!(await FP.ui.confirm('Apagar ' + food.name + '?', 'Apagar'))) return; s.close(); S.set('customFoods', customs().filter((x) => x.id !== food.id)); if (onDelete) onDelete(); }, '.di-tool.di-bad'),
        h('button.btn.primary.grow', { onclick: () => {
          const v = F.read(), g = val(pg);
          if (!name.value.trim()) return toast('Dê um nome');
          if (per === 'u' && !g) return toast('Informe os gramas da porção');
          if (per === 'u') Object.keys(v).forEach((k) => (v[k] = Math.round((v[k] / g) * 1e4) / 100));
          if (v.kcal > 950 || v.p + v.c + v.f > 105) return toast('Confira os valores');
          const x = { id: food.id || 'u' + FP.uid(), name: name.value.trim(), ...v }; if (g) x.portion = { name: '1 ' + (pn.value.trim().replace(/^1\s+/, '') || 'porção'), g };
          S.set('customFoods', customs().filter((y) => y.id !== x.id).concat(x)); s.close(); FP.app.refresh(); if (onSave) onSave(x);
        } }, 'Salvar'))] });
  }

  /* ---------- calculadora de metas ---------- */
  function openCalc() {
    const prof = FP.me.profile(), kg = FP.me.weight();
    if (!kg) { toast('Registre seu peso'); if (FP.progresso && FP.progresso.openWeight) FP.progresso.openWeight(); return; }
    const auto = (goal) => FP.calc.targets({ ...prof, goal }, kg), saved = S.get('targets', null);
    let goal = FP.calc.GOALS[prof.goal] ? prof.goal : 'recomp', custom = !!(saved && saved.custom), T = custom ? saved : auto(goal);
    const base = auto(goal), floor = Math.ceil(Math.max(base.bmr * 1.05, prof.sex === 'f' ? 1200 : 1500) / 10) * 10;
    let pace, gkg, fat; // ritmo (% do gasto), proteína g/kg, gordura (% das kcal que sobram)
    const derive = () => { pace = Math.round((T.kcal / base.tdee - 1) * 100); gkg = r1(T.p / kg); fat = Math.round(((T.f * 9) / Math.max(1, T.kcal - T.p * 4)) * 100); };
    const slider = (min, max, step, fn) => h('input', { type: 'range', min: String(min), max: String(max), step: String(step), oninput: (e) => { fn(+e.target.value); custom = true; compute(); draw(); } });
    const sP = slider(-30, 20, 1, (v) => (pace = v)), sG = slider(1.2, 3, 0.1, (v) => (gkg = v)), sF = slider(20, 80, 1, (v) => (fat = v));
    sP.setAttribute('aria-label', 'Ritmo'); sG.setAttribute('aria-label', 'Proteína por quilo'); sF.setAttribute('aria-label', 'Divisão carbo e gordura');
    function compute() {
      const kcal = Math.max(floor, Math.round((base.tdee * (1 + pace / 100)) / 10) * 10), p = Math.round(gkg * kg), rest = Math.max(0, kcal - p * 4), f = Math.round((rest * fat) / 900), c = Math.max(0, Math.round((rest - f * 9) / 4));
      T = { custom: true, kcal, p, c, f, water: (saved && saved.custom && saved.water) || base.water, fiber: Math.round((kcal / 1000) * 14) };
    }
    const head = h('div.col.di-calchead'), lP = h('span.num'), lG = h('span.num'), lF = h('span.num'), segWrap = h('div');
    const drawSeg = () => segWrap.replaceChildren(seg([{ v: 'cut', l: 'Perder gordura' }, { v: 'recomp', l: 'Recompor' }, { v: 'bulk', l: 'Ganhar massa' }], goal, (v) => { goal = v; custom = false; T = auto(goal); derive(); draw(); }));
    function draw() {
      const tot = FP.calc.macroKcal(T) || 1, diff = T.kcal - base.tdee, week = (diff * 7) / 7700;
      sP.value = pace; sG.value = gkg; sF.value = fat;
      const min = T.kcal <= floor && pace < 0;
      head.replaceChildren(
        h('div.row.between', h('div.big.num.di-goal', nf(T.kcal), h('span.unit', 'kcal/dia')), h('span.tag' + (custom ? '.warn' : '.ok'), custom ? 'Personalizada' : 'Automática')),
        h('div.di-split', MACROS.map(([k]) => h('i', { style: { width: (T[k] * (k === 'f' ? 9 : 4) * 100) / tot + '%', background: 'var(--' + k + ')' } }))),
        trio(T),
        h('div.row.between.small.muted.num', h('span', 'TMB ', h('b.di-strong', nf(base.bmr))), h('span', 'Gasto ', h('b.di-strong', nf(base.tdee))), h('span', h('b.di-strong', (week > 0 ? '+' : week < 0 ? '−' : '') + nf(Math.abs(week), 2)), ' kg/sem')));
      lP.textContent = min ? 'mínimo seguro' : (diff > 0 ? '+' : diff < 0 ? '−' : '') + nf(Math.abs(diff)) + ' kcal'; lP.className = 'num' + (min ? ' di-warn' : '');
      lG.textContent = nf(gkg, 1) + ' g/kg'; lF.textContent = (100 - fat) + ' / ' + fat;
    }
    const line = (l, out, inp) => h('div.di-slider', h('div.row.between', h('span.small.muted', l), h('b', out)), inp);
    const finish = (t, msg) => { S.set('targets', t); S.set('profile', { ...prof, goal }); s.close(); FP.app.refresh(); toast(msg); };
    const s = sheet({ title: 'Metas', body: [segWrap, head, line('Ritmo', lP, sP), line('Proteína', lG, sG), line('Carbo / gordura', lF, sF)],
      foot: [h('button.btn.grow', { onclick: () => finish(null, 'Metas automáticas') }, 'Automático'), h('button.btn.primary.grow', { onclick: () => (custom ? finish({ ...T, custom: true }, 'Metas salvas') : finish(null, 'Metas salvas')) }, 'Salvar')] });
    derive(); drawSeg(); draw();
  }

  /* ---------- cardápio sugerido ---------- */
  /* slot: [opções, mínimo, máximo, passo] em porções da unidade indicada (g). Mínimo 0 = opcional */
  const o = (id, min, max, step) => ({ id, min, max, step });
  const CARB = [o('arroz-branco', 50, 350, 25), o('arroz-integral', 50, 350, 25), o('macarrao', 50, 350, 25), o('batata-doce', 80, 480, 40), o('mandioca', 60, 360, 30), o('batata-inglesa', 65, 520, 65)];
  const VEG = [o('brocolis', 90, 90, 30), o('legumes-mix', 90, 90, 30), o('couve-flor', 90, 90, 30), o('abobora', 100, 100, 50), o('cenoura-cozida', 75, 75, 25), o('abobrinha', 90, 90, 30), o('vagem', 80, 80, 20)];
  const OIL = [o('azeite', 0, 26, 6.5)];
  const TPL = [
    { id: 'cafe', name: 'Café da manhã', share: 0.24, prot: 0.2, slots: [
      [o('ovo', 50, 200, 50), o('ovo-mexido', 50, 200, 50), o('cottage', 60, 180, 30), o('queijo-minas-light', 30, 120, 30)],
      [o('pao-frances', 25, 150, 25), o('tapioca', 40, 160, 20), o('cuscuz', 50, 350, 50), o('pao-integral', 25, 150, 25), o('aveia', 30, 105, 15)],
      [o('mamao', 150, 300, 75), o('banana-prata', 70, 140, 70), o('morango', 75, 150, 75), o('melao', 150, 300, 75), o('abacaxi', 80, 160, 80)],
      [o('cafe-leite', 200, 200, 200), o('cafe', 50, 50, 50), o('leite-desnatado', 200, 200, 200)]] },
    { id: 'almoco', name: 'Almoço', share: 0.33, prot: 0.33, slots: [
      [o('frango-peito', 80, 260, 10), o('patinho', 80, 240, 10), o('frango-sobrecoxa', 90, 270, 45), o('alcatra', 80, 220, 10), o('frango-desfiado', 75, 250, 25), o('lombo', 90, 240, 30)],
      CARB, [o('feijao-carioca', 50, 200, 50), o('feijao-preto', 50, 200, 50), o('lentilha', 50, 200, 50), o('grao-bico', 50, 150, 25)], VEG, [o('salada-mista', 80, 80, 80)], OIL] },
    { id: 'lanche', name: 'Lanche', share: 0.16, prot: 0.17, slots: [
      [o('iogurte-natural', 170, 170, 170), o('iogurte-desn', 170, 170, 170), o('iogurte-grego-zero', 100, 200, 100), o('iogurte-proteico', 250, 250, 250)],
      [o('whey', 0, 60, 15)],
      [o('banana-prata', 70, 210, 70), o('maca', 130, 260, 130), o('pera', 130, 260, 130), o('morango', 75, 225, 75), o('manga', 100, 200, 100)],
      [o('aveia', 0, 90, 15), o('granola-zero', 0, 90, 15), o('pasta-amendoim', 0, 45, 15), o('castanha-caju', 0, 40, 10)]] },
    { id: 'jantar', name: 'Jantar', share: 0.27, prot: 0.3, slots: [
      [o('tilapia', 90, 300, 10), o('patinho-moido', 75, 250, 25), o('frango-peito', 80, 260, 10), o('salmao', 90, 200, 10), o('frango-moido', 75, 250, 25), o('atum-agua', 60, 240, 60), o('merluza', 90, 300, 10)],
      CARB, VEG, OIL] },
  ];
  const DONE = (t, T) => Math.abs(t.kcal - T.kcal) <= T.kcal * 0.05 && t.p >= T.p;

  function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  function pick(seed) {
    const r = rng(seed), picks = TPL.map((m) => m.slots.map((opts) => Math.floor(r() * opts.length)));
    [1, 3].forEach((s, k) => { const L = TPL[1].slots[[1, 3][k]], a = picks[1], b = picks[3], j = [1, 2][k]; if (L[a[s]].id === TPL[3].slots[j][b[j]].id) b[j] = (b[j] + 1) % L.length; }); // almoço ≠ jantar
    if (TPL[1].slots[0][picks[1][0]].id === TPL[3].slots[0][picks[3][0]].id) picks[3][0] = 0;
    return picks;
  }
  /* ajusta as porções por descida de coordenadas: determinístico para as mesmas escolhas e metas */
  function solve(picks, T) {
    const v = []; TPL.forEach((m, mi) => m.slots.forEach((opts, si) => { const op = opts[picks[mi][si]]; v.push({ mi, si, op, food: FP.data.foodById[op.id], g: op.min }); }));
    const cost = () => {
      const t = sum(v.map((x) => scale(x.food, x.g))), meal = TPL.map(() => 0), prot = TPL.map(() => 0); v.forEach((x) => { meal[x.mi] += (x.food.kcal * x.g) / 100; prot[x.mi] += (x.food.p * x.g) / 100; });
      const sq = (d, tol) => (d / tol) ** 2;
      return sq(t.kcal - T.kcal, T.kcal * 0.015) + sq(Math.max(0, T.p * 1.01 - t.p), T.p * 0.008) + sq(Math.max(0, t.p - T.p * 1.08), T.p * 0.05) + sq(t.c - T.c, Math.max(20, T.c * 0.12)) + sq(t.f - T.f, Math.max(8, T.f * 0.12)) + TPL.reduce((a, m, i) => a + sq(meal[i] / T.kcal - m.share, 0.06) + sq(prot[i] / T.p - m.prot, 0.06), 0) * 0.5;
    };
    let best = cost();
    for (let it = 0; it < 200; it++) {
      let bx = null;
      const tryMove = (ms) => { const old = ms.map(([x]) => x.g); if (ms.every(([x, d]) => x.g + d >= x.op.min && x.g + d <= x.op.max)) { ms.forEach(([x, d]) => (x.g += d)); const k = cost(); if (k < best - 1e-6) { best = k; bx = ms.map(([x]) => [x, x.g]); } ms.forEach(([x], i) => (x.g = old[i])); } };
      v.forEach((x) => [-2, -1, 1, 2].forEach((n) => tryMove([[x, n * x.op.step]])));
      if (!bx) v.forEach((x) => v.forEach((y) => { if (x !== y) tryMove([[x, x.op.step], [y, -y.op.step]]); })); // troca entre dois itens
      if (!bx) break; bx.forEach(([x, g]) => (x.g = g));
    }
    const meals = TPL.map((m, mi) => ({ id: m.id, name: m.name, items: v.filter((x) => x.mi === mi && x.g > 0).map((x) => ({ ...mkItem(x.food, x.g), slot: x.si })) }));
    return { meals, total: sum([].concat(...meals.map((m) => m.items))), cost: best };
  }
  const tkey = (T) => ({ kcal: T.kcal, p: T.p, c: T.c, f: T.f });
  function makePlan(seed, T) {
    let best = null;
    for (let i = 0; i < 12; i++) { const picks = pick(seed + i * 101), r = solve(picks, T); const ok = DONE(r.total, T); if (!best || ok > best.ok || (ok === best.ok && r.cost < best.cost)) best = { seed, picks, target: tkey(T), meals: r.meals, total: r.total, cost: r.cost, ok }; if (ok && r.cost < 6) break; }
    return best;
  }
  function getPlan(T) {
    const p = S.get('mealPlan', null);
    if (p && p.meals && p.picks && p.target && JSON.stringify(p.target) === JSON.stringify(tkey(T))) return p;
    const n = makePlan(p && p.seed ? p.seed : Math.floor(Math.random() * 1e6) + 1, T); S.set('mealPlan', n); return n;
  }

  function openPlan() {
    const T = FP.me.targets(), d = cur; let plan = getPlan(T); const body = h('div.col.di-planbody');
    const set = (p) => { plan = p; S.set('mealPlan', p); draw(); };
    const clean = (items) => items.map(({ slot, ...i }) => ({ ...i, id: FP.uid() }));
    function swap(mi, si) { const picks = plan.picks.map((x) => x.slice()); picks[mi][si] = (picks[mi][si] + 1) % TPL[mi].slots[si].length; const r = solve(picks, T); set({ ...plan, picks, meals: r.meals, total: r.total, cost: r.cost, ok: DONE(r.total, T) }); }
    function draw() {
      const t = plan.total;
      body.replaceChildren(
        h('div.row.between', h('div.big.num', nf(t.kcal), h('span.unit', '/ ' + nf(T.kcal) + ' kcal')), h('span.tag' + (plan.ok ? '.ok' : '.warn'), plan.ok ? 'Na meta' : 'Aproximado')),
        h('div.grid3', MACROS.map(([k, l]) => h('div.di-stat', h('span.mid.num', nf(t[k]), h('span.unit', '/ ' + nf(T[k]))), h('span.small', { style: { color: 'var(--' + k + ')' } }, l)))),
        ...plan.meals.map((m, mi) => h('section.di-planmeal',
          h('div.row', h('b.grow', m.name), h('span.num.muted', nf(sum(m.items).kcal)), iconBtn('plus', 'Adicionar ' + m.name, () => { editDay(d, (x) => mergeMeals(x, [{ ...m, items: clean(m.items) }])); toast(m.name + ' adicionado'); }, '.di-plus')),
          h('div.list', m.items.map((i) => h('div.item', h('span.grow', h('span.ellip.di-block', i.name), h('span.small.muted', qty(findFood(i.foodId), i.g))), h('span.num.muted', nf(i.kcal)), TPL[mi].slots[i.slot].length > 1 ? iconBtn('swap', 'Trocar ' + i.name, () => swap(mi, i.slot)) : h('span.di-gap')))))));
    }
    const s = sheet({ title: 'Cardápio', full: true, body, foot: [
      h('button.btn.grow', { onclick: () => { set(makePlan((plan.seed % 1e6) + 7, T)); s.body.scrollTop = 0; } }, icon('refresh'), 'Outro'),
      h('button.btn.primary.grow', { onclick: async () => {
        if (hasFood(d) && !(await FP.ui.confirm('Substituir o dia?', 'Substituir'))) return;
        s.close(); editDay(d, (x) => { x.meals.forEach((m) => (m.items = [])); mergeMeals(x, plan.meals.map((m) => ({ ...m, items: clean(m.items) }))); }); toast('Cardápio aplicado');
      } }, 'Usar ' + D.fmt(d, 'rel').toLowerCase())] });
    draw();
  }

  FP.dieta = { openAdd, addWater, openCalc, openPlan, _plan: { makePlan, DONE } };
})();
