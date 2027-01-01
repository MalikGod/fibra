/* Fibra — gerador de programas. Modelos de dia × padrões de movimento × nível/local. */
(function () {
  'use strict';
  /* padrão: exercícios por contexto — i: academia iniciante, g: academia, a: avançado, h: casa.
     Cada novo uso do padrão na semana pega o próximo da lista. */
  const PAT = {
    squat: { c: 1, i: ['leg-press', 'agachamento-smith'], g: ['agachamento-livre', 'hack', 'leg-press'], h: ['goblet', 'agachamento-halteres'] },
    lunge: { c: 1, i: ['afundo', 'goblet'], g: ['bulgaro', 'passada'], h: ['bulgaro', 'afundo'] },
    quad: { g: ['extensora'], h: ['step-up', 'extensora-elastico'] },
    hinge: { c: 1, i: ['stiff-halteres'], g: ['terra-romeno', 'stiff-halteres'], h: ['stiff-halteres', 'stiff-unilateral'] },
    ham: { g: ['cadeira-flexora', 'mesa-flexora'], h: ['flexora-elastico', 'flexora-deslizante'] },
    glute: { c: 1, i: ['elevacao-pelvica-maquina'], g: ['elevacao-pelvica'], h: ['ponte-halter'] },
    abd: { g: ['abdutora', 'coice-polia'], h: ['abducao-elastico', 'ponte-unilateral'] },
    calf: { g: ['panturrilha-em-pe', 'panturrilha-sentado'], h: ['panturrilha-halteres', 'panturrilha-unilateral'] },
    hpush: { c: 1, i: ['supino-maquina', 'supino-reto-halteres'], g: ['supino-reto-barra', 'supino-reto-halteres'], h: ['supino-chao', 'flexao'] },
    ipush: { c: 1, i: ['supino-inclinado-halteres'], g: ['supino-inclinado-halteres', 'supino-inclinado-smith'], h: ['flexao-declinada', 'flexao'] },
    fly: { g: ['voador', 'crossover'], h: ['crucifixo-chao', 'crucifixo-elastico'] },
    vpull: { c: 1, i: ['puxada-frente', 'puxada-triangulo'], g: ['puxada-frente', 'puxada-triangulo'], a: ['barra-fixa', 'puxada-triangulo'], h: ['puxada-elastico', 'pullover'] },
    row: { c: 1, i: ['remada-baixa', 'remada-maquina'], g: ['remada-curvada', 'remada-baixa', 'serrote'], h: ['serrote', 'remada-halteres', 'remada-elastico'] },
    ohp: { c: 1, i: ['desenvolvimento-maquina'], g: ['desenvolvimento-halteres', 'desenvolvimento-maquina'], h: ['desenvolvimento-halteres', 'desenvolvimento-arnold'] },
    lat: { g: ['elevacao-lateral', 'elevacao-lateral-polia'], h: ['elevacao-lateral', 'elevacao-lateral-elastico'] },
    rear: { g: ['crucifixo-inverso-maquina', 'face-pull'], h: ['crucifixo-inverso', 'face-pull-elastico'] },
    bi: { i: ['rosca-alternada', 'rosca-polia'], g: ['rosca-direta', 'rosca-martelo', 'rosca-scott'], h: ['rosca-alternada', 'rosca-martelo'] },
    tri: { g: ['triceps-corda', 'triceps-polia-acima'], h: ['triceps-frances', 'triceps-elastico'] },
    core: { i: ['prancha', 'abdominal-maquina'], g: ['abdominal-polia', 'prancha'], h: ['prancha', 'elevacao-pernas'] },
  };
  const HEAVY = ['squat', 'hpush', 'hinge', 'row', 'ohp'];

  /* "padrãoN" com sufixos: ? = fora para iniciante · f / m = só para mulher / homem */
  const T = {
    2: ['Corpo inteiro', [
      ['Corpo todo A', 'squat3 hpush3 row3 ham3 lat3 glute3f fly2m tri3 core2'],
      ['Corpo todo B', 'hinge3 ipush3 vpull3 lunge3 rear2m abd3f lat2 bi3 calf3'],
    ]],
    3: ['Corpo inteiro ABC', [
      ['Corpo todo A', 'squat3 hpush3 row3 ham3 lat3 abd3f tri3 calf3?'],
      ['Corpo todo B', 'hinge3 ohp3 vpull3 fly3 quad3 glute3f bi3 core3'],
      ['Corpo todo C', 'glute3 ipush3 row3 lunge3 ham3? rear2? bi2? tri2? calf3'],
    ]],
    4: ['Superior / Inferior', [
      ['Superior A', 'hpush4 row4 ipush3m vpull3 lat3 tri3 bi3'],
      ['Inferior A', 'squat4 hinge3 quad3 glute3f ham3 calf3 core3'],
      ['Superior B', 'ohp3 vpull3 ipush3 row3 fly3 rear3 bi3 tri3?'],
      ['Inferior B', 'glute4 squat3 lunge3? ham3 abd3f calf3 core2'],
    ]],
    5: ['Híbrido 5 dias', [
      ['Superior', 'hpush4 row4 ohp3 vpull3 lat3 bi2? tri2?'],
      ['Inferior', 'squat4 hinge3 glute3f quad3 ham3 calf3'],
      ['Empurrar', 'ipush4 hpush3 fly3 lat3 tri3'],
      ['Puxar', 'vpull4 row3 rear3 bi4 core3'],
      ['Pernas', 'glute4 squat3 lunge3? ham3 abd3f calf3'],
    ]],
    6: ['Empurrar / Puxar / Pernas', [
      ['Empurrar A', 'hpush4 ipush3 ohp3m lat3 tri3'],
      ['Puxar A', 'row4 vpull3 rear3 bi3'],
      ['Pernas A', 'squat4 hinge3 glute3f quad3 ham3? calf3'],
      ['Empurrar B', 'ipush3 ohp3 fly3 lat3 tri3'],
      ['Puxar B', 'vpull3 row3 rear2? bi3 core3'],
      ['Pernas B', 'glute4 squat3 lunge3? ham3 abd3f calf3 core2'],
    ]],
  };

  const focusOf = (exercises) => {
    const n = {};
    exercises.forEach((x) => { const e = FP.data.exById[x.exId]; if (e && e.group !== 'cardio') n[e.group] = (n[e.group] || 0) + x.sets; });
    return Object.keys(n).sort((a, b) => n[b] - n[a]).slice(0, 3).map((g) => FP.data.exGroups[g]);
  };
  FP.data.dayFocus = focusOf;

  FP.data.buildProgram = function (profile) {
    const p = profile || {}, lv = p.level || 'ini', home = p.place === 'home', sex = p.sex === 'f' ? 'f' : 'm';
    const days = Math.max(2, Math.min(6, Math.round(p.days) || 3)), [name, tpl] = T[days], used = {};
    const mk = ([dname, slots]) => {
      const inDay = new Set(), out = []; let comp = 0;
      slots.split(' ').forEach((s) => {
        const [, key, n, flag] = s.match(/^([a-z]+)(\d)(.?)$/), pat = PAT[key];
        if (!pat || (flag === '?' && lv === 'ini') || ((flag === 'f' || flag === 'm') && flag !== sex)) return;
        const pool = home ? pat.h : (lv === 'ini' && pat.i) || (lv === 'avn' && pat.a) || pat.g;
        const k = used[key] || 0; used[key] = k + 1;
        let id = pool[k % pool.length]; if (inDay.has(id)) id = pool.find((x) => !inDay.has(x)); if (!id) return;
        if (id === 'flexao' && lv === 'ini' && sex === 'f') id = 'flexao-joelhos';
        if (id === 'flexao-declinada' && lv === 'ini') id = sex === 'f' ? 'flexao-joelhos' : 'flexao';
        if (inDay.has(id)) return;
        inDay.add(id);
        const ex = FP.data.exById[id];
        let sets = +n; if (pat.c) comp++;
        if (lv === 'ini') sets = pat.c ? Math.min(3, sets) : 2; else if (lv === 'avn' && pat.c && comp <= 4) sets++;
        let reps = pat.c ? '8-12' : '12-15', rest = pat.c ? (lv === 'ini' ? 90 : 120) : 60;
        if (pat.c && !home && lv !== 'ini' && k === 0 && HEAVY.includes(key)) { reps = '5-8'; rest = 180; }
        if (key === 'bi' || key === 'tri') { reps = k % 2 ? '12-15' : '8-12'; }
        if (ex.unit === 's') reps = lv === 'ini' ? '20-40' : '40-60';
        out.push({ exId: id, sets, reps, rest });
      });
      if (p.goal === 'cut') out.push({ exId: home ? 'caminhada' : 'esteira', sets: 1, reps: '15-20', rest: 60 });
      return { id: FP.uid(), name: dname, focus: focusOf(out), exercises: out };
    };
    return { id: FP.uid(), name, days: tpl.map(mk) };
  };

  /* dias da semana (0 = segunda) que recebem treino, por quantidade */
  const WEEK = { 1: [0], 2: [0, 3], 3: [0, 2, 4], 4: [0, 1, 3, 4], 5: [0, 1, 3, 4, 5], 6: [0, 1, 2, 3, 4, 5], 7: [0, 1, 2, 3, 4, 5, 6] };
  FP.data.defaultSchedule = function (program) {
    const s = Array(7).fill(null), d = (program && program.days) || [];
    (WEEK[Math.min(7, d.length)] || []).forEach((w, i) => (s[w] = d[i].id));
    return s;
  };
})();
