/* Fibra — perfil e cadastro inicial. */
(function () {
  'use strict';
  const { h, icon, svg, nf, num, toast, sheet, confirm } = FP.ui;

  Object.assign(FP.icons, {
    pfMale: '<circle cx="10" cy="14" r="5.5"/><path d="M14 10l6-6M15 4h5v5"/>',
    pfFemale: '<circle cx="12" cy="9" r="5.5"/><path d="M12 14.500V21M9 18h6"/>',
    pfSeat: '<path d="M7 4v9h9v7M7 13v7M16 13h2"/>',
    pfWalk: '<circle cx="13" cy="4.500" r="1.800"/><path d="M12.500 9l-1 5 3 2.500 1 4.500M11.500 14l-1.500 3.500-2.500 3M12.500 9 9 10.500 8 13.500M12.500 9l2 3 2.500 1"/>',
    pfRun: '<circle cx="15" cy="4.500" r="1.800"/><path d="M13 9l-2.500 4.500 4 2L13.500 21M10.500 13.500 9 17H4.500M13 9 9 8.500 7 11.500M13 9l2.500 3H19"/>',
    pfLoad: '<path d="M14 7.500 5 16.500a2 2 0 0 0 2.800 2.800l9-9M11 4.500c3-1.500 6-1 8 1l1.500 1.500-4 4L15 9.500 13 7.500z"/>',
    pfDown: '<path d="M4 7l6 6 3.500-3.500L20 16M20 11v5h-5"/>', pfUp: '<path d="M4 17l6-6 3.500 3.500L20 8M20 13V8h-5"/>',
    pfSwap: '<path d="M12 4v16M5 9l7-3 7 3M2.500 14 5 9l2.500 5a2.700 2.700 0 0 1-5 0zM16.500 14 19 9l2.500 5a2.700 2.700 0 0 1-5 0z"/>',
  });

  /* ---------- opções compartilhadas entre cadastro e edição ---------- */
  const bars = (n) => () => h('span.pf-bars', [1, 2, 3].map((i) => h('i' + (i <= n ? '.on' : ''), { style: { height: 6 + i * 5 + 'px' } })));
  const OPT = {
    sex: [{ v: 'f', l: 'Feminino', i: 'pfFemale' }, { v: 'm', l: 'Masculino', i: 'pfMale' }],
    goal: [{ v: 'cut', l: 'Perder gordura', s: 'Déficit de 20%', i: 'pfDown' }, { v: 'recomp', l: 'Recomposição', s: 'Perde gordura, ganha músculo', i: 'pfSwap' }, { v: 'bulk', l: 'Ganhar massa', s: 'Superávit de 10%', i: 'pfUp' }],
    activity: [{ v: 1.2, l: 'Parado', s: 'Sentado quase o dia todo', i: 'pfSeat' }, { v: 1.375, l: 'Leve', s: 'Caminha um pouco', i: 'pfWalk' }, { v: 1.55, l: 'Ativo', s: 'Anda ou fica em pé bastante', i: 'pfRun' }, { v: 1.725, l: 'Intenso', s: 'Trabalho físico pesado', i: 'pfLoad' }],
    level: [{ v: 'ini', l: 'Iniciante', s: 'Até 6 meses', n: bars(1) }, { v: 'int', l: 'Intermediário', s: '6 meses a 2 anos', n: bars(2) }, { v: 'avn', l: 'Avançado', s: 'Mais de 2 anos', n: bars(3) }],
    place: [{ v: 'gym', l: 'Academia', i: 'dumbbell' }, { v: 'home', l: 'Casa', i: 'home' }],
    days: [2, 3, 4, 5, 6].map((v) => ({ v, l: String(v) })),
  };
  const lab = (k, v) => (OPT[k].find((o) => o.v === v) || { l: '–' }).l;

  function optList(opts, value, onPick, cls) {
    const box = h('div.pf-opts' + (cls || ''), { role: 'radiogroup' });
    opts.forEach((o) => box.append(h('button.pf-opt' + (o.v === value ? '.on' : ''), {
      type: 'button', role: 'radio', 'aria-checked': String(o.v === value),
      onclick: (e) => {
        box.querySelectorAll('.pf-opt').forEach((b) => { b.classList.remove('on'); b.setAttribute('aria-checked', 'false'); });
        e.currentTarget.classList.add('on'); e.currentTarget.setAttribute('aria-checked', 'true'); onPick(o.v);
      },
    }, o.i || o.n ? h('span.pf-ic', o.n ? o.n() : icon(o.i, 24)) : null, h('span.pf-tx', h('b', o.l), o.s ? h('small', o.s) : null))));
    return box;
  }

  /* ---------- campos ---------- */
  const brDate = (iso) => (iso ? iso.split('-').reverse().join('/') : '');
  function parseBirth(s) {
    const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(s); if (!m) return null;
    const d = new Date(+m[3], +m[2] - 1, +m[1]); if (d.getDate() !== +m[1] || d.getMonth() !== +m[2] - 1) return null;
    const iso = FP.date.iso(d); const a = FP.calc.age(iso); return a >= 14 && a <= 100 ? iso : null;
  }
  const birthInput = (v) => h('input.input', {
    inputmode: 'numeric', placeholder: 'dd/mm/aaaa', maxlength: '10', autocomplete: 'off', value: brDate(v), 'aria-label': 'Nascimento',
    oninput: (e) => { const n = e.target.value.replace(/\D/g, '').slice(0, 8); e.target.value = [n.slice(0, 2), n.slice(2, 4), n.slice(4)].filter(Boolean).join('/'); },
  });
  const rng = (lo, hi) => (s) => { const n = num(s); return n != null && n >= lo && n <= hi ? Math.round(n * 10) / 10 : null; };
  const parseHeight = (s) => { let n = num(s); if (n != null && n < 3) n *= 100; return n >= 120 && n <= 230 ? Math.round(n) : null; };
  const parseKg = rng(30, 300);
  const numInput = (v, label) => h('input.input', { inputmode: 'decimal', autocomplete: 'off', 'aria-label': label, value: v == null ? '' : String(v).replace('.', ',') });
  const bigNum = (inp, unit) => { inp.className = 'pf-bignum'; return h('label.pf-numwrap', inp, h('span', unit)); };
  /* aviso se o peso-alvo não combina com o objetivo ou sai da faixa saudável */
  function goalWarn(g, kg, goal, height) {
    if (!g) return '';
    if (height && g / Math.pow(height / 100, 2) < 18.5) return 'Abaixo da faixa saudável para sua altura';
    if (kg && goal === 'cut' && g >= kg) return 'Maior que o peso atual';
    if (kg && goal === 'bulk' && g <= kg) return 'Menor que o peso atual';
    return '';
  }

  /* ---------- biotipo ---------- */
  const wrist = (k) => svg('<circle cx="40" cy="36" r="17" fill="currentColor" opacity=".16"/>' + {
    a: '<path d="M44 12.500A24 24 0 1 0 57 19"/><path d="M44 12.500c6-1 12 2 17 7"/>', b: '<circle cx="40" cy="36" r="24"/><path d="M40 8v8"/>', c: '<path d="M30 14.200A24 24 0 1 0 50 14.200"/>',
  }[k], { viewBox: '10 4 60 60', width: 58, height: 58, fill: 'none', stroke: 'currentColor', 'stroke-width': 4, 'stroke-linecap': 'round' });
  const body = (k) => svg('<circle cx="30" cy="10" r="7"/>' + {
    a: '<path d="M23 21h14q3 0 3 4l-1 17-2 1v31h-5V50h-4v24h-5V43l-2-1-1-17q0-4 3-4z"/>',
    b: '<path d="M18 21h24q5 0 5 5l-2 15-4 1-2-8-1 10 1 30h-6l-3-25-3 25h-6l1-30-1-10-2 8-4-1-2-15q0-5 5-5z"/>',
    c: '<path d="M20 21h20q6 0 7 7l2 14-4 1-2-7q3 8 0 15l-4 23h-7l-2-20-2 20h-7l-4-23q-3-7 0-15l-2 7-4-1 2-14q1-7 7-7z"/>',
  }[k], { viewBox: '8 0 44 78', width: 50, height: 84, fill: 'currentColor' });
  const lvl = (n) => () => bars(n)();
  const QUIZ = [
    { t: 'Abrace o pulso', s: 'com o polegar e o dedo médio', o: [{ v: 'ecto', l: 'Sobrepõem', n: () => wrist('a') }, { v: 'meso', l: 'Encostam', n: () => wrist('b') }, { v: 'endo', l: 'Não fecham', n: () => wrist('c') }] },
    { t: 'Seu formato', s: 'natural, sem treino', o: [{ v: 'ecto', l: 'Esguio', n: () => body('a') }, { v: 'meso', l: 'Atlético', n: () => body('b') }, { v: 'endo', l: 'Largo', n: () => body('c') }] },
    { t: 'Ganhar peso é', o: [{ v: 'ecto', l: 'Difícil', n: lvl(1) }, { v: 'meso', l: 'Normal', n: lvl(2) }, { v: 'endo', l: 'Fácil', n: lvl(3) }] },
    { t: 'Ganhar músculo é', o: [{ v: 'ecto', l: 'Lento', i: 'timer' }, { v: 'meso', l: 'Rápido', i: 'bolt' }, { v: 'endo', l: 'Vem com gordura', i: 'scale' }] },
    { t: 'Perder gordura é', o: [{ v: 'ecto', l: 'Fácil', n: lvl(1) }, { v: 'meso', l: 'Normal', n: lvl(2) }, { v: 'endo', l: 'Difícil', n: lvl(3) }] },
  ];
  const SOMA = {
    ecto: { n: 'Ectomorfo', pre: 'Ecto', d: 'Magro, demora a ganhar peso', tips: [['dumbbell', 'Poucos exercícios, carga pesada'], ['food', 'Mais carbo e uma refeição extra'], ['timer', 'Cardio curto, 2× por semana']] },
    meso: { n: 'Mesomorfo', pre: 'Meso', d: 'Forte, responde rápido ao treino', tips: [['dumbbell', 'Suba carga ou repetições toda semana'], ['food', 'Proteína em todas as refeições'], ['target', 'Ajuste a dieta pelo peso, não pelo espelho']] },
    endo: { n: 'Endomorfo', pre: 'Endo', d: 'Largo, guarda gordura fácil', tips: [['dumbbell', 'Musculação e 8 mil passos por dia'], ['food', 'Comece o prato por proteína e fibra'], ['water', 'Evite calorias líquidas']] },
  };
  const KEYS = ['ecto', 'meso', 'endo'];
  function scoreSoma(ans) {
    const c = { ecto: 0, meso: 0, endo: 0 }; ans.forEach((a) => c[a]++);
    const mix = {}; KEYS.forEach((k) => (mix[k] = Math.round((c[k] / ans.length) * 100)));
    const top = ['meso', 'ecto', 'endo'].sort((a, b) => c[b] - c[a])[0];
    return { somato: top, somatoMix: mix };
  }
  const mixOf = (p) => p.somatoMix || { ecto: 0, meso: 0, endo: 0, [p.somato]: 100 };
  function somaName(p) {
    const m = mixOf(p), sec = KEYS.filter((k) => k !== p.somato).sort((a, b) => m[b] - m[a])[0];
    return m[p.somato] < 60 || m[sec] >= 40 ? SOMA[p.somato].pre + '-' + SOMA[sec].n.toLowerCase() : SOMA[p.somato].n;
  }
  const somaBars = (p) => { const m = mixOf(p); return h('div.pf-mix', KEYS.map((k) => h('div' + (k === p.somato ? '.on' : ''), h('span', SOMA[k].n), FP.ui.bar(m[k]), h('b.num', m[k] + '%')))); };

  /* questionário dentro de um contêiner; chama onDone({somato, somatoMix}) */
  function openQuiz(onDone) {
    const ans = []; const wrap = h('div.col'); const s = sheet({ title: 'Biotipo', body: wrap });
    const draw = () => {
      const q = QUIZ[ans.length];
      wrap.replaceChildren(h('div.pf-qhead', h('b.mid', q.t), h('span.muted.small', q.s || ''), h('span.tag.num', ans.length + 1 + '/' + QUIZ.length)),
        optList(q.o, null, (v) => { ans.push(v); setTimeout(() => { if (ans.length === QUIZ.length) { s.close(); onDone(scoreSoma(ans)); } else draw(); }, 160); }, '.tri'),
        ans.length ? h('button.btn.ghost', { onclick: () => { ans.pop(); draw(); } }, icon('left'), 'Voltar') : null);
    };
    draw();
  }

  /* ---------- treino ---------- */
  const canBuild = () => !!(FP.data.buildProgram && FP.data.defaultSchedule);
  function rebuildProgram(p) {
    if (!canBuild()) return false;
    try {
      const prog = FP.data.buildProgram(p); if (!prog) return false; const sch = FP.data.defaultSchedule(prog);
      FP.store.set('program', prog); FP.store.set('schedule', sch); return true;
    } catch (e) { console.error(e); return false; }
  }

  /* ---------- backup ---------- */
  async function exportFile() {
    const name = 'fibra-' + FP.date.today() + '.json', json = FP.store.exportAll(), type = 'application/json';
    if (navigator.canShare && matchMedia('(pointer:coarse)').matches) {
      const file = new File([json], name, { type });
      if (navigator.canShare({ files: [file] })) { try { await navigator.share({ files: [file] }); return; } catch (e) { if (e.name === 'AbortError') return; } }
    }
    const url = URL.createObjectURL(new Blob([json], { type })); const a = h('a', { href: url, download: name });
    document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 5000); toast('Backup salvo');
  }
  function readBackup(txt) {
    const o = JSON.parse(txt); if (!o || o.app !== 'fibra' || !o.data || typeof o.data !== 'object') throw new Error('inválido');
    Object.keys(o.data).forEach((k) => { if (!k.startsWith('fibra:') || typeof o.data[k] !== 'string') throw new Error('inválido'); JSON.parse(o.data[k]); });
    const people = JSON.parse(o.data['fibra:profiles'] || '[]'); if (!Array.isArray(people) || !people.length) throw new Error('vazio');
    return { o, people };
  }
  /* importa só as pessoas escolhidas; quem já está no aparelho e não foi escolhido fica intacto */
  function mergeImport({ o, people }, ids) {
    const cur = JSON.parse(FP.store.exportAll()).data, own = (k, id) => k.startsWith('fibra:p:' + id + ':');
    const mine = FP.store.profiles(), pick = people.filter((p) => ids.includes(p.id)), act = FP.store.activeId();
    const data = {};
    Object.keys(cur).forEach((k) => { if (!ids.some((id) => own(k, id))) data[k] = cur[k]; });
    Object.keys(o.data).forEach((k) => { if (ids.some((id) => own(k, id)) || (k.startsWith('fibra:s:') && !(k in data))) data[k] = o.data[k]; });
    const list = mine.map((p) => pick.find((x) => x.id === p.id) || p).concat(pick.filter((p) => !mine.some((x) => x.id === p.id)));
    data['fibra:profiles'] = JSON.stringify(list);
    data['fibra:active'] = JSON.stringify(list.some((p) => p.id === act) ? act : list[0].id);
    FP.store.importAll({ app: 'fibra', v: 1, data });
  }
  function importFile(after) {
    const inp = h('input', { type: 'file', accept: 'application/json,.json', style: { display: 'none' } });
    inp.addEventListener('change', async () => {
      const f = inp.files[0]; inp.remove(); if (!f) return; let b;
      try { b = readBackup(await f.text()); } catch (e) { toast('Arquivo inválido'); return; }
      const mine = FP.store.profiles(), sel = new Set(b.people.map((p) => p.id));
      const go = h('button.btn.primary.block', { onclick: () => {
        try { mergeImport(b, [...sel]); } catch (e) { toast('Não foi possível importar'); return; }
        s.close(); FP.app.setTheme(FP.store.getShared('theme', 'dark')); toast('Dados importados'); after();
      } }, 'Importar');
      const s = sheet({ title: 'Importar', body: [
        b.o.at ? h('span.muted.small', 'Backup de ' + new Date(b.o.at).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })) : null,
        h('div.list', b.people.map((p) => h('label.item.tap', h('span.avatar', ini(p.name)), h('span.grow', h('b', p.name), h('div.small.muted', mine.some((x) => x.id === p.id) ? 'Substitui os dados deste aparelho' : 'Pessoa nova')),
          h('input.pf-check', { type: 'checkbox', checked: true, onchange: (e) => { e.target.checked ? sel.add(p.id) : sel.delete(p.id); go.disabled = !sel.size; } })))), go] });
    });
    document.body.append(inp); inp.click();
  }
  const ini = (n) => (n || '?').trim().slice(0, 1).toUpperCase();

  /* ================= CADASTRO ================= */
  let draft = null; // sobrevive a um redesenho no primeiro uso
  const ONB = (FP.onboarding = {
    /* start(root, done, {add, onCancel}) */
    start(root, done, opts) {
      const add = !!(opts && opts.onCancel), first = !add && !FP.store.profiles().length;
      let st = (!add && draft) || { i: 0, a: {}, quiz: [] }; if (!add) draft = st;
      const a = st.a; let timer = null;
      const pick = (k, opts2, cls) => (box, ctl) => box.append(optList(opts2, a[k], (v) => { a[k] = v; ctl.auto(); }, cls));
      /* passo numérico/texto: valida ao avançar */
      const typed = (k, mk, parse, err) => (box, ctl) => {
        const { el, inp } = mk(a[k]); box.append(el);
        const sync = () => ctl.ready(!!inp.value.trim()); inp.addEventListener('input', () => { sync(); ctl.err(''); }); sync();
        ctl.leave = () => { const v = parse(inp.value.trim()); if (v == null) { ctl.err(err); inp.focus(); return false; } a[k] = v; return true; };
        ctl.focus = inp;
      };
      const STEPS = [
        { t: add ? 'Quem vai treinar?' : 'Qual é o seu nome?', r: typed('name', (v) => { const inp = h('input.input.pf-name', { placeholder: 'Nome', maxlength: '24', autocomplete: 'off', value: v || '', 'aria-label': 'Nome' }); return { el: inp, inp }; }, (s) => s || null, 'Digite um nome'),
          foot: first ? () => h('button.btn.ghost', { onclick: () => importFile(() => { draft = null; FP.app.refresh(); }) }, icon('upload'), 'Já tenho um backup') : null },
        { t: 'Sexo', r: pick('sex', OPT.sex, '.duo') },
        { t: 'Nascimento', r: typed('birth', (v) => { const inp = birthInput(v); inp.classList.add('pf-name'); return { el: inp, inp }; }, parseBirth, 'Confira a data (14 anos ou mais)') },
        { t: 'Altura', r: typed('height', (v) => { const inp = numInput(v, 'Altura em cm'); inp.placeholder = '170'; return { el: bigNum(inp, 'cm'), inp }; }, parseHeight, 'Entre 120 e 230 cm') },
        { t: 'Peso atual', r: typed('kg', (v) => { const inp = numInput(v, 'Peso em kg'); inp.placeholder = '70'; return { el: bigNum(inp, 'kg'), inp }; }, parseKg, 'Entre 30 e 300 kg') },
        { t: 'Objetivo', r: (box, ctl) => {
          const inp = numInput(a.goalKg, 'Peso-alvo'), warn = h('span.pf-warn'); inp.classList.add('sm'); inp.placeholder = 'opcional';
          const chk = () => { warn.textContent = goalWarn(parseKg(inp.value), a.kg, a.goal, a.height); };
          inp.addEventListener('input', () => { chk(); ctl.err(''); });
          box.append(optList(OPT.goal, a.goal, (v) => { a.goal = v; ctl.ready(true); chk(); }), h('label.pf-line', h('span', 'Peso-alvo'), inp, h('span.muted', 'kg')), warn);
          ctl.ready(!!a.goal); chk();
          ctl.leave = () => { if (!inp.value.trim()) { a.goalKg = null; return true; } const v = parseKg(inp.value); if (v == null) { ctl.err('Entre 30 e 300 kg'); return false; } a.goalKg = v; return true; };
        } },
        { t: 'Seu dia a dia', s: 'fora do treino', r: pick('activity', OPT.activity) },
        { t: 'Experiência', s: 'com musculação', r: pick('level', OPT.level) },
        { t: 'Dias por semana', r: pick('days', OPT.days, '.nums') },
        { t: 'Onde treina?', r: pick('place', OPT.place, '.duo') },
        ...QUIZ.map((q, i) => ({ t: q.t, s: q.s, tag: 'Biotipo ' + (i + 1) + '/' + QUIZ.length,
          r: (box, ctl) => box.append(optList(q.o, st.quiz[i], (v) => { st.quiz[i] = v; ctl.auto(); }, '.tri')),
          foot: (ctl) => h('button.btn.ghost', { onclick: () => { st.quiz = []; st.skip = true; ctl.to(STEPS.length - 1); } }, 'Pular biotipo') })),
        { last: true, r: result },
      ];
      const qStart = STEPS.length - 1 - QUIZ.length;

      const profileOf = () => {
        const s = st.quiz.filter(Boolean).length === QUIZ.length ? scoreSoma(st.quiz) : { somato: null };
        return { sex: a.sex, birth: a.birth, height: a.height, activity: a.activity, goal: a.goal, level: a.level, days: a.days, place: a.place, goalKg: a.goalKg || null, ...s };
      };
      function result(box) {
        const p = profileOf(), t = FP.calc.targets(p, a.kg);
        const mac = (l, v, c) => h('div.pf-mac', h('i', { style: { background: c } }), h('b.mid.num', nf(v), h('span.unit', 'g')), h('span.small.muted', l));
        box.append(h('div.pf-res', h('span.label', a.name + ', sua meta'), h('div.pf-kcal.num', nf(t.kcal), h('span', 'kcal')), h('div.grid3', mac('Proteína', t.p, 'var(--p)'), mac('Carbo', t.c, 'var(--c)'), mac('Gordura', t.f, 'var(--f)'))),
          h('div.card.pf-facts', h('div', icon('water'), h('b.num', nf(t.water / 1000, 1) + ' L')), h('div', icon('calendar'), h('b', a.days + '× semana')), h('div', icon(a.place === 'gym' ? 'dumbbell' : 'home'), h('b', lab('place', a.place)))),
          p.somato ? h('div.card', h('div.row.between', h('b.mid', somaName(p)), h('span.tag', 'Tendência')), somaBars(p)) : null);
      }
      let busy = false;
      function finish() {
        if (busy) return; busy = true;
        const p = profileOf(), cur = !add && FP.store.active();
        if (cur) FP.store.renameProfile(cur.id, a.name); else FP.store.addProfile(a.name); // perfil ativo sem dados → completa o existente
        FP.store.set('profile', p); FP.me.logWeight(a.kg); rebuildProgram(p); draft = null; done();
      }

      function draw() {
        clearTimeout(timer);
        const step = STEPS[st.i], main = h('div.pf-step'), err = h('div.pf-err', { role: 'alert' });
        const next = h('button.btn.primary.block.pf-next', { type: 'submit' }, step.last ? 'Começar' : 'Continuar');
        const ctl = {
          ready: (v) => { next.disabled = !v; }, err: (m) => { err.textContent = m; }, leave: null,
          auto: () => { ctl.ready(true); clearTimeout(timer); timer = setTimeout(go, 180); }, to: (i) => { st.i = i; draw(); },
        };
        const go = () => { if (step.last) return finish(); if (ctl.leave && !ctl.leave()) return; st.skip = false; st.i++; draw(); };
        const back = () => { st.i = step.last && st.skip ? qStart : st.i - 1; draw(); };
        step.r(main, ctl);
        if (!ctl.leave && !step.last) next.disabled = !main.querySelector('.pf-opt.on');
        root.replaceChildren(h('form.pf-onb', { novalidate: true, onsubmit: (e) => { e.preventDefault(); if (!next.disabled) go(); } },
          h('div.pf-bar', st.i ? h('button.icon-btn', { type: 'button', onclick: back, 'aria-label': 'Voltar' }, icon('left')) : h('span.pf-logo', 'Fibra'),
            h('div.grow', FP.ui.bar((st.i / (STEPS.length - 1)) * 100)),
            add ? h('button.icon-btn', { type: 'button', onclick: () => { clearTimeout(timer); opts.onCancel(); }, 'aria-label': 'Cancelar' }, icon('x')) : null),
          h('div.pf-main', step.t ? h('div.pf-q', step.tag ? h('span.label', step.tag) : null, h('h1', step.t), step.s ? h('span.muted', step.s) : null) : null, main, err),
          h('div.pf-foot', next, step.foot ? step.foot(ctl) : null)));
        root.querySelectorAll('.pf-foot .ghost,.pf-opt').forEach((b) => (b.type = 'button'));
        window.scrollTo(0, 0); if (ctl.focus) ctl.focus.focus({ preventScroll: true });
      }
      draw();
    },
  });

  /* ================= PERFIL ================= */
  const save = (patch) => { const p = { ...FP.me.profile(), ...patch }; FP.store.set('profile', p); return p; };
  const TRAIN = ['days', 'place', 'level'];

  async function afterEdit(k, p) {
    FP.app.refresh();
    if (TRAIN.includes(k) && canBuild()) {
      if (await confirm('Refazer o treino com essa mudança?', 'Refazer')) { toast(rebuildProgram(p) ? 'Treino refeito' : 'Não foi possível refazer'); FP.app.refresh(); }
    } else toast('Salvo');
  }
  function editOpt(k, title, cls) {
    const cur = FP.me.profile()[k];
    const s = sheet({ title, body: optList(OPT[k], cur, (v) => setTimeout(() => { s.close(); if (v !== cur) afterEdit(k, save({ [k]: v })); }, 140), cls) });
  }
  /* edição de um valor digitado; onSave recebe o valor já validado (null = limpar, se optional) */
  function editVal({ title, inp, parse, err, unit, optional, warn, onSave }) {
    const e = h('div.pf-err', { role: 'alert' }), w = h('span.pf-warn');
    const chk = () => { e.textContent = ''; if (warn) w.textContent = warn(parse(inp.value)); };
    inp.addEventListener('input', chk); chk();
    const s = sheet({ title, body: h('form.col', { novalidate: true, onsubmit: (ev) => {
      ev.preventDefault(); const t = inp.value.trim(), v = t ? parse(t) : null;
      if (v == null && !(optional && !t)) { e.textContent = err; return; } s.close(); onSave(v);
    } }, unit ? bigNum(inp, unit) : inp, w, e, h('button.btn.primary.block', { type: 'submit' }, 'Salvar')) });
    inp.focus(); if (unit) inp.select();
  }

  function editTargets() {
    const t = { ...FP.me.targets() }, f = {}, custom = !!(FP.store.get('targets', null) || {}).custom;
    const mk = (k, label, unit, color) => { const i = numInput(Math.round(t[k] || 0), label); f[k] = i; return h('label.field', h('span', color ? h('i.pf-dot', { style: { background: color } }) : null, label + ' (' + unit + ')'), i); };
    const g = (k) => Math.max(0, num(f[k].value) || 0), err = h('div.pf-err', { role: 'alert' });
    const grid = h('div.pf-tg', mk('kcal', 'Calorias', 'kcal'), h('div.grid3', mk('p', 'Proteína', 'g', 'var(--p)'), mk('c', 'Carbo', 'g', 'var(--c)'), mk('f', 'Gordura', 'g', 'var(--f)')), h('div.grid2', mk('water', 'Água', 'ml'), mk('fiber', 'Fibra', 'g')));
    f.kcal.addEventListener('input', () => { f.c.value = Math.max(0, Math.round((g('kcal') - g('p') * 4 - g('f') * 9) / 4)); });
    ['p', 'c', 'f'].forEach((k) => f[k].addEventListener('input', () => { f.kcal.value = Math.round(g('p') * 4 + g('c') * 4 + g('f') * 9); }));
    const s = sheet({ title: 'Metas', body: [grid, err, h('button.btn.primary.block', { onclick: () => {
      if (g('kcal') < 1000 || g('kcal') > 7000) { err.textContent = 'Calorias entre 1.000 e 7.000'; return; }
      if (g('p') * 4 + g('f') * 9 > g('kcal') * 1.03) { err.textContent = 'Proteína e gordura passam das calorias'; return; }
      FP.store.set('targets', { custom: true, kcal: g('kcal'), p: g('p'), c: g('c'), f: g('f'), water: g('water'), fiber: g('fiber') }); s.close(); FP.app.refresh(); toast('Metas salvas');
    } }, 'Salvar'), custom ? h('button.btn.ghost.block', { onclick: () => { FP.store.set('targets', null); s.close(); FP.app.refresh(); toast('Metas automáticas'); } }, 'Voltar ao automático') : null] });
  }

  function addPerson() {
    ONB.start(document.getElementById('app'), () => FP.app.go('hoje'), { onCancel: () => FP.app.refresh() });
  }

  FP.views.perfil = {
    title: 'Perfil', short: 'Perfil', icon: 'user',
    render(root, ctx) {
      const p = FP.me.profile(), me = FP.store.active(), kg = FP.me.weight(), people = FP.store.profiles(), t = FP.me.targets();
      const av = ctx.top.querySelector('.avatar'); if (av) av.replaceWith(h('button.icon-btn', { 'aria-label': 'Fechar perfil', onclick: () => FP.app.go('hoje') }, icon('x')));
      const line = (ic, label, val, fn) => h('button.item.tap.pf-row', { onclick: fn }, h('span.pf-ri', icon(ic)), h('span.grow', label), h('b.num', val), icon('right', 16));

      root.append(h('div.pf-people', people.map((x) => h('button.pf-person' + (x.id === me.id ? '.on' : ''), { 'aria-pressed': String(x.id === me.id), onclick: () => { if (x.id !== me.id) { FP.store.setActive(x.id); FP.app.refresh(); } } }, h('span.pf-av', ini(x.name)), h('span.ellip', x.name))),
        h('button.pf-person.add', { onclick: addPerson }, h('span.pf-av', icon('plus')), h('span', 'Adicionar'))));

      /* corpo */
      const bmi = kg ? FP.calc.bmi(p, kg) : null, ms = FP.store.get('measures', []), last = {};
      ms.forEach((m) => ['waist', 'hip', 'neck', 'bf'].forEach((k) => { if (m[k]) last[k] = m[k]; }));
      const bf = FP.calc.navyBf(p, last) || last.bf || null;
      const bmiTag = bmi == null ? null : bmi < 18.5 ? ['Abaixo', 'warn'] : bmi < 25 ? ['Saudável', 'ok'] : bmi < 30 ? ['Acima', 'warn'] : ['Alto', 'warn'];
      const stat = (l, v, u, tag, full) => h('div.pf-stat', h('span.small.muted', { title: full || '' }, l), h('b.mid.num', v, u ? h('span.unit', u) : null), tag);
      const corpo = h('div.card', h('span.label', 'Corpo'), h('div.pf-stats',
        stat('IMC', bmi ? nf(bmi, 1) : '–', '', bmiTag ? h('span.tag.' + bmiTag[1], bmiTag[0]) : null, 'Índice de massa corporal'),
        stat('Gordura', bf ? nf(bf, 1) : '–', bf ? '%' : '', bf ? h('span.tag', 'Estimada') : h('button.pf-link', { onclick: () => { if (FP.progresso && FP.progresso.openMeasures) FP.progresso.openMeasures(); else FP.app.go('progresso'); } }, 'Medir')),
        stat('Basal', kg ? nf(FP.calc.bmr(p, kg)) : '–', 'kcal', null, 'Taxa metabólica basal'), stat('Gasto diário', kg ? nf(FP.calc.tdee(p, kg)) : '–', 'kcal')));

      /* metas */
      const metas = h('div.card.tap', { onclick: editTargets, role: 'button', tabindex: '0', onkeydown: (e) => { if (e.key === 'Enter') editTargets(); } }, h('div.row.between', h('span.label', 'Metas'), h('span.tag', FP.store.get('targets', null) ? 'Personalizada' : 'Automática')),
        h('div.row.between', h('b.big.num', nf(t.kcal), h('span.unit', 'kcal')), h('div.pf-mm.num', [['P', t.p, '--p'], ['C', t.c, '--c'], ['G', t.f, '--f']].map((m) => h('span', h('i.pf-dot', { style: { background: 'var(' + m[2] + ')' } }), m[0] + ' ', h('b', nf(m[1]))))), h('span.muted.pf-ed', icon('edit', 18))));

      /* biotipo */
      const quiz = () => openQuiz((r) => { save(r); FP.app.refresh(); toast(somaName(FP.me.profile())); });
      const bio = p.somato && SOMA[p.somato] ? h('div.card', h('div.row.between', h('span.label', 'Biotipo'), h('span.tag', 'Tendência')),
        h('div', h('b.big', somaName(p)), h('div.small.muted', { style: { marginTop: '5px' } }, SOMA[p.somato].d)), somaBars(p), h('div.pf-tips', SOMA[p.somato].tips.map((x) => h('div', h('span.pf-ri', icon(x[0])), h('span', x[1])))),
        h('div.row.between', h('span.small.muted', 'Ponto de partida, não destino. Suas metas não dependem dele.'), h('button.btn.sm', { onclick: quiz }, 'Refazer')))
        : h('div.card', h('span.label', 'Biotipo'), h('div.row.between', h('span.muted', '5 perguntas rápidas'), h('button.btn.primary.sm', { onclick: quiz }, 'Descobrir')));

      /* dados */
      const dados = h('div.card', h('span.label', 'Dados'), h('div.list.pf-list',
        line('user', 'Nome', me.name, () => editVal({ title: 'Nome', inp: h('input.input', { maxlength: '24', value: me.name, 'aria-label': 'Nome' }), parse: (s) => s.trim() || null, err: 'Digite um nome', onSave: (v) => { FP.store.renameProfile(me.id, v); afterEdit('name'); } })),
        line(p.sex === 'f' ? 'pfFemale' : 'pfMale', 'Sexo', lab('sex', p.sex), () => editOpt('sex', 'Sexo', '.duo')),
        line('calendar', 'Idade', FP.calc.age(p.birth) + ' anos', () => editVal({ title: 'Nascimento', inp: birthInput(p.birth), parse: parseBirth, err: 'Confira a data (14 anos ou mais)', onSave: (v) => afterEdit('birth', save({ birth: v })) })),
        line('ruler', 'Altura', nf(p.height) + ' cm', () => editVal({ title: 'Altura', inp: numInput(p.height, 'Altura'), unit: 'cm', parse: parseHeight, err: 'Entre 120 e 230 cm', onSave: (v) => afterEdit('height', save({ height: v })) })),
        line('scale', 'Peso', kg ? nf(kg, 1) + ' kg' : '–', () => { if (FP.progresso) FP.progresso.openWeight(); }),
        line('target', 'Peso-alvo', p.goalKg ? nf(p.goalKg, 1) + ' kg' : 'Definir', () => editVal({ title: 'Peso-alvo', inp: numInput(p.goalKg, 'Peso-alvo'), unit: 'kg', optional: true, parse: parseKg, err: 'Entre 30 e 300 kg', warn: (v) => goalWarn(v, kg, p.goal, p.height), onSave: (v) => afterEdit('goalKg', save({ goalKg: v })) })),
        line('flame', 'Objetivo', lab('goal', p.goal), () => editOpt('goal', 'Objetivo')),
        line('pfWalk', 'Dia a dia', lab('activity', p.activity), () => editOpt('activity', 'Dia a dia')),
        line('trophy', 'Experiência', lab('level', p.level), () => editOpt('level', 'Experiência')),
        line('bolt', 'Treinos', p.days + '× semana', () => editOpt('days', 'Dias por semana', '.nums')),
        line(p.place === 'home' ? 'home' : 'dumbbell', 'Local', lab('place', p.place), () => editOpt('place', 'Local', '.duo'))));

      /* app */
      const app = h('div.card', h('span.label', 'Aparência'), FP.ui.seg([{ v: 'dark', l: 'Escuro' }, { v: 'light', l: 'Claro' }], FP.store.getShared('theme', 'dark'), FP.app.setTheme));
      const backup = h('div.card', h('div.row.between', h('span.label', 'Backup'), h('span.small.muted', 'PC ↔ celular')), h('div.pf-two', h('button.btn', { onclick: exportFile }, icon('download'), 'Exportar'), h('button.btn', { onclick: () => importFile(() => FP.app.refresh()) }, icon('upload'), 'Importar')));
      const del = h('button.btn.ghost.danger', { onclick: async () => { if (await confirm('Apagar ' + me.name + ' e todos os dados?', 'Apagar')) { FP.store.removeProfile(me.id); FP.app.refresh(); toast('Perfil apagado'); } } }, icon('trash'), 'Apagar perfil');

      root.append(h('div.cols.pg-g', h('div.pf-c', metas, corpo, bio), h('div.pf-c', dados, app, backup, del)));
    },
  };
})();
