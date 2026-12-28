/* Provas oficiais, escolha de temas e foco. Nada aqui usa a internet. */
const test = require('node:test'), assert = require('node:assert/strict');
const C = require('../web/core.js'), D = require('../web/data.js'), P = require('../provas.js'), TEMAS = require('../provas-temas.json');
const d0 = '2026-03-02'; // segunda
const q = (id, topic, x) => Object.assign({ id, topic, stem: 'x', options: ['a', 'b', 'c', 'd'], answer: 0 }, x);
const state = x => Object.assign(C.emptyState(), { profile: { name: '', boards: [{ id: 'usp', name: 'USP', date: '2026-11-20' }], current: 55, target: 80, minutes: Array(7).fill(180), self: {}, created: d0, load: 1 }, diag: { skipped: true } }, x);
const run = (S, days) => C.simulate(S, d0, days).days.flatMap(p => p.blocks);

test('catálogo: endereços do Inep, ids únicos e temas que existem', () => {
  const ids = P.CAT.provas.map(p => p.id); assert.equal(new Set(ids).size, ids.length);
  for (const p of P.CAT.provas) {
    for (const u of [p.prova, p.gabarito]) assert.ok(new URL(u, P.CAT.base).href.startsWith('https://download.inep.gov.br/'), u);
    const t = TEMAS[p.id]; assert.ok(Object.keys(t).length >= 85, p.id);
    for (const [n, id] of Object.entries(t)) { assert.ok(+n >= 1 && +n <= 100); assert.ok(C.TOPIC[id], `${p.id}:${n} ${id}`); }
  }
  assert.equal(P.pdfDe('/d', '../../etc/passwd'), null); assert.ok(P.pdfDe('/d', ids[0]).endsWith(ids[0] + '.pdf'));
});

const item = (str, x, y, width = str.length * 5) => ({ str, width, height: 10, transform: [10, 0, 0, 10, x, y], fontName: 'f' });
test('página em duas colunas é lida uma coluna de cada vez', () => {
  const it = []; ['QUESTÃO 1', 'esquerda um', 'esquerda dois', 'esquerda tres', 'esquerda quatro'].forEach((s, i) => it.push(item(s, 40, 700 - i * 14)));
  ['QUESTÃO 2', 'direita um', 'direita dois', 'direita tres', 'direita quatro'].forEach((s, i) => it.push(item(s, 320, 700 - i * 14)));
  const t = C.pageText(it.sort((a, b) => b.transform[5] - a.transform[5]), 595);
  assert.ok(t.indexOf('esquerda quatro') < t.indexOf('QUESTÃO 2'), t); assert.ok(t.indexOf('QUESTÃO 2') < t.indexOf('direita um'));
});
test('gabarito: aceita “Anulada” escrita de qualquer jeito', () => {
  const k = C.parseKey('1 A\n2 Anulada\n3 ANULADA\n4 D'); assert.equal(k[1], 0); assert.equal(k[2], -1); assert.equal(k[3], -1); assert.equal(k[4], 3);
});
test('prova só monta com resposta oficial, sem anulada e com o tema revisado', () => {
  const caso = n => `QUESTÃO ${n}\nPaciente de ${n} anos chega ao pronto atendimento com dor. Qual é a conduta correta?\n(A) um\n(B) dois\n(C) tres\n(D) quatro\n`;
  const r = P.montar({ id: 'enamed-2026', board: 'enamed', also: ['enare'], ano: 2026 }, [caso(1) + caso(2) + caso(3)], ['1 B\n2 Anulada\n3 D']);
  assert.deepEqual(r.questoes.map(x => [x.n, x.answer, x.topic]), [[1, 1, TEMAS['enamed-2026'][1]], [3, 3, TEMAS['enamed-2026'][3]]]); assert.equal(r.anuladas, 1); assert.equal(r.questoes[0].id, 'inep:enamed-2026:1');
});

