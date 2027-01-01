/* Fibra — núcleo: store, datas, cálculos, UI, navegação. Sem dependências. */
(function () {
  'use strict';
  const FP = (window.FP = { views: {}, data: {}, icons: {} });
  const PFX = 'fibra:';

  /* ---------- datas ---------- */
  const pad = (n) => String(n).padStart(2, '0');
  const iso = (d) => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  const parse = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
  const WD = ['seg', 'ter', 'qua', 'qui', 'sex', 'sáb', 'dom'];
  const WDL = ['Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado', 'Domingo'];
  const MO = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
  FP.date = {
    iso, parse, WD, WDL, MO,
    today: () => iso(new Date()),
    add: (s, n) => { const d = parse(s); d.setDate(d.getDate() + n); return iso(d); },
    diff: (a, b) => Math.round((parse(a) - parse(b)) / 864e5), // a - b em dias
    wd: (s) => (parse(s).getDay() + 6) % 7, // 0 = segunda
    weekStart: (s) => FP.date.add(s, -FP.date.wd(s)),
    /* 'short' → "qui, 1 jan" · 'day' → "1 jan" · 'rel' → "Hoje"/"Ontem"/short */
    fmt: (s, kind) => {
      const d = parse(s), day = d.getDate() + ' ' + MO[d.getMonth()];
      if (kind === 'day') return day;
      if (kind === 'rel') {
        const k = FP.date.diff(s, FP.date.today());
        if (k === 0) return 'Hoje'; if (k === -1) return 'Ontem'; if (k === 1) return 'Amanhã';
      }
      return WD[FP.date.wd(s)] + ', ' + day;
    },
  };

  /* ---------- store (localStorage, por perfil) ---------- */
  const raw = {
    get(k, fb) { try { const v = localStorage.getItem(PFX + k); return v == null ? fb : JSON.parse(v); } catch (e) { return fb; } },
    set(k, v) { if (v === undefined || v === null) localStorage.removeItem(PFX + k); else localStorage.setItem(PFX + k, JSON.stringify(v)); },
  };
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  FP.uid = uid;
  FP.store = {
    profiles: () => raw.get('profiles', []),            // [{id,name}]
    activeId: () => raw.get('active', null),
    active: () => FP.store.profiles().find((p) => p.id === FP.store.activeId()) || null,
    setActive(id) { raw.set('active', id); },
    addProfile(name) { const p = { id: uid(), name }; raw.set('profiles', FP.store.profiles().concat(p)); raw.set('active', p.id); return p; },
    renameProfile(id, name) { raw.set('profiles', FP.store.profiles().map((p) => (p.id === id ? { ...p, name } : p))); },
    removeProfile(id) {
      Object.keys(localStorage).filter((k) => k.startsWith(PFX + 'p:' + id + ':')).forEach((k) => localStorage.removeItem(k));
      const rest = FP.store.profiles().filter((p) => p.id !== id); raw.set('profiles', rest);
      if (FP.store.activeId() === id) raw.set('active', rest[0] ? rest[0].id : null);
    },
    /* dados do perfil ativo */
    get: (key, fb) => raw.get('p:' + FP.store.activeId() + ':' + key, fb),
    set: (key, v) => raw.set('p:' + FP.store.activeId() + ':' + key, v),
    /* lê dado de outro perfil (ex.: comparar o casal) */
    getFor: (id, key, fb) => raw.get('p:' + id + ':' + key, fb),
    /* chaves do perfil ativo que começam com prefixo, ex. keys('food:') → ['food:2027-01-01', ...] */
    keys(prefix) {
      const base = PFX + 'p:' + FP.store.activeId() + ':';
      return Object.keys(localStorage).filter((k) => k.startsWith(base + (prefix || ''))).map((k) => k.slice(base.length)).sort();
    },
    getShared: (key, fb) => raw.get('s:' + key, fb),
    setShared: (key, v) => raw.set('s:' + key, v),
    exportAll() { const o = {}; Object.keys(localStorage).filter((k) => k.startsWith(PFX)).forEach((k) => (o[k] = localStorage.getItem(k))); return JSON.stringify({ app: 'fibra', v: 1, at: new Date().toISOString(), data: o }); },
    importAll(json) {
      const o = typeof json === 'string' ? JSON.parse(json) : json;
      if (!o || o.app !== 'fibra' || !o.data) throw new Error('Arquivo inválido');
      Object.keys(localStorage).filter((k) => k.startsWith(PFX)).forEach((k) => localStorage.removeItem(k));
      Object.keys(o.data).forEach((k) => localStorage.setItem(k, o.data[k]));
    },
  };

  /* ---------- cálculos ---------- */
  const round = (n, step) => Math.round(n / (step || 1)) * (step || 1);
  FP.calc = {
    round,
    age: (birth) => { if (!birth) return 30; const b = parse(birth), n = new Date(); let a = n.getFullYear() - b.getFullYear(); if (n < new Date(n.getFullYear(), b.getMonth(), b.getDate())) a--; return a; },
    /* Mifflin-St Jeor */
    bmr: (p, kg) => 10 * kg + 6.25 * p.height - 5 * FP.calc.age(p.birth) + (p.sex === 'f' ? -161 : 5),
    tdee: (p, kg) => FP.calc.bmr(p, kg) * (p.activity || 1.4),
    bmi: (p, kg) => kg / Math.pow(p.height / 100, 2),
    /* Marinha dos EUA; medidas em cm. Retorna % ou null */
    navyBf(p, m) {
      if (!m || !m.waist || !m.neck || !p.height) return null;
      const L = Math.log10;
      let v;
      if (p.sex === 'f') { if (!m.hip) return null; v = 495 / (1.29579 - 0.35004 * L(m.waist + m.hip - m.neck) + 0.221 * L(p.height)) - 450; }
      else v = 495 / (1.0324 - 0.19077 * L(m.waist - m.neck) + 0.15456 * L(p.height)) - 450;
      return isFinite(v) && v > 2 && v < 70 ? Math.round(v * 10) / 10 : null;
    },
    /* Epley */
    e1rm: (kg, reps) => (reps <= 1 ? kg : kg * (1 + reps / 30)),
    GOALS: { cut: { name: 'Perder gordura', adj: -0.2, prot: 2.2 }, recomp: { name: 'Recomposição', adj: -0.1, prot: 2.2 }, bulk: { name: 'Ganhar massa', adj: 0.1, prot: 1.8 } },
    /* metas diárias a partir do perfil e peso. → {kcal,p,c,f,water,fiber,tdee,bmr} */
    targets(p, kg) {
      const g = FP.calc.GOALS[p.goal] || FP.calc.GOALS.recomp;
      const bmr = FP.calc.bmr(p, kg), tdee = FP.calc.tdee(p, kg);
      let kcal = Math.max(tdee * (1 + g.adj), bmr * 1.05, p.sex === 'f' ? 1200 : 1500);
      kcal = round(kcal, 10);
      const prot = round(g.prot * kg, 5);
      const fat = round(Math.max(0.8 * kg, (kcal * 0.25) / 9), 5);
      const carb = Math.max(round((kcal - prot * 4 - fat * 9) / 4, 5), 50);
      return { kcal, p: prot, c: carb, f: fat, water: round(kg * 35, 50), fiber: round((kcal / 1000) * 14), tdee: Math.round(tdee), bmr: Math.round(bmr) };
    },
    /* média móvel exponencial do peso: [{d,kg}] → [{d,kg,trend}] */
    trend(weights, alpha) {
      const a = alpha || 0.25; let t = null;
      return weights.map((w) => { t = t == null ? w.kg : t + a * (w.kg - t); return { d: w.d, kg: w.kg, trend: Math.round(t * 100) / 100 }; });
    },
    macroKcal: (m) => (m.p || 0) * 4 + (m.c || 0) * 4 + (m.f || 0) * 9,
  };

  /* helpers de domínio usados por várias telas */
  FP.me = {
    profile: () => FP.store.get('profile', null),
    weights: () => FP.store.get('weights', []),
    weight() { const w = FP.me.weights(); return w.length ? w[w.length - 1].kg : null; },
    logWeight(kg, d) { d = d || FP.date.today(); const w = FP.me.weights().filter((x) => x.d !== d).concat({ d, kg }).sort((a, b) => (a.d < b.d ? -1 : 1)); FP.store.set('weights', w); },
    /* metas em uso: personalizadas (targets.custom) ou calculadas */
    targets() {
      const t = FP.store.get('targets', null); if (t && t.custom) return t;
      const p = FP.me.profile(), kg = FP.me.weight(); if (!p || !kg) return t || { kcal: 2000, p: 140, c: 200, f: 65, water: 2500, fiber: 28 };
      return FP.calc.targets(p, kg);
    },
    food: (d) => FP.store.get('food:' + (d || FP.date.today()), null) || { meals: [], water: 0 },
    /* soma do dia → {kcal,p,c,f} */
    foodTotals(d) {
      const t = { kcal: 0, p: 0, c: 0, f: 0 };
      FP.me.food(d).meals.forEach((m) => (m.items || []).forEach((i) => { t.kcal += i.kcal || 0; t.p += i.p || 0; t.c += i.c || 0; t.f += i.f || 0; }));
      return t;
    },
  };

  /* ---------- ícones (traço 24x24) ---------- */
  Object.assign(FP.icons, {
    home: '<path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
    dumbbell: '<path d="M6.5 6.5v11M17.5 6.5v11M3 9.5v5M21 9.5v5M6.5 12h11"/>',
    food: '<path d="M7 3v8M4.5 3v5a2.5 2.5 0 0 0 5 0V3M7 11v10M17 3c-2 1.5-3 4-3 7h3zM17 10v11"/>',
    chart: '<path d="M4 19h16M5 15l4-5 4 3 6-8"/>',
    calendar: '<rect x="3.5" y="5" width="17" height="15" rx="3"/><path d="M8 3v4M16 3v4M3.5 10h17"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 3.5-6.5 8-6.5s8 2.5 8 6.5"/>',
    plus: '<path d="M12 5v14M5 12h14"/>', minus: '<path d="M5 12h14"/>',
    x: '<path d="M6 6l12 12M18 6 6 18"/>', check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
    left: '<path d="m14.5 5-7 7 7 7"/>', right: '<path d="m9.5 5 7 7-7 7"/>', down: '<path d="m5 9.5 7 7 7-7"/>',
    more: '<circle cx="5" cy="12" r="1.3"/><circle cx="12" cy="12" r="1.3"/><circle cx="19" cy="12" r="1.3"/>',
    search: '<circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/>',
    trash: '<path d="M4 7h16M9 7V4h6v3M6.5 7l1 13h9l1-13"/>',
    edit: '<path d="M4 20h4L19 9l-4-4L4 16zM13.5 6.5l4 4"/>',
    water: '<path d="M12 3s6.5 6.6 6.5 11.5a6.5 6.5 0 0 1-13 0C5.5 9.6 12 3 12 3z"/>',
    flame: '<path d="M12 3c1 4 5 5.500 5 10.500a5 5 0 0 1-10 0c0-2 1-3.500 2-4.500.500 2 1.500 2.500 2 2.500C11 9 10.500 6 12 3z"/>',
    scale: '<rect x="3.500" y="4" width="17" height="16" rx="4"/><path d="M8 9a5.500 5.500 0 0 1 8 0l-3 3.500h-2z"/>',
    timer: '<circle cx="12" cy="13.500" r="7.500"/><path d="M12 9.500v4l2.500 2M9.500 3h5"/>',
    play: '<path d="M7 4.500v15l12-7.500z"/>', swap: '<path d="M4 8h14l-3.500-3.500M20 16H6l3.500 3.500"/>',
    trophy: '<path d="M7 4h10v5a5 5 0 0 1-10 0zM7 6H4c0 3 1.500 4.500 3.500 4.500M17 6h3c0 3-1.500 4.500-3.500 4.500M12 14v4M8.500 20h7"/>',
    ruler: '<path d="m3 16 13-13 5 5L8 21zM7.500 11.500l2 2M10.500 8.500l2 2M13.500 5.500l2 2"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2.500v2M12 19.500v2M2.500 12h2M19.500 12h2M5.300 5.300l1.400 1.400M17.300 17.300l1.400 1.400M5.300 18.700l1.400-1.400M17.300 6.700l1.400-1.400"/>',
    moon: '<path d="M20 14.500A8 8 0 0 1 9.500 4a8 8 0 1 0 10.500 10.500z"/>',
    download: '<path d="M12 4v11M7.500 11l4.500 4.500 4.500-4.500M5 20h14"/>', upload: '<path d="M12 16V5M7.500 9 12 4.500 16.500 9M5 20h14"/>',
    info: '<circle cx="12" cy="12" r="8.500"/><path d="M12 11v5.500M12 7.700v.100"/>',
    copy: '<rect x="8" y="8" width="12" height="12" rx="2.500"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/>',
    target: '<circle cx="12" cy="12" r="8.500"/><circle cx="12" cy="12" r="4.500"/><circle cx="12" cy="12" r="1"/>',
    bolt: '<path d="M13 3 5 13.500h6L10.500 21 19 10h-6z"/>', heart: '<path d="M12 20s-7.500-4.600-7.500-10A4.300 4.300 0 0 1 12 7.500 4.300 4.300 0 0 1 19.500 10c0 5.400-7.500 10-7.500 10z"/>',
    list: '<path d="M8.500 6.500H20M8.500 12H20M8.500 17.500H20M4.500 6.500h.100M4.500 12h.100M4.500 17.500h.100"/>',
    users: '<circle cx="9" cy="8.500" r="3.500"/><path d="M2.500 20c0-3.500 2.800-5.500 6.500-5.500s6.500 2 6.500 5.500M16 5.200a3.500 3.500 0 0 1 0 6.600M18 14.800c2.200.600 3.500 2.300 3.500 5.200"/>',
    cart: '<path d="M3 4h2.500l2.200 11h10.500l2-8H7"/><circle cx="9" cy="19" r="1.500"/><circle cx="17" cy="19" r="1.500"/>',
  });

  /* ---------- UI ---------- */
  const SVGNS = 'http://www.w3.org/2000/svg';
  /* h('div.card.tap#id', {onclick, style, ...attrs}, ...filhos) — filhos: nós, strings, números, arrays, null */
  function h(sel, attrs, ...kids) {
    const parts = sel.split(/(?=[.#])/); const el = document.createElement(parts[0] || 'div');
    parts.slice(1).forEach((p) => (p[0] === '.' ? el.classList.add(p.slice(1)) : (el.id = p.slice(1))));
    if (attrs && (typeof attrs !== 'object' || attrs.nodeType || Array.isArray(attrs))) { kids.unshift(attrs); attrs = null; }
    if (attrs) for (const k in attrs) {
      const v = attrs[k]; if (v == null || v === false) continue;
      if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2), v);
      else if (k === 'style' && typeof v === 'object') Object.assign(el.style, v);
      else if (k === 'class') v.split(' ').filter(Boolean).forEach((c) => el.classList.add(c));
      else if (k === 'html') el.innerHTML = v;
      else if (k in el && k !== 'list' && typeof v !== 'string') el[k] = v;
      else el.setAttribute(k, v === true ? '' : v);
    }
    const add = (c) => { if (c == null || c === false) return; if (Array.isArray(c)) c.forEach(add); else el.append(c.nodeType ? c : String(c)); };
    kids.forEach(add); return el;
  }
  function svg(html, attrs) {
    const el = document.createElementNS(SVGNS, 'svg'); for (const k in attrs) el.setAttribute(k, attrs[k]); el.innerHTML = html; return el;
  }
  const icon = (name, size) => svg(FP.icons[name] || '', { viewBox: '0 0 24 24', width: size || 20, height: size || 20, fill: 'none', stroke: 'currentColor', 'stroke-width': 1.9, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'aria-hidden': 'true' });
  const nf = (n, dec) => (n == null || isNaN(n) ? '–' : Number(n).toLocaleString('pt-BR', { minimumFractionDigits: dec || 0, maximumFractionDigits: dec || 0 }));

  FP.ui = {
    h, svg, icon, nf,
    /* número decimal aceitando vírgula */
    num: (v) => { const n = parseFloat(String(v).replace(',', '.')); return isNaN(n) ? null : n; },
    toast(msg) { document.querySelectorAll('.toast').forEach((t) => t.remove()); const t = h('div.toast', msg); document.body.append(t); setTimeout(() => t.remove(), 2200); },
    /* sheet({title, body: nó|[nós], full, onClose}) → {el, body, close()} */
    sheet(o) {
      const body = h('div.sheet-body', o.body);
      const onKey = (e) => { if (e.key === 'Escape' && scrim === [...document.querySelectorAll('.scrim')].pop()) close(); };
      const close = () => { if (!scrim.isConnected) return; document.removeEventListener('keydown', onKey); scrim.remove(); if (o.onClose) o.onClose(); };
      const sh = h('div.sheet' + (o.full ? '.full' : ''), h('div.sheet-head', h('h2', o.title || ''), h('button.icon-btn', { onclick: close, 'aria-label': 'Fechar' }, icon('x'))), body);
      const scrim = h('div.scrim', { onclick: (e) => { if (e.target === scrim) close(); } }, sh);
      document.addEventListener('keydown', onKey); document.body.append(scrim); return { el: sh, body, close };
    },
    /* confirm('Apagar?', 'Apagar') → Promise<boolean> */
    confirm(text, okLabel) {
      return new Promise((res) => {
        let done = false; const fin = (v) => { if (!done) { done = true; res(v); s.close(); } };
        const s = FP.ui.sheet({ title: text, onClose: () => fin(false), body: h('div.row', h('button.btn.grow', { onclick: () => fin(false) }, 'Cancelar'), h('button.btn.primary.grow', { onclick: () => fin(true) }, okLabel || 'Confirmar')) });
      });
    },
    /* seg([{v,l}], valor, onChange) */
    seg(opts, value, onChange) {
      const el = h('div.seg'); opts.forEach((o) => el.append(h('button' + (o.v === value ? '.on' : ''), { type: 'button', onclick: (e) => { el.querySelectorAll('button').forEach((b) => b.classList.remove('on')); e.currentTarget.classList.add('on'); onChange(o.v); } }, o.l)));
      return el;
    },
    field: (label, input) => h('label.field', h('span', label), input),
    bar: (pct, color) => h('div.bar', h('i', { style: { width: Math.max(0, Math.min(100, pct)) + '%', background: color || '' } })),
    /* anel de progresso. ring({value,max,size,stroke,color,center: nó|string}) */
    ring(o) {
      const size = o.size || 120, sw = o.stroke || 10, r = (size - sw) / 2, c = 2 * Math.PI * r, pct = Math.max(0, Math.min(1, o.max ? o.value / o.max : 0));
      const s = svg('<circle cx="' + size / 2 + '" cy="' + size / 2 + '" r="' + r + '" fill="none" stroke="var(--surface2)" stroke-width="' + sw + '"/><circle cx="' + size / 2 + '" cy="' + size / 2 + '" r="' + r + '" fill="none" stroke="' + (o.color || 'var(--accent)') + '" stroke-width="' + sw + '" stroke-linecap="round" stroke-dasharray="' + c * pct + ' ' + c + '"' + (pct <= 0 ? ' opacity="0"' : '') + ' transform="rotate(-90 ' + size / 2 + ' ' + size / 2 + ')"/>', { width: size, height: size, viewBox: '0 0 ' + size + ' ' + size });
      return h('div', { style: { position: 'relative', width: size + 'px', height: size + 'px', flex: 'none' } }, s, h('div', { style: { position: 'absolute', inset: 0, display: 'grid', placeItems: 'center', textAlign: 'center' } }, h('div', o.center)));
    },
    /* gráfico de linha responsivo.
       lineChart({series:[{points:[{x:'YYYY-MM-DD'|número, y}], color, dashed, dots, area}], height, yFmt, min, max}) */
    lineChart(o) {
      const W = 600, H = o.height || 180, L = 34, R = 8, T = 10, B = 20;
      const all = [].concat(...o.series.map((s) => s.points)); if (!all.length) return h('div.empty', icon('chart'), 'Sem dados ainda');
      const xv = (p) => (typeof p.x === 'string' ? parse(p.x).getTime() / 864e5 : p.x);
      let x0 = Math.min(...all.map(xv)), x1 = Math.max(...all.map(xv)), y0 = o.min != null ? o.min : Math.min(...all.map((p) => p.y)), y1 = o.max != null ? o.max : Math.max(...all.map((p) => p.y));
      if (x1 === x0) { x0 -= 1; x1 += 1; } const padY = (y1 - y0) * 0.12 || 1; if (o.min == null) y0 -= padY; if (o.max == null) y1 += padY;
      const X = (p) => L + ((xv(p) - x0) / (x1 - x0)) * (W - L - R), Y = (p) => T + (1 - (p.y - y0) / (y1 - y0)) * (H - T - B);
      const yf = o.yFmt || ((v) => nf(v, y1 - y0 < 8 ? 1 : 0)); let out = '';
      for (let i = 0; i <= 3; i++) { const yv = y0 + ((y1 - y0) * i) / 3, y = T + (1 - i / 3) * (H - T - B); out += '<line class="gridl" x1="' + L + '" x2="' + (W - R) + '" y1="' + y + '" y2="' + y + '"/><text x="' + (L - 6) + '" y="' + (y + 3) + '" text-anchor="end">' + yf(yv) + '</text>'; }
      if (typeof all[0].x === 'string') { const f = (t) => { const d = new Date(t * 864e5); return d.getDate() + ' ' + MO[d.getMonth()]; }; out += '<text x="' + L + '" y="' + (H - 4) + '">' + f(x0) + '</text><text x="' + (W - R) + '" y="' + (H - 4) + '" text-anchor="end">' + f(x1) + '</text>'; }
      o.series.forEach((s) => {
        if (!s.points.length) return; const col = s.color || 'var(--accent)'; const d = s.points.map((p, i) => (i ? 'L' : 'M') + X(p).toFixed(1) + ' ' + Y(p).toFixed(1)).join(' ');
        if (s.area) out += '<path d="' + d + ' L' + X(s.points[s.points.length - 1]).toFixed(1) + ' ' + (H - B) + ' L' + X(s.points[0]).toFixed(1) + ' ' + (H - B) + 'Z" fill="' + col + '" opacity=".1"/>';
        if (!s.hideLine) out += '<path d="' + d + '" fill="none" stroke="' + col + '" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"' + (s.dashed ? ' stroke-dasharray="5 6"' : '') + ' vector-effect="non-scaling-stroke"/>';
        if (s.dots) s.points.forEach((p) => (out += '<circle cx="' + X(p).toFixed(1) + '" cy="' + Y(p).toFixed(1) + '" r="3" fill="' + col + '" opacity="' + (s.hideLine ? 0.45 : 1) + '"/>'));
      });
      return svg(out, { class: 'chart', viewBox: '0 0 ' + W + ' ' + H, width: '100%', style: 'height:auto;overflow:visible' });
    },
    /* barras verticais simples. barChart({bars:[{label, value, color, on}], height, max}) */
    barChart(o) {
      const max = o.max || Math.max(1, ...o.bars.map((b) => b.value)), H = o.height || 90;
      return h('div', { style: { display: 'flex', alignItems: 'flex-end', gap: '6px', height: H + 18 + 'px' } }, o.bars.map((b) => h('div', { style: { flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '5px', height: '100%', justifyContent: 'flex-end' } }, h('div', { style: { width: '100%', maxWidth: '26px', height: Math.max(3, (b.value / max) * H) + 'px', borderRadius: '7px', background: b.color || (b.on ? 'var(--accent)' : 'var(--surface2)') } }), h('span.small.muted', { style: { fontSize: '10.5px' } }, b.label))));
    },
  };

  /* ---------- app / navegação ---------- */
  const TABS = ['hoje', 'treino', 'dieta', 'progresso', 'plano'];
  let current = null;
  FP.app = {
    TABS,
    start() {
      const th = FP.store.getShared('theme', 'dark'); document.documentElement.dataset.theme = th;
      window.addEventListener('hashchange', () => FP.app.refresh());
      if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(() => {});
      FP.app.refresh();
    },
    setTheme(t) { FP.store.setShared('theme', t); document.documentElement.dataset.theme = t; const m = document.querySelector('meta[name=theme-color]'); if (m) m.content = t === 'light' ? '#f4f5f2' : '#0d0e10'; },
    go(name) { if (location.hash === '#/' + name) FP.app.refresh(); else location.hash = '#/' + name; },
    route: () => (location.hash.replace(/^#\//, '').split('?')[0] || 'hoje'),
    /* redesenha a tela atual (mantém a rolagem). Chame depois de gravar dados. */
    refresh() {
      const root = document.getElementById('app'), y = window.scrollY;
      const prof = FP.store.active();
      if (!prof || !FP.me.profile()) { // sem perfil → cadastro inicial
        root.replaceChildren(); current = null;
        if (FP.onboarding) FP.onboarding.start(root, () => FP.app.go('hoje')); else root.append(h('div.empty', 'Cadastro indisponível'));
        return;
      }
      let name = FP.app.route(); if (!FP.views[name]) name = 'hoje';
      const v = FP.views[name]; const same = current === name; current = name;
      const view = h('main.view');
      const top = h('header.top', h('h1', typeof v.title === 'function' ? v.title() : v.title), h('button.avatar', { onclick: () => FP.app.go('perfil'), 'aria-label': 'Perfil' }, (prof.name || '?').slice(0, 1).toUpperCase()));
      const nav = h('nav.nav', TABS.filter((t) => FP.views[t]).map((t) => h('a' + (t === name ? '.on' : ''), { href: '#/' + t }, icon(FP.views[t].icon), FP.views[t].short || FP.views[t].title)));
      root.replaceChildren(h('div.shell', top, view, nav));
      try { v.render(view, { top }); } catch (e) { console.error(e); view.append(h('div.empty', icon('info'), 'Algo deu errado nesta tela', h('span.small', String(e.message || e)))); }
      window.scrollTo(0, same ? y : 0);
    },
  };
})();
