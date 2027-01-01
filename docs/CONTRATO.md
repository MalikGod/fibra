# Fibra — contrato entre os módulos

App de treino e dieta para um casal (Igor e a esposa) que quer perder gordura e ganhar massa.
PWA estático, **sem build e sem dependências**: scripts clássicos (não ES modules; precisa abrir via `file://`),
tudo pendurado no global `FP`. Dados em `localStorage`. Interface em **português do Brasil**.

Leia `js/core.js` (API real) e `css/style.css` (componentes) antes de escrever. `index.html` já inclui todos os arquivos.

## Regras de design (o dono pediu)
- Elegante, intuitivo, **pouco texto**: números grandes, ícones, anéis, barras. Rótulos de 1–2 palavras. Nada de parágrafos explicativos.
- Funciona bem em celular (360 px de largura, toque, alvo ≥ 40 px) e PC (≥ 900 px; use `.cols` para 2 colunas).
- Use as classes de `style.css` (`.card .row .col .label .big .mid .muted .btn .chip .seg .input .item .bar .tag .fab .grid2 .grid3 .empty`) e as variáveis de cor (`--accent --p --c --f --ok --warn --bad --muted --surface2 --line`). Macros: proteína `--p`, carbo `--c`, gordura `--f`.
- CSS específico da sua tela vai **só** no seu arquivo `css/<tela>.css`, com classes prefixadas (`.tr-`, `.di-`, `.pg-`, `.hj-`, `.pl-`, `.pf-`). Não edite `style.css`, `core.js` nem `index.html`; se faltar algo no núcleo, resolva no seu arquivo e avise no relatório final.
- Sem emojis na interface. Ícones: `FP.ui.icon('nome')`; pode acrescentar novos com `FP.icons.nome = '<path .../>'` (24x24, só traço).
- Nada de rede: sem fetch, sem CDN, sem fontes externas.

## Como uma tela se registra
```js
FP.views.treino = { title: 'Treino', short: 'Treino', icon: 'dumbbell', render(root, ctx) { /* monta em root (main.view) */ } };
```
`render` é chamado a cada navegação e a cada `FP.app.refresh()`. Depois de gravar dados, chame `FP.app.refresh()` (ou atualize o DOM na mão se houver input em foco). `ctx.top` é o cabeçalho (pode acrescentar botões). Use `FP.ui.sheet` para formulários e detalhes. Estado temporário de tela fica em variáveis do módulo.

## Dados (perfil ativo): `FP.store.get(chave, padrão)` / `FP.store.set(chave, valor)`
Datas sempre `'YYYY-MM-DD'` locais (`FP.date.today()`). Pesos em kg, medidas em cm, comida em g.

| chave | formato | dono |
|---|---|---|
| `profile` | `{sex:'m'|'f', birth:'YYYY-MM-DD', height:cm, activity:1.2|1.375|1.55|1.725, goal:'cut'|'recomp'|'bulk', somato:'ecto'|'meso'|'endo'|null, level:'ini'|'int'|'avn', days:2..6, place:'gym'|'home', goalKg:number|null}` | perfil |
| `targets` | `{custom:true,kcal,p,c,f,water,fiber}` só quando personalizadas; leia sempre por `FP.me.targets()` | perfil |
| `weights` | `[{d,kg}]` ordenado; use `FP.me.weights()`, `FP.me.weight()`, `FP.me.logWeight(kg,d)` | progresso |
| `measures` | `[{d, waist, hip, chest, arm, thigh, neck, bf}]` ordenado; campos opcionais | progresso |
| `food:<data>` | `{meals:[{id,name,items:[{id,foodId?,name,g,kcal,p,c,f}]}], water:ml}`; leia por `FP.me.food(d)` e `FP.me.foodTotals(d)` | dieta |
| `customFoods` | `[{id,name,kcal,p,c,f,portion?:{name,g}}]` por 100 g | dieta |
| `mealPlan` | livre (plano alimentar sugerido) | dieta |
| `program` | `{id,name,days:[{id,name,focus,exercises:[{exId,sets,reps:'8-12',rest:seg}]}]}` | treino |
| `schedule` | array de 7 (segunda = 0) com `dayId` do programa ou `null` (descanso) | treino (plano edita) |
| `workouts` | `[{id,d,dayId,name,start:ms,end:ms,items:[{exId,sets:[{kg,reps,done:true}]}]}]` treinos concluídos | treino |
| `activeWorkout` | mesmo formato, em andamento, ou `null` | treino |
| `checkins` | `[{d, kg, note?, kcalDelta?}]` check-in semanal | plano |

Compartilhado entre perfis: `FP.store.getShared/setShared`. Outro perfil: `FP.store.getFor(id, chave)`.

## Catálogos
- `FP.data.exercises`: `[{id, name, muscle, group, equip, home:boolean, cue}]` + `FP.data.exById[id]`.
  `group` ∈ `'peito'|'costas'|'ombros'|'biceps'|'triceps'|'quadriceps'|'posterior'|'gluteos'|'panturrilha'|'core'|'cardio'`.
- `FP.data.buildProgram(profile)` → objeto `program` pronto conforme `days`, `level`, `place`, `sex`, `goal`.
  `FP.data.defaultSchedule(program)` → array de 7.
- `FP.data.foods`: `[{id, name, cat, kcal, p, c, f, fiber?, portion?:{name,g}}]` por 100 g + `FP.data.foodById[id]`.
- Funções que outras telas usam:
  - `FP.treino.todayDay(d?)` → dia do programa agendado para a data (ou `null`), `FP.treino.start(dayId)` → abre o registro do treino, `FP.treino.doneOn(d)` → boolean.
  - `FP.dieta.openAdd(d?)` → abre a busca de alimentos, `FP.dieta.addWater(ml, d?)`.
  - `FP.progresso.openWeight()` → abre o registro de peso.
  - `FP.onboarding.start(root, done)` → cadastro inicial (perfil).

## Núcleo disponível (resumo; veja core.js)
`FP.ui.h(sel, attrs?, ...filhos)`, `icon`, `nf(n, dec)`, `num(str)`, `toast`, `sheet({title, body, full, onClose})`, `confirm`, `seg`, `field`, `bar`, `ring`, `lineChart`, `barChart`.
`FP.date.today/add/diff/wd/weekStart/fmt`, `FP.calc.bmr/tdee/bmi/navyBf/e1rm/targets/trend/age/GOALS`, `FP.uid()`, `FP.app.go/refresh/setTheme`.

## Qualidade
- Confira a sintaxe com `node --check js/...` e teste de verdade no navegador: `google-chrome --headless` ou Playwright (`/opt/node22/bin/playwright`, módulo em `/opt/node22/lib/node_modules`) abrindo `file:///home/user/fibra/index.html` em 390x844 e 1280x800, com dados de exemplo gravados no localStorage. Olhe as capturas de tela e corrija o que estiver feio ou quebrado. Salve capturas em `/tmp/<seu-modulo>/`.
- Se a função de outro módulo ainda não existir, proteja a chamada (`FP.dieta && FP.dieta.openAdd`). Outros agentes estão escrevendo os outros arquivos ao mesmo tempo: **mexa só nos seus**.
- Relatório final: o que fez, o que testou de verdade, o que ficou de fora. Curto.