test('prova que vale para mais de uma banca conta para todas elas', () => {
  const l = Array.from({ length: 50 }, (_, i) => q('q' + i, 'go.part', { exam: true, board: 'enamed', also: ['enare'], src: 'x', year: 2026 }));
  const w = b => C.weights(state({ questions: l, profile: { ...state().profile, boards: [{ id: b, name: b, date: '' }] } }))['go.part'];
  const base = b => C.weights(state({ profile: { ...state().profile, boards: [{ id: b, name: b, date: '' }] } }))['go.part'];
  assert.ok(w('enare') > base('enare') * 1.5); assert.ok(w('enamed') > base('enamed') * 1.5); assert.equal(w('usp'), base('usp'));
  assert.equal(C.incidence({ questions: l }, ['enare']).known, 50);
});

test('tema fora do plano não aparece em lugar nenhum e volta quando ela quiser', () => {
  const off = Object.fromEntries(C.TOPICS.filter(t => t.area === 'PREV' || t.id === 'cm.has').map(t => [t.id, 1]));
  const bad = q('e1', 'cm.has'), S = state({ off, questions: [bad, q('e2', 'cm.dm')], cards: [C.newCard('cm.has', 'a', 'b'), C.newCard('cm.dm', 'a', 'b')], topics: { 'cm.has': { step: 0, last: '2026-02-20', next: '2026-02-22', times: 1 } }, attempts: ['e1', 'e2'].map((id, i) => ({ id: 'a' + i, qid: id, topic: i ? 'cm.dm' : 'cm.has', correct: false, date: '2026-02-20', ts: 1 })) });
  const seen = run(S, 200).map(b => b.topic).filter(Boolean); assert.ok(seen.length > 100); assert.ok(!seen.some(t => off[t]));
  assert.deepEqual(C.redoDue(S, d0).map(x => x.id), ['e2']); assert.equal(C.dueCards(S, d0).length, 1);
  const r = C.schedule(S, d0); assert.equal(r.off, Object.keys(off).length); assert.ok(r.offWeight > 0.1); assert.equal(r.short, false); assert.equal(r.extra, null);
  S.off = {}; assert.ok(run(S, 200).some(b => off[b.topic]));
});

test('foco: a área escolhida vem primeiro nos temas novos, só até a data', () => {
  const S = state({ focus: { area: 'PED', until: C.addDays(d0, 13) } }), days = C.simulate(S, d0, 60).days;
  const fresh = (a, b) => days.slice(a, b).flatMap(p => p.blocks.filter(x => x.type === 'new')).map(b => C.TOPIC[b.topic].area);
  assert.ok(fresh(0, 14).length > 10); assert.ok(fresh(0, 7).every(a => a === 'PED')); assert.ok(new Set(fresh(14, 40)).size >= 3);
  assert.ok(days[0].blocks.find(b => b.type === 'new').why.includes('Você pediu foco em Pediatria'));
  S.off = Object.fromEntries(C.TOPICS.filter(t => t.area === 'PED').map(t => [t.id, 1])); // foco numa área toda fora do plano não trava o dia
  assert.ok(C.buildPlan(S, d0).blocks.some(b => b.type === 'new'));
});
test('foco não segura as revisões das outras áreas', () => {
  const S = state({ focus: { area: 'PED', until: C.addDays(d0, 13) }, topics: { 'cm.has': { step: 0, last: C.addDays(d0, -3), next: d0, times: 1 } } });
  assert.ok(C.simulate(S, d0, 2).days.flatMap(p => p.blocks).some(b => b.type === 'review' && b.topic === 'cm.has'));
});
test('treino por tema: novas primeiro e, entre elas, as das bancas dela', () => {
  const S = state({ questions: [q('ia', 'cm.has'), q('outra', 'cm.has', { exam: true, board: 'revalida', year: 2025 }), q('velha', 'cm.has', { exam: true, board: 'usp', year: 2020 }), q('nova', 'cm.has', { exam: true, board: 'usp', year: 2025 }), q('feita', 'cm.has', { exam: true, board: 'usp', year: 2026 })], attempts: [{ id: 'a', qid: 'feita', topic: 'cm.has', correct: true, date: d0, ts: 5 }] });
  assert.deepEqual(C.pickForTopic(S, 'cm.has', 9).map(x => x.id), ['nova', 'velha', 'outra', 'ia', 'feita']);
});
