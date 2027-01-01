/* Fibra — catálogo de exercícios.
   Campos extras: bw = peso corporal (carga opcional) · unit = 's' | 'min' quando `reps` é tempo. */
(function () {
  'use strict';
  const G = { peito: 'Peito', costas: 'Costas', ombros: 'Ombros', biceps: 'Bíceps', triceps: 'Tríceps', quadriceps: 'Quadríceps', posterior: 'Posterior', gluteos: 'Glúteos', panturrilha: 'Panturrilha', core: 'Core', cardio: 'Cardio' };
  const B = 'Barra', H = 'Halteres', M = 'Máquina', P = 'Polia', E = 'Elástico', C = 'Peso corporal', S = 'Smith';
  /* grupo: [id, nome, músculo, equipamento, casa, dica, unidade?] */
  const DB = {
    peito: [
      ['supino-reto-barra', 'Supino reto', 'Peitoral', B, 0, 'Escápulas juntas, barra no meio do peito'],
      ['supino-reto-halteres', 'Supino reto com halteres', 'Peitoral', H, 0, 'Desça até sentir o peito alongar'],
      ['supino-maquina', 'Supino máquina', 'Peitoral', M, 0, 'Costas coladas, empurre sem travar cotovelos'],
      ['supino-inclinado-barra', 'Supino inclinado', 'Peitoral superior', B, 0, 'Banco a 30°, barra no alto do peito'],
      ['supino-inclinado-halteres', 'Supino inclinado com halteres', 'Peitoral superior', H, 0, 'Banco a 30°, cotovelos a 45°'],
      ['supino-inclinado-smith', 'Supino inclinado no Smith', 'Peitoral superior', S, 0, 'Barra no alto do peito, desça controlando'],
      ['voador', 'Voador (peck deck)', 'Peitoral', M, 0, 'Abra bem, feche apertando o peito'],
      ['crossover', 'Crossover', 'Peitoral', P, 0, 'Cotovelos fixos, mãos se encontram à frente'],
      ['crucifixo-reto', 'Crucifixo reto', 'Peitoral', H, 0, 'Cotovelos semiflexionados, abra devagar'],
      ['crucifixo-chao', 'Crucifixo no chão', 'Peitoral', H, 1, 'Abra até o braço encostar no chão'],
      ['supino-chao', 'Supino no chão', 'Peitoral', H, 1, 'Pausa leve com o braço no chão'],
      ['flexao', 'Flexão de braço', 'Peitoral', C, 1, 'Corpo reto, peito quase no chão'],
      ['flexao-joelhos', 'Flexão com joelhos apoiados', 'Peitoral', C, 1, 'Quadril alinhado, desça o peito todo'],
      ['flexao-declinada', 'Flexão com pés elevados', 'Peitoral superior', C, 1, 'Pés no banco, abdômen firme'],
      ['crucifixo-elastico', 'Crucifixo com elástico', 'Peitoral', E, 1, 'Elástico nas costas, feche à frente'],
    ],
    costas: [
      ['barra-fixa', 'Barra fixa', 'Dorsal', C, 0, 'Peito em direção à barra'],
      ['barra-graviton', 'Barra no Graviton', 'Dorsal', M, 0, 'Desça até estender bem os braços'],
      ['puxada-frente', 'Puxada frente', 'Dorsal', P, 0, 'Cotovelos para baixo, barra no peito'],
      ['puxada-triangulo', 'Puxada com triângulo', 'Dorsal', P, 0, 'Peito aberto, puxe até o esterno'],
      ['pulldown', 'Pulldown braços estendidos', 'Dorsal', P, 0, 'Braços quase retos, leve até as coxas'],
      ['remada-baixa', 'Remada baixa', 'Costas médias', P, 0, 'Tronco parado, aperte as escápulas'],
      ['remada-maquina', 'Remada máquina', 'Costas médias', M, 0, 'Peito no apoio, cotovelos para trás'],
      ['remada-curvada', 'Remada curvada', 'Costas médias', B, 0, 'Coluna neutra, barra até o umbigo'],
      ['remada-cavalinho', 'Remada cavalinho', 'Costas médias', B, 0, 'Peito aberto, puxe com os cotovelos'],
      ['serrote', 'Serrote', 'Dorsal', H, 1, 'Cotovelo em direção ao quadril'],
      ['remada-halteres', 'Remada curvada com halteres', 'Costas médias', H, 1, 'Tronco inclinado, cotovelos para trás'],
      ['remada-elastico', 'Remada com elástico', 'Costas médias', E, 1, 'Elástico nos pés, aperte as escápulas'],
      ['puxada-elastico', 'Puxada com elástico', 'Dorsal', E, 1, 'Prenda no alto, cotovelos para baixo'],
      ['pullover', 'Pullover com halter', 'Dorsal', H, 1, 'Braços quase retos, alongue atrás'],
    ],
    ombros: [
      ['desenvolvimento-halteres', 'Desenvolvimento com halteres', 'Deltoide anterior', H, 1, 'Abdômen firme, suba sem arquear'],
      ['desenvolvimento-barra', 'Desenvolvimento militar', 'Deltoide anterior', B, 0, 'Glúteos firmes, barra rente ao rosto'],
      ['desenvolvimento-maquina', 'Desenvolvimento máquina', 'Deltoide anterior', M, 0, 'Costas apoiadas, desça até as orelhas'],
      ['desenvolvimento-arnold', 'Desenvolvimento Arnold', 'Deltoide anterior', H, 1, 'Gire as palmas enquanto sobe'],
      ['elevacao-lateral', 'Elevação lateral', 'Deltoide lateral', H, 1, 'Cotovelos lideram, até a altura do ombro'],
      ['elevacao-lateral-polia', 'Elevação lateral na polia', 'Deltoide lateral', P, 0, 'Cabo por trás, suba sem impulso'],
      ['elevacao-lateral-elastico', 'Elevação lateral com elástico', 'Deltoide lateral', E, 1, 'Pise no elástico, desça devagar'],
      ['elevacao-frontal', 'Elevação frontal', 'Deltoide anterior', H, 1, 'Suba até a linha dos olhos'],
      ['crucifixo-inverso', 'Crucifixo inverso', 'Deltoide posterior', H, 1, 'Tronco inclinado, abra sem balançar'],
      ['crucifixo-inverso-maquina', 'Voador inverso', 'Deltoide posterior', M, 0, 'Peito apoiado, abra os braços'],
      ['face-pull', 'Face pull', 'Deltoide posterior', P, 0, 'Corda até o rosto, cotovelos altos'],
      ['face-pull-elastico', 'Face pull com elástico', 'Deltoide posterior', E, 1, 'Puxe até o rosto, cotovelos altos'],
      ['flexao-pike', 'Flexão pike', 'Deltoide anterior', C, 1, 'Quadril alto, cabeça rumo ao chão'],
    ],
    biceps: [
      ['rosca-direta', 'Rosca direta', 'Bíceps', B, 0, 'Cotovelos parados ao lado do corpo'],
      ['rosca-alternada', 'Rosca alternada', 'Bíceps', H, 1, 'Gire a palma ao subir'],
      ['rosca-martelo', 'Rosca martelo', 'Braquial', H, 1, 'Palmas frente a frente, sem balanço'],
      ['rosca-scott', 'Rosca Scott', 'Bíceps', M, 0, 'Braço todo apoiado, desça por completo'],
      ['rosca-inclinada', 'Rosca inclinada', 'Bíceps', H, 0, 'Braços soltos para trás do tronco'],
      ['rosca-polia', 'Rosca na polia', 'Bíceps', P, 0, 'Tensão constante, cotovelos fixos'],
      ['rosca-concentrada', 'Rosca concentrada', 'Bíceps', H, 1, 'Cotovelo apoiado na coxa'],
      ['rosca-elastico', 'Rosca com elástico', 'Bíceps', E, 1, 'Pise no elástico, suba e aperte'],
    ],
    triceps: [
      ['triceps-corda', 'Tríceps corda', 'Tríceps', P, 0, 'Abra a corda no final'],
      ['triceps-barra', 'Tríceps barra na polia', 'Tríceps', P, 0, 'Cotovelos colados ao corpo'],
      ['triceps-testa', 'Tríceps testa', 'Tríceps', B, 0, 'Cotovelos apontados para o teto'],
      ['triceps-frances', 'Tríceps francês', 'Tríceps', H, 1, 'Halter atrás da cabeça, cotovelos fechados'],
      ['triceps-polia-acima', 'Tríceps acima da cabeça na polia', 'Tríceps', P, 0, 'Alongue bem atrás da cabeça'],
      ['triceps-coice', 'Tríceps coice', 'Tríceps', H, 1, 'Braço paralelo ao chão, estenda tudo'],
      ['triceps-banco', 'Tríceps no banco', 'Tríceps', C, 1, 'Quadril rente ao banco'],
      ['triceps-elastico', 'Tríceps com elástico', 'Tríceps', E, 1, 'Prenda no alto, estenda para baixo'],
      ['paralelas', 'Paralelas', 'Tríceps', C, 0, 'Tronco reto, desça até 90°'],
      ['flexao-diamante', 'Flexão diamante', 'Tríceps', C, 1, 'Mãos juntas, cotovelos perto do corpo'],
    ],
    quadriceps: [
      ['agachamento-livre', 'Agachamento livre', 'Quadríceps', B, 0, 'Peito aberto, joelhos na linha dos pés'],
      ['agachamento-smith', 'Agachamento no Smith', 'Quadríceps', S, 0, 'Pés levemente à frente'],
      ['hack', 'Agachamento hack', 'Quadríceps', M, 0, 'Lombar colada, desça fundo'],
      ['leg-press', 'Leg press 45°', 'Quadríceps', M, 0, 'Não tire o quadril do banco'],
      ['extensora', 'Cadeira extensora', 'Quadríceps', M, 0, 'Segure um segundo no alto'],
      ['bulgaro', 'Agachamento búlgaro', 'Quadríceps', H, 1, 'Pé de trás elevado, desça reto'],
      ['afundo', 'Afundo', 'Quadríceps', H, 1, 'Joelho de trás quase no chão'],
      ['passada', 'Passada', 'Quadríceps', H, 1, 'Passo longo, tronco firme'],
      ['goblet', 'Agachamento goblet', 'Quadríceps', H, 1, 'Halter junto ao peito, desça fundo'],
      ['agachamento-halteres', 'Agachamento com halteres', 'Quadríceps', H, 1, 'Halteres ao lado, calcanhares no chão'],
      ['agachamento-livre-casa', 'Agachamento sem peso', 'Quadríceps', C, 1, 'Desça em 3 s, suba forte'],
      ['step-up', 'Subida no banco', 'Quadríceps', H, 1, 'Suba com a perna de cima'],
      ['extensora-elastico', 'Extensora com elástico', 'Quadríceps', E, 1, 'Sentado, estenda e segure no alto'],
    ],
    posterior: [
      ['stiff', 'Stiff', 'Posterior de coxa', B, 0, 'Quadril para trás, barra rente às pernas'],
      ['stiff-halteres', 'Stiff com halteres', 'Posterior de coxa', H, 1, 'Joelhos semiflexionados, coluna neutra'],
      ['terra-romeno', 'Terra romeno', 'Posterior de coxa', B, 0, 'Desça até o posterior alongar'],
      ['terra', 'Levantamento terra', 'Cadeia posterior', B, 0, 'Barra na canela, coluna neutra'],
      ['mesa-flexora', 'Mesa flexora', 'Posterior de coxa', M, 0, 'Quadril colado, desça devagar'],
      ['cadeira-flexora', 'Cadeira flexora', 'Posterior de coxa', M, 0, 'Aperte embaixo, volte controlando'],
      ['stiff-unilateral', 'Stiff unilateral', 'Posterior de coxa', H, 1, 'Quadril nivelado, perna de trás sobe'],
      ['flexora-deslizante', 'Flexora deslizante', 'Posterior de coxa', C, 1, 'Calcanhares na toalha, quadril alto'],
      ['flexora-elastico', 'Flexora com elástico', 'Posterior de coxa', E, 1, 'Calcanhar ao glúteo, volte devagar'],
    ],
    gluteos: [
      ['elevacao-pelvica', 'Elevação pélvica', 'Glúteo máximo', B, 0, 'Queixo baixo, aperte no alto'],
      ['elevacao-pelvica-maquina', 'Elevação pélvica máquina', 'Glúteo máximo', M, 0, 'Segure um segundo no alto'],
      ['ponte-halter', 'Elevação pélvica com halter', 'Glúteo máximo', H, 1, 'Halter no quadril, aperte no alto'],
      ['ponte-unilateral', 'Ponte unilateral', 'Glúteo máximo', C, 1, 'Quadril nivelado, empurre o calcanhar'],
      ['abdutora', 'Cadeira abdutora', 'Glúteo médio', M, 0, 'Tronco à frente, abra e segure'],
      ['coice-polia', 'Coice na polia', 'Glúteo máximo', P, 0, 'Lombar parada, leve o calcanhar atrás'],
      ['sumo-halter', 'Agachamento sumô', 'Glúteo máximo', H, 1, 'Pés abertos, joelhos para fora'],
      ['coice-solo', 'Coice no solo', 'Glúteo máximo', C, 1, 'Quatro apoios, suba sem arquear'],
      ['abducao-elastico', 'Abdução com elástico', 'Glúteo médio', E, 1, 'Elástico acima dos joelhos, abra'],
      ['caminhada-lateral', 'Caminhada lateral com elástico', 'Glúteo médio', E, 1, 'Semiagachado, passos curtos'],
    ],
    panturrilha: [
      ['panturrilha-em-pe', 'Panturrilha em pé', 'Gastrocnêmio', M, 0, 'Desça bem, pause no alto'],
      ['panturrilha-sentado', 'Panturrilha sentado', 'Sóleo', M, 0, 'Amplitude total, sem quicar'],
      ['panturrilha-halteres', 'Panturrilha com halteres', 'Gastrocnêmio', H, 1, 'Ponta do pé no degrau'],
      ['panturrilha-unilateral', 'Panturrilha unilateral', 'Gastrocnêmio', C, 1, 'No degrau, desça o calcanhar'],
    ],
    core: [
      ['prancha', 'Prancha', 'Abdômen', C, 1, 'Corpo reto, glúteos firmes', 's'],
      ['prancha-lateral', 'Prancha lateral', 'Oblíquos', C, 1, 'Quadril alto, ombro sobre o cotovelo', 's'],
      ['abdominal', 'Abdominal supra', 'Abdômen', C, 1, 'Enrole o tronco, solte o ar'],
      ['abdominal-polia', 'Abdominal na polia', 'Abdômen', P, 0, 'Enrole a coluna, quadril parado'],
      ['abdominal-maquina', 'Abdominal máquina', 'Abdômen', M, 0, 'Dobre o tronco, volte devagar'],
      ['elevacao-pernas', 'Elevação de pernas', 'Abdômen', C, 1, 'Lombar no chão, desça devagar'],
      ['infra-barra', 'Elevação de pernas na barra', 'Abdômen', C, 0, 'Suba enrolando o quadril'],
      ['bicicleta', 'Abdominal bicicleta', 'Oblíquos', C, 1, 'Cotovelo ao joelho oposto, devagar'],
      ['dead-bug', 'Dead bug', 'Abdômen', C, 1, 'Lombar colada, braço e perna opostos'],
    ],
    cardio: [
      ['esteira', 'Esteira inclinada', 'Cardio', M, 0, 'Ritmo em que ainda dá para conversar', 'min'],
      ['bike', 'Bicicleta', 'Cardio', M, 0, 'Cadência constante, carga moderada', 'min'],
      ['escada', 'Escada', 'Cardio', M, 0, 'Não apoie o peso nas mãos', 'min'],
      ['caminhada', 'Caminhada rápida', 'Cardio', C, 1, 'Passo firme, respiração controlada', 'min'],
      ['corda', 'Pular corda', 'Cardio', C, 1, 'Saltos baixos, punhos giram', 'min'],
    ],
  };
  const list = [];
  Object.keys(DB).forEach((group) => DB[group].forEach(([id, name, muscle, equip, home, cue, unit]) => {
    const e = { id, name, muscle, group, equip, home: !!home, cue };
    if (equip === C) e.bw = true;
    if (unit) e.unit = unit;
    list.push(e);
  }));
  FP.data.exercises = list;
  FP.data.exById = Object.fromEntries(list.map((e) => [e.id, e]));
  FP.data.exGroups = G;
})();
