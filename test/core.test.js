const test = require('node:test'), assert = require('node:assert/strict');
const C = require('../web/core.js'), D = require('../web/data.js');
const DAY = '2026-12-28'; // segunda
const state = (o = {}) => Object.assign(C.emptyState(), { profile: { name: 'T', boards: [{ id: 'enare', name: 'ENARE', date: '2027-10-10' }], current: 55, target: 80, minutes: [120, 180, 180, 180, 180, 180, 240], self: {}, created: DAY } }, o);
const q = (id, topic, o) => Object.assign({ id, topic, stem: 's', options: ['a', 'b'], answer: 0 }, o);

test('datas atravessam mês e ano', () => { assert.equal(C.addDays('2026-12-31', 1), '2027-01-01'); assert.equal(C.diffDays('2026-12-28', '2027-01-04'), 7); });
test('pesos somam 1 e reagem às provas importadas', () => {
  const s = state(), sum = w => Object.values(w).reduce((a, b) => a + b, 0), a = C.weights(s);
  assert.ok(Math.abs(sum(a) - 1) < 1e-9);
  s.questions = Array.from({ length: 50 }, (_, i) => q('q' + i, 'cm.tb', { exam: true, board: 'enare' }));
  const b = C.weights(s); assert.ok(Math.abs(sum(b) - 1) < 1e-9); assert.ok(b['cm.tb'] > a['cm.tb'] * 5);
  s.questions.forEach(x => { x.board = 'outra'; }); assert.equal(C.weights(s)['cm.tb'], a['cm.tb']);
});
test('plano respeita o tempo em qualquer duração, sem repetir tema', () => {
  for (const m of [0, 10, 30, 45, 60, 75, 90, 120, 150, 180, 240, 300, 480, 600]) {
    const s = state(); s.profile.minutes = Array(7).fill(m);
    s.cards = D.STARTER_CARDS.map(c => C.newCard(c.topic, c.front, c.back));
    ['cm.ic', 'go.hpp', 'ped.imun', 'cir.hda'].forEach(t => { s.topics[t] = { step: 0, last: '2026-12-20', next: '2026-12-22', times: 1 }; });
    const p = C.buildPlan(s, DAY), t = p.blocks.reduce((a, b) => a + b.min, 0), tp = p.blocks.map(b => b.topic).filter(Boolean);
    assert.ok(t <= m, `${m}: ${t}`); if (m >= 30) assert.ok(t >= m - 30, `${m}: sobrou demais (${t})`);
    assert.equal(new Set(tp).size, tp.length); assert.ok(p.blocks.every(b => b.min > 0));
  }
});
test('refazer mantém o que foi concluído', () => { const s = state(), p = C.buildPlan(s, DAY); p.blocks[0].done = true; const r = C.buildPlan(s, DAY, { keep: [p.blocks[0]] }); assert.equal(r.blocks[0], p.blocks[0]); assert.ok(r.blocks.reduce((a, b) => a + b.min, 0) <= 180); });
test('áreas se alternam no mesmo dia', () => { const p = C.buildPlan(state(), DAY); const a = p.blocks.filter(b => b.topic).map(b => C.TOPIC[b.topic].area); assert.ok(new Set(a).size >= 2); });
test('errar aumenta a prioridade do tema e desempenho ruim reinicia as revisões', () => {
  const s = state(), t = 'cm.sep', before = C.priority(s, C.context(s, DAY), t);
  s.external.push({ topic: t, total: 10, correct: 2, date: DAY }); assert.ok(C.priority(s, C.context(s, DAY), t) > before);
  s.topics[t] = { step: 3, last: '2026-11-01', next: DAY, times: 4 }; assert.equal(C.completeTopic(s, t, DAY).step, 0);
  const s2 = state({ topics: { [t]: { step: 1, last: DAY, next: DAY, times: 2 } } }); assert.equal(C.completeTopic(s2, t, DAY).next, C.addDays(DAY, 20));
});
test('questão errada volta em 3 dias e some ao acertar', () => {
  const s = state({ questions: [q('a', 'cm.ic')] }); s.attempts.push({ qid: 'a', topic: 'cm.ic', correct: false, date: DAY, ts: 1 });
  assert.equal(C.redoDue(s, C.addDays(DAY, 2)).length, 0); assert.equal(C.redoDue(s, C.addDays(DAY, 3)).length, 1);
  s.attempts.push({ qid: 'a', topic: 'cm.ic', correct: true, conf: 'seguro', date: C.addDays(DAY, 3), ts: 2 }); assert.equal(C.redoDue(s, C.addDays(DAY, 60)).length, 0);
});
test('flashcards: intervalos crescem, erro volta hoje, 15 novos por dia', () => {
  let c = C.newCard('cm.ic', 'f', 'v'), d = DAY, prev = 0;
  for (let i = 0; i < 5; i++) { c = C.gradeCard(c, 2, d); assert.ok(c.interval > prev); prev = c.interval; d = c.due; }
  assert.equal(C.gradeCard(c, 0, d).due, d);
  const s = state({ cards: D.STARTER_CARDS.map(x => C.newCard(x.topic, x.front, x.back)) }); assert.equal(C.dueCards(s, DAY).length, 15);
  for (let i = 0; i < 15; i++) s.cards[i] = C.gradeCard(s.cards[i], 2, DAY); assert.equal(C.dueCards(s, DAY).length, 0); assert.equal(C.dueCards(s, C.addDays(DAY, 1)).length, 30);
});
test('simulação cobre os temas até a prova sem mexer no estado', () => { const s = state(), b = JSON.stringify(s), r = C.simulate(s, DAY, 286); assert.ok(r.covered > 100); assert.ok(r.weight <= 1.0001); assert.equal(JSON.stringify(s), b); });
test('gabarito em pares, em tabela e com anulada', () => {
  assert.deepEqual(C.parseKey('1-A 2-C\n3) B  4 ANULADA'), { 1: 0, 2: 2, 3: 1, 4: -1 });
  assert.deepEqual(C.parseKey('1 2 3 4\nA B * D'), { 1: 0, 2: 1, 3: -1, 4: 3 });
  assert.deepEqual(C.parseKey('01. A\n02. E'), { 1: 0, 2: 4 });
});
test('prova: cabeçalho repetido, alternativas em várias linhas e lista no enunciado', () => {
  const h = 'PROCESSO SELETIVO 2026';
  const t = `${h}\nQUESTÃO 1\nPaciente com sepse e choque séptico, lactato alto. Qual a con-\nduta?\n(A) Noradrenalina\nem veia periférica\n(B) Observar\n(C) Alta\n(D) Dieta\n${h}\nQUESTÃO 2\nConsidere:\n1. Dengue com sinais de alarme\n2. Dengue grave\nAssinale a correta.\nA) Apenas 1\nB) Apenas 2\nC) Ambas\nD) Nenhuma\n${h}\nPágina 2 de 9\nQUESTÃO 3\nEnunciado da terceira questão aqui.\na) um\nb) dois\n${h}`;
  const r = C.parseExam(t, '1-A 2-C 3-X'); assert.equal(r.length, 3);
  assert.match(r[0].stem, /Qual a conduta\?$/); assert.equal(r[0].options[0], 'Noradrenalina em veia periférica'); assert.equal(r[0].topic, 'cm.sep');
  assert.match(r[1].stem, /2\. Dengue grave/); assert.equal(r[1].answer, 2); assert.ok(r[2].annulled); assert.equal(r[2].answer, null); assert.ok(!JSON.stringify(r).includes(h));
});
test('prova numerada sem a palavra questão', () => { const r = C.parseExam('1. Primeira pergunta da prova?\nA) x\nB) y\n2. Segunda pergunta da prova?\nA) x\nB) y', ''); assert.deepEqual(r.map(x => x.n), [1, 2]); });
test('cartões do Anki', () => assert.deepEqual(C.parseCards('#separator:tab\nfrente<br>x\t<b>verso</b>\na;b'), [{ front: 'frente\nx', back: 'verso' }, { front: 'a', back: 'b' }]));
test('conteúdo inicial aponta para temas que existem', () => { D.STARTER_CARDS.concat(D.STARTER_QUESTIONS).forEach(x => assert.ok(C.TOPIC[x.topic], x.topic)); D.STARTER_QUESTIONS.forEach(x => assert.ok(x.options[x.answer])); });

