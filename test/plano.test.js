const test = require('node:test'), assert = require('node:assert/strict');
const C = require('../web/core.js'), D = require('../web/data.js'), G = require('../web/guia.js');
const DAY = '2026-12-28'; // segunda
const state = (p = {}, o = {}) => Object.assign(C.emptyState(), { profile: Object.assign({ name: 'T', boards: [{ id: 'enare', name: 'ENARE', date: '2027-10-10' }], current: 55, target: 80, minutes: [120, 180, 180, 180, 180, 180, 240], self: {}, created: DAY }, p) }, o);
const board = date => [{ id: 'enare', name: 'ENARE', date }];
const hits = (topic, n, ok, date = DAY, o = {}) => Array.from({ length: n }, (_, i) => Object.assign({ id: topic + date + i, qid: null, topic, correct: i < ok, date, ts: i }, o));
const min = p => p.blocks.reduce((s, b) => s + b.min, 0);
const areaSum = (w, a) => C.TOPICS.filter(t => t.area === a).reduce((s, t) => s + w[t.id], 0);

test('todo tema tem roteiro', () => { C.TOPICS.forEach(t => assert.ok(G[t.id]?.length >= 3, t.id)); assert.equal(Object.keys(G).length, C.TOPICS.length); });
test('questões de exemplo: 10 por área, sem repetição', () => {
  C.AREAS.forEach(a => assert.equal(D.STARTER_QUESTIONS.filter(q => C.TOPIC[q.topic].area === a.id).length, 10));
  assert.equal(new Set(D.STARTER_QUESTIONS.map(q => q.stem)).size, D.STARTER_QUESTIONS.length);
});
test('peso das áreas segue a banca, faz média entre bancas e usa a geral quando falta', () => {
  const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} ${b}`);
  near(areaSum(C.weights(state()), 'CM'), 0.362);
  near(areaSum(C.weights(state({ boards: [{ id: 'enare', date: '' }, { id: 'uerj', date: '' }] })), 'CIR'), (0.158 + 0.241) / 2);
  near(areaSum(C.weights(state({ boards: [{ id: 'x-1', date: '' }] })), 'PREV'), 0.145);
  for (const [k, v] of Object.entries(D.REF.boards)) { assert.ok(Math.abs(v.reduce((a, b) => a + b, 0) - 100) < 0.25, k); assert.ok(D.BOARDS.some(b => b.id === k), k); }
});
test('acerto no chute vale menos e volta em 10 dias', () => {
  const a = state(), b = state(); a.attempts = hits('cm.ic', 6, 6); b.attempts = hits('cm.ic', 6, 6, DAY, { guess: true });
  assert.ok(C.mastery(b, DAY).value['cm.ic'] < C.mastery(a, DAY).value['cm.ic'] - 0.2);
  const s = state(); s.questions = [{ id: 'q', topic: 'cm.ic', stem: 's', options: ['a', 'b'], answer: 0 }]; s.attempts = [{ id: 'z', qid: 'q', topic: 'cm.ic', correct: true, guess: true, date: DAY, ts: 1 }];
  assert.equal(C.redoDue(s, C.addDays(DAY, 9)).length, 0); assert.equal(C.redoDue(s, C.addDays(DAY, 10)).length, 1);
});
test('resultado numa área corrige os temas dela ainda não medidos, e só os dela', () => {
  const s = state(), a = C.mastery(s, DAY).value; s.attempts = hits('ped.kaw', 5, 0).concat(hits('ped.diar', 5, 0)); const b = C.mastery(s, DAY).value;
  assert.ok(b['ped.imun'] < a['ped.imun'] - 0.1); assert.equal(b['cm.ic'], a['cm.ic']);
});
test('fases andam até a prova', () => {
  const s = state(), seq = []; for (let d = DAY; d <= '2027-10-10'; d = C.addDays(d, 1)) { const f = C.phaseOf(s, d).id; if (seq.at(-1) !== f) seq.push(f); }
  assert.deepEqual(seq, ['base', 'aprof', 'final', 'vespera', 'prova']);
  assert.equal(C.phaseOf(state({ boards: board('') }), DAY).id, 'base'); assert.equal(C.phaseOf(state({ boards: board('2027-01-07') }), DAY).id, 'final');
});
test('plano cabe no tempo em toda fase, sem tema repetido, e some no dia da prova', () => {
  for (const m of [10, 25, 30, 45, 60, 75, 90, 120, 180, 300, 600]) for (const d of ['2027-02-01', '2027-08-01', '2027-09-25', '2027-10-08', '2027-10-09', '2027-10-10']) {
    const s = state({ minutes: Array(7).fill(m) }); s.questions = D.STARTER_QUESTIONS.map((q, i) => ({ id: 'q' + i, ...q })); s.cards = D.STARTER_CARDS.map(c => C.newCard(c.topic, c.front, c.back));
    ['cm.ic', 'go.hpp', 'ped.imun', 'cir.hda', 'cm.sep'].forEach(t => { s.topics[t] = { step: 0, last: '2027-01-20', next: '2027-01-22', times: 1 }; }); s.attempts = hits('cm.ic', 10, 2, C.addDays(d, -5));
    const p = C.buildPlan(s, d), t = p.blocks.map(b => b.topic).filter(Boolean);
    assert.ok(min(p) <= m, `${d} ${m}: ${min(p)}`); assert.equal(new Set(t).size, t.length); assert.ok(p.blocks.every(b => b.min >= 5));
    if (d === '2027-10-10') assert.equal(p.blocks.length, 0); if (d === '2027-10-09') { assert.ok(min(p) <= 60); assert.ok(p.blocks.every(b => b.type !== 'new' && b.type !== 'boost' && b.type !== 'mock')); }
    if (d === '2027-09-25') assert.ok(p.blocks.every(b => b.type !== 'new'));
  }
});
test('uma hora por dia ainda cobre quase todo o peso da prova', () => { const r = C.schedule(state({ minutes: Array(7).fill(60) }), DAY); assert.ok(r.weight > 0.9, String(r.weight)); });
test('cronograma: semanas em ordem, sem mexer no estado, e diz quanto falta de tempo', () => {
  const s = state({ minutes: Array(7).fill(45) }), b = JSON.stringify(s), r = C.schedule(s, DAY); assert.equal(JSON.stringify(s), b);
  r.weeks.forEach((w, i) => { assert.equal(C.parse(w.from).getDay(), 1); if (i) assert.equal(w.from, C.addDays(r.weeks[i - 1].from, 7)); });
  if (r.weight < 0.95 && r.extra) assert.ok(C.simulate(s, DAY, 286, r.extra).weight >= 0.95);
});
test('plantão e ritmo mudam o tempo do dia', () => {
  const s = state(); s.exc['2026-12-29'] = 0; assert.equal(C.minutesFor(s, '2026-12-29'), 0); assert.equal(C.buildPlan(s, '2026-12-29').blocks.length, 0);
  s.profile.load = 0.75; assert.equal(C.minutesFor(s, DAY), 135); s.exc[DAY] = 300; assert.equal(C.minutesFor(s, DAY), 300);
});
test('tema já dominado pula a teoria; tema travado volta a ela', () => {
  const s = state({ target: 70 }, { pins: { 'cm.ic': 1 } }); s.attempts = hits('cm.ic', 12, 12); const c = C.buildPlan(s, DAY).blocks.find(b => b.topic === 'cm.ic'); assert.equal(c.type, 'check');
  const t = state({}, { topics: { 'cm.ic': { step: 0, last: '2026-12-20', next: '2026-12-22', times: 2 } } }); t.attempts = hits('cm.ic', 10, 3, '2026-12-20');
  const d = C.buildPlan(t, DAY).blocks.find(b => b.topic === 'cm.ic'); assert.ok(d.deep); assert.match(d.why, /30%/);
});
test('adiantar põe o tema no próximo plano', () => { const s = state({}, { pins: { 'cir.ctx': 1 } }); assert.ok(C.buildPlan(s, DAY).blocks.some(b => b.topic === 'cir.ctx')); C.completeTopic(s, 'cir.ctx', DAY); assert.deepEqual(s.pins, {}); });
test('intervalo da revisão: pula etapa quando vai muito bem e nunca passa da prova', () => {
  const s = state(); s.attempts = hits('cm.ic', 10, 9); assert.deepEqual([C.completeTopic(s, 'cm.ic', DAY).why, s.topics['cm.ic'].next], ['forte', C.addDays(DAY, 7)]);
  const p = state({ boards: board('2027-01-20') }, { topics: { 'cm.ic': { step: 2, last: DAY, next: DAY, times: 3 } } }); C.completeTopic(p, 'cm.ic', DAY); assert.equal(p.topics['cm.ic'].next, '2027-01-18');
});
test('ir mal num tema já visto adianta a revisão e registra o motivo', () => {
  const s = state({}, { topics: { 'cm.ic': { step: 3, last: DAY, next: '2027-02-10', times: 4 } } }); s.attempts = hits('cm.ic', 6, 2);
  assert.equal(C.adaptAfter(s, ['cm.ic', 'cm.ic', null, 'cm.has'], DAY).length, 1); assert.equal(s.topics['cm.ic'].next, C.addDays(DAY, 2)); assert.match(s.log[0].text, /10\/02 para 30\/12: 33%/);
  assert.equal(C.adaptAfter(s, ['cm.ic'], DAY).length, 0);
});
test('diagnóstico: 5 por área, temas diferentes, só questão que dá para corrigir', () => {
  const s = state(); s.questions = D.STARTER_QUESTIONS.map((q, i) => ({ id: 'q' + i, ...q })); s.questions[0].answer = null;
  const l = C.diagnostic(s); assert.equal(l.length, 25); assert.equal(new Set(l.map(q => q.topic)).size, 25); assert.ok(!l.includes(s.questions[0]));
  C.AREAS.forEach(a => assert.equal(l.filter(q => C.TOPIC[q.topic].area === a.id).length, 5));
});
test('balanço da semana conta o feito, ignora antes do começo e só compara com dados', () => {
  const s = state({ created: '2026-12-30' }); s.plans['2026-12-30'] = { blocks: [{ min: 60, done: true, topic: 'cm.ic' }, { min: 120, done: false }] }; s.attempts = hits('cm.ic', 25, 20, '2026-12-30');
  const r = C.weekReport(s, DAY, '2026-12-31'); assert.deepEqual([r.done, r.due, r.active, r.study, r.n, r.trend], [60, 180, 1, 1, 25, null]); assert.deepEqual(r.topics, ['cm.ic']);
  s.attempts.push(...hits('cm.ic', 20, 10, '2026-12-22')); assert.ok(Math.abs(C.weekReport(s, DAY, '2026-12-31').trend - 30) < 1e-9);
});
test('ritmo: propõe aliviar com dados, respeita a resposta dela e não insiste', () => {
  const s = state(), d = C.addDays(DAY, 14); assert.equal(C.loadAdvice(s, C.addDays(DAY, 3)), null);
  for (let i = 0; i < 14; i++) s.plans[C.addDays(DAY, i)] = { blocks: [{ min: 90, done: true }, { min: 90, done: false }] };
  assert.equal(C.loadAdvice(s, d).to, 0.6); s.loadTs = C.parse(d).getTime(); assert.equal(C.loadAdvice(s, C.addDays(d, 5)), null);
  s.checkins = [{ week: d, date: d, ts: s.loadTs + 1, feel: 'pesada' }]; assert.equal(C.loadAdvice(s, d).to, 0.6); s.checkins[0].feel = 'leve'; assert.equal(C.loadAdvice(s, d), null);
  Object.values(s.plans).forEach(p => p.blocks.forEach(b => { b.done = true; })); assert.equal(C.loadAdvice(s, d).to, 1.15); s.checkins[0].feel = 'pesada'; assert.equal(C.loadAdvice(s, d).to, 0.85); s.checkins[0].feel = 'certa'; assert.equal(C.loadAdvice(s, d), null);
});
test('leituras só aparecem com dados e apontam o motivo certo', () => {
  const s = state(), ids = () => C.insights(s, DAY).map(i => i.id); assert.deepEqual(ids(), ['ganho']);
  s.attempts = hits('cm.ic', 12, 4, DAY, { skill: 'leitura', secs: 200 }).concat(hits('go.hpp', 20, 20, DAY, { guess: true, secs: 200 })); s.topics['cm.ic'] = { step: 0, last: DAY, next: DAY, times: 3 };
  const l = ids(); ['travado', 'motivo', 'chute', 'tempo'].forEach(x => assert.ok(l.includes(x), x + ' ' + l)); assert.match(C.insights(s, DAY).find(i => i.id === 'motivo').text, /exceto/);
});
test('feedback da sessão compara com o histórico do tema', () => {
  const s = state(); s.attempts = hits('cm.ic', 10, 5, '2026-12-01'); const rows = hits('cm.ic', 5, 5, DAY).map(a => ({ a, q: { topic: 'cm.ic' } })); s.attempts.push(...rows.map(r => r.a));
  assert.match(C.sessionFeedback(s, rows, DAY)[0], /50 pontos acima .* 50%/); assert.deepEqual(C.sessionFeedback(s, [], DAY), []);
});
test('dados antigos, sem os campos novos, continuam abrindo', () => {
  const s = state(); ['exc', 'pins', 'guide', 'log', 'checkins', 'diag', 'loadTs'].forEach(k => delete s[k]);
  assert.ok(C.buildPlan(s, DAY).blocks.length); assert.ok(C.schedule(s, DAY).covered); C.weekReport(s, DAY, DAY); C.insights(s, DAY); C.loadAdvice(s, DAY); C.completeTopic(s, 'cm.ic', DAY); C.adaptAfter(s, ['cm.ic'], DAY);
});
test('fila grande de revisões ganha mais espaço no dia', () => {
  const mk = n => { const s = state(); C.TOPICS.slice(0, n).forEach(t => { s.topics[t.id] = { step: 1, last: '2026-12-10', next: '2026-12-20', times: 2 }; }); return C.buildPlan(s, DAY).blocks.filter(b => b.type === 'review').length; };
  assert.equal(mk(9), 3); assert.equal(mk(12), 5);
});
test('tema que segue difícil espaça, e a melhora conta logo', () => {
  const s = state(), gaps = []; let d = DAY;
  for (let i = 0; i < 4; i++) { s.attempts.push(...hits('cm.ic', 6, 2, d)); C.completeTopic(s, 'cm.ic', d); gaps.push(C.diffDays(d, s.topics['cm.ic'].next)); d = s.topics['cm.ic'].next; }
  assert.deepEqual(gaps, [2, 4, 7, 7]); s.attempts.push(...hits('cm.ic', 8, 8, d)); assert.equal(C.completeTopic(s, 'cm.ic', d).why, 'forte'); assert.equal(s.topics['cm.ic'].fails, 0);
});
test('concluir tema fraco sem questões novas não o empurra para longe', () => {
  const s = state({}, { topics: { 'cm.pac': { step: 3, last: '2026-12-01', next: DAY, times: 4 } } }); s.attempts = hits('cm.pac', 10, 5, '2026-12-01');
  assert.deepEqual([C.completeTopic(s, 'cm.pac', DAY).why, s.topics['cm.pac'].next], ['semprova', C.addDays(DAY, 7)]);
  const t = state({}, { topics: { 'cm.pac': { step: 2, last: '2026-12-01', next: DAY, times: 4 } } }); t.attempts = hits('cm.pac', 10, 8, '2026-12-01'); assert.equal(C.completeTopic(t, 'cm.pac', DAY).why, 'normal'); assert.equal(t.topics['cm.pac'].next, C.addDays(DAY, 45));
});