test('o que mais cai: conta por banca e edição, ignora questão própria', () => {
  const s = state(); const e = (id, t, board, year) => q(id, t, { exam: true, board, year });
  s.questions = [e('1', 'cm.sep', 'enare', 2025), e('2', 'cm.sep', 'enare', 2024), e('3', 'go.hpp', 'enare', 2025), e('4', null, 'enare', 2025), e('5', 'cm.ic', 'usp-sp', 2025), q('6', 'cm.ic', { board: 'enare' })];
  const r = C.incidence(s, ['enare']); assert.equal(r.total, 4); assert.equal(r.known, 3); assert.equal(r.exams, 2);
  assert.deepEqual([r.topics[0].id, r.topics[0].n, r.topics[0].exams], ['cm.sep', 2, 2]); assert.ok(Math.abs(r.topics.at(-1).cum - 100) < 1e-9); assert.equal(C.incidence(s, []).known, 0);
});
test('habilidades sugeridas pelo texto', () => {
  const g = stem => C.guessAbilities({ stem }).map(a => a.t);
  assert.deepEqual(g('Mulher de 70 anos com fraqueza. Potássio de 7,8 mEq/L no exame. Qual é a primeira medida?'), ['diagnostico', 'exame', 'conduta']);
  assert.ok(g('O desfecho ocorreu em 10% e 6% dos grupos. Qual é o NNT?').includes('calculo'));
  assert.deepEqual(g('Sobre o SUS, assinale a alternativa correta:'), ['conceito']);
  D.STARTER_QUESTIONS.forEach(x => assert.ok(C.abilitiesOf(x).length >= 1));
  assert.deepEqual(C.abilitiesOf({ stem: 'x', abilities: [{ t: 'conduta', name: 'Dose' }] }), [{ t: 'conduta', name: 'Dose' }]);
});
test('avaliar habilidades define a confiança e aponta o ponto fraco do tema', () => {
  const s = state(), x = q('a', 'cm.dhe', { stem: 'Mulher com potássio de 7,8 mEq/L. Qual a conduta?' }), a = { qid: 'a', topic: 'cm.dhe', correct: true, date: DAY, ts: 1 };
  s.questions = [x]; s.attempts = [a]; C.rateAbility(a, x, 'all', 'seguro'); assert.equal(a.conf, 'seguro'); assert.equal(C.weakAbilities(s).length, 0);
  C.rateAbility(a, x, a.sk.findIndex(k => k.t === 'conduta'), 'dificuldade'); assert.equal(a.conf, 'dificuldade');
  assert.deepEqual(C.weakAbilities(s, 'cm.dhe').map(w => w.t), ['conduta']); assert.equal(C.redoDue(s, C.addDays(DAY, 10)).length, 1);
  a.correct = false; a.conf = null; C.rateAbility(a, x, 0, 'duvida'); assert.equal(a.conf, null);
});
test('caderno de erros mostra só o que ainda está errado', () => {
  const s = state({ questions: [q('a', 'cm.ic'), q('b', 'cm.ic')] }); s.attempts = [{ qid: 'a', correct: false, ts: 1, topic: 'cm.ic', date: DAY }, { qid: 'b', correct: false, ts: 2, topic: 'cm.ic', date: DAY }, { qid: 'a', correct: true, ts: 3, topic: 'cm.ic', date: DAY }];
  assert.deepEqual(C.openErrors(s).map(e => e.q.id), ['b']);
});
