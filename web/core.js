/* Motor do Rota Residência: plano diário, domínio por tema, revisões e leitura de provas.
   Sem DOM aqui, para poder ser testado no Node. */
(function (root) {
  'use strict';

  const DATA = typeof require !== 'undefined' && typeof module !== 'undefined' ? require('./data.js') : root.DATA;
  const TOPICS = DATA.TOPICS;
  const TOPIC = Object.fromEntries(TOPICS.map(t => [t.id, t]));
  const AREAS = DATA.AREAS;

  const REVIEW_STEPS = [2, 7, 20, 45, 90];
  const NEW_CARDS_PER_DAY = 15;
  const PRIOR_STRENGTH = 6;       // quantas questões "vale" a autoavaliação inicial
  const INCIDENCE_PRIOR = 400;    // quantas questões "vale" a estimativa inicial de incidência
  const AREA_PRIOR = 12;          // quantas questões da área são precisas para pesar igual à autoavaliação
  const MIN_PER_Q = 2;

  /* ---------- datas (sempre no fuso local, formato AAAA-MM-DD) ---------- */
  const pad = n => String(n).padStart(2, '0');
  const fmt = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const parse = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d, 12); };
  const today = () => fmt(new Date());
  const addDays = (s, n) => { const d = parse(s); d.setDate(d.getDate() + n); return fmt(d); };
  const diffDays = (a, b) => Math.round((parse(b) - parse(a)) / 864e5);
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

  function emptyState() {
    return {
      v: 1, profile: null, questions: [], attempts: [], cards: [], external: [],
      topics: {}, relevance: {}, plans: {}, mocks: [], notes: [],
      exc: {}, pins: {}, off: {}, focus: null, qfix: {}, guide: {}, log: [], checkins: [], diag: null, loadTs: 0
    };
  }

  /* ---------- exames ---------- */
  function nextExam(state, date) {
    const l = (state.profile?.boards || []).filter(b => b.date && b.date >= date).sort((a, b) => a.date < b.date ? -1 : 1);
    return l[0] || null;
  }

  // uma prova pode valer para mais de uma banca: a do ENAMED 2025 também foi a do Revalida, e o ENARE usa a nota do ENAMED
  const ofBoard = (q, ids) => ids.has(q.board) || (q.also || []).some(b => ids.has(b));
  const myBoards = state => new Set((state.profile?.boards || []).map(b => b.id));
  const isOff = (state, id) => !!state.off?.[id];
  const focusOn = (state, date) => state.focus && state.focus.until >= date && AREAS.some(a => a.id === state.focus.area) ? state.focus : null;

  /* ---------- peso de cada tema na prova ---------- */
  // média das bancas escolhidas; a que não está no levantamento usa a média geral
  function areaShares(state) {
    const bs = state.profile?.boards || [], l = (bs.length ? bs : [{}]).map(b => DATA.REF.boards[b.id] || DATA.REF.avg);
    const m = AREAS.map((_, i) => l.reduce((s, r) => s + r[i], 0) / l.length), t = m.reduce((a, b) => a + b, 0);
    return Object.fromEntries(AREAS.map((a, i) => [a.id, m[i] / t]));
  }
  function weights(state) {
    const w = {}, share = areaShares(state);
    for (const a of AREAS) {
      const ts = TOPICS.filter(t => t.area === a.id);
      const rel = t => state.relevance[t.id] || t.rel;
      const sum = ts.reduce((s, t) => s + rel(t), 0);
      ts.forEach(t => { w[t.id] = share[a.id] * rel(t) / sum; });
    }
    // Provas importadas das bancas escolhidas corrigem a estimativa inicial.
    const ids = myBoards(state), qs = state.questions.filter(q => q.exam && TOPIC[q.topic] && ofBoard(q, ids));
    if (qs.length) {
      const c = {};
      qs.forEach(q => { c[q.topic] = (c[q.topic] || 0) + 1; });
      for (const id in w) w[id] = (INCIDENCE_PRIOR * w[id] + (c[id] || 0)) / (INCIDENCE_PRIOR + qs.length);
    }
    return w;
  }

  /* ---------- domínio por tema (0 a 1) ---------- */
  function mastery(state, date) {
    const p = state.profile || {};
    const base = (p.current ?? 55) / 100;
    const out = {}, n = {}, ok = {}, raw = {};
    const add = (topic, total, correct, day) => {
      if (!TOPIC[topic]) return;
      const k = Math.pow(0.5, Math.max(0, diffDays(day, date)) / 60); // meia-vida de 60 dias
      n[topic] = (n[topic] || 0) + total * k;
      ok[topic] = (ok[topic] || 0) + correct * k;
      raw[topic] = (raw[topic] || 0) + total;
    };
    state.attempts.forEach(a => {
      // acertar com dificuldade vale menos do que acertar com segurança
      const v = a.correct ? (a.guess ? 0.3 : a.conf === 'dificuldade' ? 0.6 : a.conf === 'duvida' ? 0.8 : 1) : 0;
      add(a.topic, 1, v, a.date);
    });
    state.external.forEach(e => add(e.topic, e.total, e.correct - 0.7 * (e.guess || 0), e.date));
    const an = {}, ao = {};
    for (const id in n) { const a = TOPIC[id].area; an[a] = (an[a] || 0) + n[id]; ao[a] = (ao[a] || 0) + ok[id]; }
    for (const t of TOPICS) {
      const self = p.self?.[t.area] ?? 3;
      const guess = Math.min(0.95, Math.max(0.1, base + (self - 3) * 0.08));
      // o resultado nos outros temas da área corrige a autoavaliação deste
      const p0 = (AREA_PRIOR * guess + (ao[t.area] || 0) - (ok[t.id] || 0)) / (AREA_PRIOR + (an[t.area] || 0) - (n[t.id] || 0));
      out[t.id] = (PRIOR_STRENGTH * p0 + (ok[t.id] || 0)) / (PRIOR_STRENGTH + (n[t.id] || 0));
    }
    return { value: out, count: raw };
  }

  function estimate(state, date) {
    const w = weights(state), m = mastery(state, date).value;
    return 100 * TOPICS.reduce((s, t) => s + w[t.id] * m[t.id], 0);
  }

  function context(state, date) {
    const m = mastery(state, date);
    return { w: weights(state), m: m.value, n: m.count };
  }

  function priority(state, ctx, id) {
    const target = (state.profile?.target ?? 80) / 100;
    const gap = 1 - ctx.m[id];
    return ctx.w[id] * gap * (ctx.m[id] >= target ? 0.4 : 1);
  }

  /* ---------- questões ---------- */
  const gradable = q => Number.isInteger(q.answer) && q.options.length > 1;

  function lastAttempts(state) {
    const m = {};
    state.attempts.forEach(a => { if (a.qid) m[a.qid] = a; });
    return m;
  }

  function redoDue(state, date) {
    const last = lastAttempts(state);
    return state.questions.filter(q => {
      const a = last[q.id];
      if (!a || !gradable(q) || isOff(state, q.topic)) return false;
      const wait = !a.correct ? 3 : a.guess || (a.conf && a.conf !== 'seguro') ? 10 : null;
      return wait !== null && addDays(a.date, wait) <= date;
    });
  }

  function pickForTopic(state, topic, n) {
    const last = lastAttempts(state), weak = new Set(weakAbilities(state, topic).map(a => a.t));
    const hits = q => weak.size ? abilitiesOf(q).filter(a => weak.has(a.t)).length : 0;
    const ids = myBoards(state), mine = q => q.exam ? ofBoard(q, ids) ? 2 : 1 : 0;
    // primeiro as nunca feitas; entre elas, as que treinam o ponto fraco, depois as das bancas dela e as mais novas
    return state.questions.filter(q => q.topic === topic && gradable(q))
      .sort((a, b) => (last[a.id]?.ts || 0) - (last[b.id]?.ts || 0) || hits(b) - hits(a) || mine(b) - mine(a) || (b.year || 0) - (a.year || 0))
      .slice(0, n);
  }

  function shuffle(a, rnd = Math.random) {
    a = a.slice();
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  }

  /* ---------- flashcards ---------- */
  function newCard(topic, front, back, extra) {
    return Object.assign({ id: uid(), topic, front, back, due: null, interval: 0, ease: 2.5, reps: 0, lapses: 0, first: null }, extra);
  }

  function dueCards(state, date) {
    const on = state.cards.filter(c => !isOff(state, c.topic));
    const rev = on.filter(c => c.due && c.due <= date).sort((a, b) => a.due < b.due ? -1 : a.due > b.due ? 1 : 0);
    const introduced = state.cards.filter(c => c.first === date).length;
    const fresh = on.filter(c => !c.due).slice(0, Math.max(0, NEW_CARDS_PER_DAY - introduced));
    return rev.concat(fresh);
  }

  // nota: 0 errei, 1 difícil, 2 bom, 3 fácil
  function gradeCard(card, g, date) {
    const c = Object.assign({}, card);
    if (!c.first) c.first = date;
    if (g === 0) {
      if (c.reps > 0) c.lapses++;
      c.reps = 0; c.interval = 0; c.ease = Math.max(1.3, c.ease - 0.2); c.due = date;
      return c;
    }
    if (c.reps === 0) c.interval = [0, 1, 1, 4][g];
    else if (c.reps === 1 && g === 2) c.interval = Math.max(3, c.interval + 1);
    else c.interval = Math.max(c.interval + 1, Math.round(c.interval * (g === 1 ? 1.2 : g === 2 ? c.ease : c.ease * 1.3)));
    if (g === 1) c.ease = Math.max(1.3, c.ease - 0.15);
    if (g === 3) c.ease = Math.min(3.2, c.ease + 0.1);
    c.interval = Math.min(c.interval, 180);
    c.reps++;
    c.due = addDays(date, c.interval);
    return c;
  }

  /* ---------- plano do dia ---------- */
  const PHASES = {
    base: { name: 'Base', text: 'Temas novos em primeiro lugar, com revisões no meio.' },
    aprof: { name: 'Aprofundamento', text: 'Metade do tempo para temas novos, o resto para revisão e pontos fracos.' },
    final: { name: 'Reta final', text: 'Simulado toda semana, erros e pontos fracos. O que faltar entra direto por questões.' },
    vespera: { name: 'Véspera', text: 'Só revisão leve. Descanso conta mais do que conteúdo agora.' },
    prova: { name: 'Dia da prova', text: 'Nada para estudar hoje.' }
  };
  function phaseOf(state, date) {
    const ex = nextExam(state, date);
    if (!ex) return Object.assign({ id: 'base', left: null }, PHASES.base);
    const total = Math.max(1, diffDays(state.profile.created, ex.date)), left = diffDays(date, ex.date);
    const fin = Math.min(30, Math.max(7, Math.round(total * 0.2))), deep = Math.min(90, Math.round(total * 0.3));
    const id = left === 0 ? 'prova' : left === 1 ? 'vespera' : left <= fin || total <= 30 ? 'final' : left <= fin + deep ? 'aprof' : 'base';
    return Object.assign({ id, left }, PHASES[id]);
  }

  const round5 = n => Math.round(n / 5) * 5;
  const weekStart = date => addDays(date, -((parse(date).getDay() + 6) % 7));
  function minutesFor(state, date) {
    if (state.exc && date in state.exc) return state.exc[date];   // plantão, viagem ou folga marcada
    return round5(((state.profile?.minutes || [])[parse(date).getDay()] || 0) * (state.profile?.load || 1));
  }

  function mockDue(state, date) {
    const ph = phaseOf(state, date).id;
    if (ph === 'vespera' || ph === 'prova') return false;
    const m = minutesFor(state, date), left = phaseOf(state, date).left;
    if (left !== null && left <= 3) return false;
    if (m < 60 || m < round5(Math.max(...state.profile.minutes) * (state.profile.load || 1))) return false;
    const last = state.mocks.length ? state.mocks[state.mocks.length - 1].date : state.profile.created;
    return diffDays(last, date) >= (ph === 'final' ? 7 : ph === 'aprof' ? 14 : 21);
  }

  const pc = x => Math.round(x * 100) + '%';
  const pc1 = x => (x * 100).toFixed(1).replace('.', ',') + '%';
  const br = d => d.slice(8) + '/' + d.slice(5, 7);

  function buildPlan(state, date, opt = {}) {
    const ctx = opt.ctx || context(state, date), ph = phaseOf(state, date).id;
    const total = ph === 'prova' ? 0 : ph === 'vespera' ? Math.min(60, minutesFor(state, date)) : minutesFor(state, date);
    const kept = opt.keep || [];
    const used = new Set(kept.map(b => b.topic).filter(Boolean));
    let left = total - kept.reduce((s, b) => s + b.min, 0);
    const blocks = [];
    const push = b => { blocks.push(Object.assign({ id: uid(), done: false }, b)); left -= b.min; if (b.topic) used.add(b.topic); };
    const has = type => kept.some(b => b.type === type);
    if (left < 10) return { date, total, phase: ph, blocks: kept.slice() };

    if (mockDue(state, date) && !has('mock')) {
      const bank = state.questions.filter(gradable).length, nq = Math.min(bank, 100, Math.max(20, Math.floor(total * 0.6 / MIN_PER_Q)));
      if (nq >= 20 && nq * MIN_PER_Q <= left) push({ type: 'mock', nq, min: nq * MIN_PER_Q, why: 'Treina tempo e resistência, e mostra em que área o plano deve mexer.' });
    }
    if (opt.sim) {
      // na previsão, reserva um pedaço do dia para o que só se conhece na hora
      if (total >= 60) push({ type: 'daily', min: round5(total * 0.2) });
    } else {
      const cards = dueCards(state, date).length;
      if (cards && !has('cards') && left >= 5) { push({ type: 'cards', min: Math.min(left, Math.max(5, Math.ceil(cards * 0.6)), Math.max(10, Math.round(total * 0.25))) }); blocks.unshift(blocks.pop()); }
      const redo = redoDue(state, date).length;
      if (redo && !has('redo') && left >= 10) {
        const nq = Math.min(redo, ph === 'final' ? 20 : 10, Math.floor(left / MIN_PER_Q));
        push({ type: 'redo', nq, min: Math.max(5, nq * MIN_PER_Q), why: 'Errou, chutou ou acertou com dúvida. Refazer agora fixa o que faltou.' });
      }
    }

    const pr = id => priority(state, ctx, id) * (state.pins?.[id] && !state.topics[id] ? 20 : 1);
    const stat = id => `Pesa cerca de ${pc1(ctx.w[id])} da prova e seu domínio está em ${pc(ctx.m[id])}.`;
    const review = id => {
      const { n, acc } = topicAccuracy(state, id, addDays(date, -30)), t = state.topics[id];
      if (n >= 8 && acc < 0.5 && left >= 45) return { type: 'review', deep: true, topic: id, min: 45, nq: 10, why: `Você acertou ${pc(acc)} nas últimas ${n} questões deste tema. Volte à teoria antes de fazer mais.` };
      return { type: 'review', topic: id, min: Math.min(25, left), nq: left >= 25 ? 10 : 8, why: `Revisão marcada para ${br(t.next)}. Você viu este tema em ${br(t.last)}.${n ? ` Acertou ${pc(acc)} em ${n} ${n === 1 ? 'questão' : 'questões'} no último mês.` : ''}` };
    };
    // Revisões vencidas têm teto, para o conteúdo novo sempre andar.
    const focus = focusOn(state, date), fTxt = focus ? `Você pediu foco em ${AREAS.find(a => a.id === focus.area).name} até ${br(focus.until)}. ` : '';
    const due = Object.keys(state.topics).filter(id => TOPIC[id] && !isOff(state, id) && state.topics[id].next <= date && !used.has(id))
      .sort((a, b) => pr(b) - pr(a));
    const fresh = TOPICS.filter(t => !state.topics[t.id] && !used.has(t.id) && !isOff(state, t.id)).map(t => t.id).sort((a, b) => pr(b) - pr(a));
    const isRev = b => b.type === 'review', cap = due.length >= 10 ? 0.75 : ph === 'final' || ph === 'aprof' ? 0.6 : 0.5; // fila grande ganha mais espaço até baixar
    let revLeft = fresh.length ? Math.max(25, total * cap) - kept.filter(isRev).reduce((s, b) => s + b.min, 0) : Infinity;
    // Em dia curto não cabem os dois: um dia é de revisão, o outro de tema novo.
    if (total < 90 && fresh.length && ph !== 'final' && ph !== 'vespera' && diffDays('2026-01-01', date) % 2 === 0) revLeft = 0;
    while (due.length && left >= 25 && revLeft >= 25) { const b = review(due.shift()); push(b); revLeft -= b.min; }
    if (ph === 'vespera') return { date, total, phase: ph, blocks: kept.concat(blocks) };

    const areasToday = {};
    kept.concat(blocks).forEach(b => { if (b.topic) { const a = TOPIC[b.topic].area; areasToday[a] = (areasToday[a] || 0) + 1; } });
    // alterna as áreas: cada repetição da mesma área no dia divide a prioridade
    const take = l => {
      let bi = 0, bv = -1;
      // no período de foco, a área escolhida vem na frente até acabar; o que foi adiantado à mão também
      const f = focus && l.some(id => TOPIC[id].area === focus.area);
      l.forEach((id, i) => { const mine = f && (TOPIC[id].area === focus.area || state.pins?.[id]), v = mine ? 1e6 * pr(id) : pr(id) / (1 + (areasToday[TOPIC[id].area] || 0)); if (v > bv) { bv = v; bi = i; } });
      const id = l.splice(bi, 1)[0]; areasToday[TOPIC[id].area] = (areasToday[TOPIC[id].area] || 0) + 1; return id;
    };
    let newLeft = ph === 'final' ? 0 : ph === 'aprof' ? Math.max(30, total * 0.5) : Infinity;
    while (fresh.length && left >= 30 && newLeft >= 30) {
      const id = take(fresh), pin = state.pins?.[id] ? 'Você pediu para adiantar este tema. ' : focus && TOPIC[id].area === focus.area ? fTxt : '';
      if ((ctx.n?.[id] || 0) >= 8 && ctx.m[id] >= (state.profile.target ?? 80) / 100) {
        push({ type: 'check', topic: id, min: 25, nq: 12, why: `${pin}Você já vai bem aqui, com domínio de ${pc(ctx.m[id])}. Por isso o plano pulou a teoria.` }); newLeft -= 25; continue;
      }
      const room = Math.min(left, newLeft), min = Math.min(room >= 90 ? 60 : room, 75);
      push({ type: 'new', topic: id, min: Math.floor(min), nq: min >= 60 ? 12 : 6, why: pin + stat(id) }); newLeft -= min;
    }
    while (due.length && left >= 20) push(review(due.shift()));

    // Tempo que sobra: reforço dos pontos fracos. Na reta final, os temas nunca vistos entram aqui, direto por questões.
    if ((!fresh.length || ph === 'final' || ph === 'aprof') && left >= 25) {
      const rest = d => Object.keys(state.topics).filter(id => TOPIC[id] && !isOff(state, id) && !used.has(id) && diffDays(state.topics[id].last, date) >= d);
      let weak = rest(7); if (weak.length < 4 && !(ph === 'final' && fresh.length)) weak = rest(2);
      if (ph === 'final') weak = weak.concat(fresh);
      while (weak.length && left >= 25) { const id = take(weak); push({ type: 'boost', topic: id, min: 25, nq: 12, why: (state.topics[id] ? 'Está entre os temas em que mais dá para ganhar ponto. ' : 'Ainda não visto, e a prova está perto. Comece pelas questões e leia só o que errar. ') + stat(id) }); }
    }
    while (ph === 'aprof' && fresh.length && left >= 30) { const id = take(fresh), min = Math.min(60, left); push({ type: 'new', topic: id, min, nq: min >= 60 ? 12 : 6, why: stat(id) }); }
    return { date, total, phase: ph, blocks: kept.concat(blocks) };
  }

  function topicAccuracy(state, topic, since) {
    let n = 0, ok = 0;
    state.attempts.forEach(a => { if (a.topic === topic && a.date >= since) { n++; ok += a.correct ? 1 : 0; } });
    state.external.forEach(e => { if (e.topic === topic && e.date >= since) { n += e.total; ok += e.correct; } });
    return { n, acc: n ? ok / n : null };
  }

  /* Conclui o tema e decide quando ele volta. O desempenho das duas últimas semanas manda no intervalo. */
  function completeTopic(state, topic, date) {
    const cur = state.topics[topic];
    // julga pelo que ela fez desde a última passagem; com poucas questões, usa as duas últimas semanas
    let { n, acc } = cur && cur.last < date ? topicAccuracy(state, topic, addDays(cur.last, 1)) : { n: 0, acc: null };
    if (n < 5) ({ n, acc } = topicAccuracy(state, topic, addDays(date, -14)));
    const max = REVIEW_STEPS.length - 1;
    let step = cur ? Math.min(cur.step + 1, max) : 0, why = 'normal';
    if (n >= 5 && acc < 0.6) { step = 0; why = 'fraco'; }               // foi mal: volta para o começo
    else if (n >= 8 && acc >= 0.85) { step = Math.min(cur ? cur.step + 2 : 1, max); why = 'forte'; } // foi muito bem: pula uma etapa
    if (why === 'normal' && n < 5) {
      // concluiu sem questões novas: se o histórico é fraco, o tema não pode sumir por muito tempo
      const old = topicAccuracy(state, topic, addDays(date, -60));
      if (old.n >= 5 && old.acc < 0.6 && step > 1) { step = 1; why = 'semprova'; n = old.n; acc = old.acc; }
    }
    // tema que segue difícil volta em 2, 4 e depois 7 dias, para não ocupar o lugar dos outros
    const fails = why === 'fraco' ? (cur?.fails || 0) + 1 : 0;
    const ex = nextExam(state, date), days = fails ? [2, 4, 7][Math.min(fails, 3) - 1] : REVIEW_STEPS[step];
    let next = addDays(date, days);
    // revisão que cairia depois da prova é adiantada para antes dela
    if (ex && next >= ex.date && diffDays(date, ex.date) > 4) { next = addDays(ex.date, -2); if (why === 'normal') why = 'prova'; }
    state.topics[topic] = { step, last: date, next, times: (cur?.times || 0) + 1, fails };
    if (state.pins) delete state.pins[topic];
    return Object.assign({ why, n, acc }, state.topics[topic]);
  }

  function addLog(state, date, topic, text, ref) {
    state.log = (state.log || []).concat({ id: uid(), date, topic, text, ref: ref || null }).slice(-150);
  }
  /* Depois de responder questões: se um tema já visto foi mal, a revisão dele vem antes. */
  function adaptAfter(state, topics, date) {
    const moved = [];
    [...new Set(topics)].forEach(id => {
      const t = state.topics[id]; if (!t || !TOPIC[id]) return;
      const { n, acc } = topicAccuracy(state, id, addDays(date, -14)), soon = addDays(date, 2);
      if (n < 5 || acc >= 0.6 || t.next <= soon) return;
      const old = t.next; t.next = soon; t.step = 0;
      moved.push({ topic: id, from: old, to: soon });
      addLog(state, date, id, `Revisão adiantada de ${br(old)} para ${br(soon)}: ${pc(acc)} de acerto nas últimas ${n} questões.`);
    });
    return moved;
  }

  /* Simula o plano daqui para frente supondo que tudo seja cumprido. */
  function simulate(state, date, days, extra) {
    const profile = extra ? Object.assign({}, state.profile, { minutes: state.profile.minutes.map(m => m ? m + extra : 0) }) : state.profile;
    const sim = {
      profile, questions: state.questions, attempts: [], external: [], cards: [], mocks: state.mocks.slice(-1), exc: state.exc || {}, pins: Object.assign({}, state.pins), off: state.off, focus: state.focus,
      relevance: state.relevance, topics: JSON.parse(JSON.stringify(state.topics)), plans: {}
    };
    const ctx = context(state, date);
    const out = [];
    for (let i = 0; i < days; i++) {
      const d = addDays(date, i);
      const p = i === 0 && state.plans[d] ? state.plans[d] : buildPlan(sim, d, { ctx, sim: true });
      p.blocks.forEach(b => { if (b.type === 'mock') sim.mocks.push({ date: d }); if (b.topic && !b.done) completeTopic(sim, b.topic, d); });
      out.push(p);
    }
    const seen = Object.keys(sim.topics).filter(id => TOPIC[id] && !isOff(state, id));
    return { days: out, covered: seen.length, weight: seen.reduce((s, id) => s + ctx.w[id], 0) };
  }

  /* Cronograma até a prova, semana por semana. */
  function schedule(state, date) {
    const ex = nextExam(state, date), n = ex ? Math.min(730, Math.max(1, diffDays(date, ex.date))) : 182;
    const sim = simulate(state, date, n), weeks = [];
    sim.days.forEach(p => {
      const from = weekStart(p.date);
      let w = weeks[weeks.length - 1];
      if (!w || w.from !== from) weeks.push(w = { from, to: addDays(from, 6), phase: phaseOf(state, p.date), min: 0, fresh: [], reviews: 0, boosts: 0, mocks: 0, nq: 0, days: [] });
      w.days.push(p);
      p.blocks.forEach(b => {
        w.min += b.min; w.nq += b.nq || 0;
        if (b.type === 'new' || b.type === 'check') w.fresh.push(b.topic); else if (b.type === 'review') w.reviews++; else if (b.type === 'boost') w.boosts++; else if (b.type === 'mock') w.mocks++;
      });
    });
    let extra = null;
    // o que ela tirou do plano não conta como falta de tempo
    const w = weights(state), offs = TOPICS.filter(t => isOff(state, t.id)), offWeight = offs.reduce((s, t) => s + w[t.id], 0), goal = 0.95 * (1 - offWeight);
    if (ex && sim.weight < goal) for (const e of [15, 30, 45, 60, 90, 120]) { const r = simulate(state, date, n, e); if (r.weight >= goal) { extra = e; break; } }
    return { exam: ex, weeks, covered: sim.covered, weight: sim.weight, extra, short: sim.weight < goal, off: offs.length, offWeight };
  }

  /* ---------- diagnóstico inicial ---------- */
  function diagnostic(state, perArea = 5, rnd = Math.random) {
    const w = weights(state), mine = myBoards(state), seen = lastAttempts(state), out = [];
    AREAS.forEach(a => {
      const qs = shuffle(state.questions.filter(q => gradable(q) && !q.needsImage && !seen[q.id] && !isOff(state, q.topic) && TOPIC[q.topic]?.area === a.id), rnd)
        .sort((x, y) => (y.exam && ofBoard(y, mine) ? 1 : 0) - (x.exam && ofBoard(x, mine) ? 1 : 0) || w[y.topic] - w[x.topic]);
      const used = new Set(), pick = [];
      qs.forEach(q => { if (pick.length < perArea && !used.has(q.topic)) { used.add(q.topic); pick.push(q); } });
      out.push(...pick);
    });
    return out;
  }

  /* ---------- feedback ---------- */
  const sumDone = p => p.blocks.filter(b => b.done).reduce((s, b) => s + b.min, 0);
  const tally = (state, a, b, area) => {
    let n = 0, ok = 0;
    const add = (t, k, c, d) => { if (d >= a && d <= b && (!area || TOPIC[t]?.area === area)) { n += k; ok += c; } };
    state.attempts.forEach(x => add(x.topic, 1, x.correct ? 1 : 0, x.date));
    state.external.forEach(x => add(x.topic, x.total, x.correct, x.date));
    return { n, ok, pct: n ? 100 * ok / n : null };
  };
  function planned(state, d) { const p = state.plans[d]; return p ? p.blocks.reduce((s, b) => s + b.min, 0) : minutesFor(state, d); }

  function weekReport(state, from, date) {
    const to = addDays(from, 6), days = [], topics = [];
    for (let i = 0; i < 7; i++) {
      const d = addDays(from, i), p = state.plans[d], off = d < state.profile.created;
      const q = tally(state, d, d).n, done = p ? sumDone(p) : 0;
      days.push({ date: d, plan: off ? 0 : planned(state, d), done, q, future: d > date, off });
      if (p) p.blocks.forEach(b => { if (b.done && b.topic) topics.push(b.topic); });
    }
    // o dia de hoje ainda não acabou: só conta o que já foi feito
    const past = days.filter(d => !d.future && !d.off), cur = tally(state, from, to), prev = tally(state, addDays(from, -7), addDays(from, -1));
    return {
      from, to, days, topics, planned: days.reduce((s, d) => s + d.plan, 0), due: past.reduce((s, d) => s + (d.date === date ? Math.min(d.plan, d.done) : d.plan), 0), done: days.reduce((s, d) => s + d.done, 0),
      active: past.filter(d => d.done || d.q).length, study: past.filter(d => d.plan && (d.date !== date || d.done || d.q)).length, n: cur.n, pct: cur.pct, prev,
      // só fala em subir ou cair quando há questões suficientes dos dois lados
      trend: cur.n >= 20 && prev.n >= 20 ? cur.pct - prev.pct : null
    };
  }

  /* Quando o ritmo real não bate com o planejado, propõe outro. Quem decide é ela. */
  function loadAdvice(state, date) {
    const load = state.profile.load || 1, ck = (state.checkins || [])[(state.checkins || []).length - 1];
    const make = (to, why) => { to = Math.max(0.4, Math.min(1.5, Math.round(to * 20) / 20)); return Math.abs(to - load) < 0.05 ? null : { from: load, to, why }; };
    let plan = 0, done = 0, days = 0;
    for (let i = 1; i <= 14; i++) { const d = addDays(date, -i); if (d < state.profile.created) break; const m = planned(state, d); if (m) { days++; plan += m; done += state.plans[d] ? sumDone(state.plans[d]) : 0; } }
    const r = plan ? done / plan : 1, low = days >= 6 && r < 0.65, cut = Math.max(0.6, r + 0.1), told = `Nas últimas duas semanas você cumpriu ${pc(r)} do tempo planejado.`;
    if (ck && ck.ts > (state.loadTs || 0) && diffDays(ck.date, date) <= 7) {
      if (ck.feel === 'pesada') return make(load * (low ? Math.min(0.85, cut) : 0.85), 'Você disse que a semana foi pesada.' + (low ? ' ' + told : ''));
      if (ck.feel === 'leve' && !low) return make(load * 1.15, 'Você disse que a semana foi leve.');
      return null;
    }
    if (state.loadTs && diffDays(fmt(new Date(state.loadTs)), date) < 14) return null;
    return low ? make(load * cut, told) : null;
  }

  const ADVICE = {
    conceito: 'Antes das questões, releia o tema por 15 minutos e monte dois ou três flashcards do que não sabia.',
    diagnostico: 'Ao ler o caso, anote idade, tempo de evolução e o achado mais específico antes de olhar as alternativas.',
    exame: 'Interprete o exame em uma frase antes de ler a pergunta. Vale anotar no caderno os valores que confundem.',
    conduta: 'Para cada diagnóstico, escreva uma linha com o primeiro passo no paciente estável e outra no instável.',
    leitura: 'Leia primeiro o comando da questão e marque palavras como exceto, incorreta e inicial.'
  };
  const areaGain = (state, ctx) => {
    const target = (state.profile.target ?? 80) / 100;
    return AREAS.map(a => ({ id: a.id, name: a.name, gain: 100 * TOPICS.filter(t => t.area === a.id && !isOff(state, t.id)).reduce((s, t) => s + ctx.w[t.id] * Math.max(0, target - ctx.m[t.id]), 0) })).sort((a, b) => b.gain - a.gain);
  };

  /* Leituras do histórico, da mais urgente para a menos. Cada uma só aparece com dados suficientes. */
  function insights(state, date) {
    const out = [], ctx = context(state, date), from = addDays(date, -29), recent = state.attempts.filter(a => a.date >= from && a.date <= date);
    const add = (id, tone, title, text, act) => out.push({ id, tone, title, text, act: act || null });

    const stuck = Object.keys(state.topics).filter(id => TOPIC[id] && !isOff(state, id) && state.topics[id].times >= 2).map(id => ({ id, ...topicAccuracy(state, id, addDays(date, -45)) }))
      .filter(t => t.n >= 10 && t.acc < 0.55).sort((a, b) => ctx.w[b.id] - ctx.w[a.id])[0];
    if (stuck) add('travado', 'warn', `${TOPIC[stuck.id].name} não está andando`, `São ${stuck.n} questões com ${pc(stuck.acc)} de acerto, mesmo depois de ${state.topics[stuck.id].times} passagens. Troque o método: volte à teoria por outra fonte antes de fazer mais questões.`, { a: 'topic', topic: stuck.id });

    const err = recent.filter(a => !a.correct && a.skill), by = {};
    err.forEach(a => { by[a.skill] = (by[a.skill] || 0) + 1; });
    const top = Object.entries(by).sort((a, b) => b[1] - a[1])[0];
    if (err.length >= 5 && top[1] / err.length >= 0.35) add('motivo', 'warn', `Seu erro mais comum: ${DATA.SKILLS.find(s => s.id === top[0]).name.toLowerCase()}`, `Foi o motivo em ${top[1]} de ${err.length} erros marcados no último mês. ${ADVICE[top[0]]}`, { a: 'errors' });

    const ok = recent.filter(a => a.correct), gs = ok.filter(a => a.guess);
    if (ok.length >= 15 && gs.length / ok.length >= 0.15) add('chute', 'warn', 'Parte dos acertos foi chute', `${gs.length} dos ${ok.length} acertos do último mês. No cálculo do domínio, eles valem bem menos, e as questões voltam para você refazer.`);

    const ab = abilityStats(state, 'type').filter(a => a.n >= 8 && a.pct < 60).sort((a, b) => a.pct - b.pct)[0];
    if (ab) add('habilidade', 'warn', `Ponto fraco em qualquer tema: ${ab.name.toLowerCase()}`, `Segurança média de ${Math.round(ab.pct)}% em ${ab.n} questões. O treino por tema já coloca na frente as que cobram isso.`);

    const timed = recent.filter(a => a.secs > 0).slice(-60);
    if (timed.length >= 20) {
      const avg = timed.reduce((s, a) => s + a.secs, 0) / timed.length, t = `${Math.floor(avg / 60)} min ${String(Math.round(avg % 60)).padStart(2, '0')} s`;
      if (avg > 150) add('tempo', 'warn', 'Seu ritmo está acima do tempo de prova', `Você leva ${t} por questão. Os simulados daqui dão 2 minutos. Se travar, marque a melhor opção e siga.`);
      else if (avg < 45 && timed.filter(a => a.correct).length / timed.length < 0.7) add('pressa', 'warn', 'Você pode estar respondendo rápido demais', `São ${t} por questão, com acerto abaixo de 70%. Sobra tempo para reler o enunciado.`);
    }

    const late = Object.keys(state.topics).filter(id => TOPIC[id] && !isOff(state, id) && diffDays(state.topics[id].next, date) >= 5);
    if (late.length >= 10) add('atraso', 'warn', `${late.length} revisões atrasadas`, 'Até a fila baixar, as revisões podem ocupar até 75% do dia, começando pelas que mais pesam na prova. Entram menos temas novos nesse período.', { a: 'plan' });

    AREAS.forEach(a => {
      const c = tally(state, addDays(date, -27), date, a.id), p = tally(state, addDays(date, -55), addDays(date, -28), a.id);
      if (c.n < 20 || p.n < 20) return;
      const d = c.pct - p.pct;
      if (d >= 8) add('subiu-' + a.id, 'good', `${a.name} subiu ${Math.round(d)} pontos`, `De ${Math.round(p.pct)}% para ${Math.round(c.pct)}% nas últimas quatro semanas, em ${c.n} questões.`);
      else if (d <= -8) add('caiu-' + a.id, 'warn', `${a.name} caiu ${Math.round(-d)} pontos`, `De ${Math.round(p.pct)}% para ${Math.round(c.pct)}% nas últimas quatro semanas. O plano já aumentou a prioridade desses temas.`);
    });

    const g = areaGain(state, ctx)[0];
    if (g.gain >= 1) add('ganho', 'info', `Onde há mais ponto a ganhar: ${g.name}`, `Chegar à meta em todos os temas dessa área somaria cerca de ${Math.round(g.gain)} ${Math.round(g.gain) === 1 ? 'ponto' : 'pontos'} ao seu acerto estimado.`);
    return out;
  }

  /* O que uma sessão de questões mostrou, em frases. rows: [{q, a}] */
  function sessionFeedback(state, rows, date) {
    const out = [], n = rows.length; if (!n) return out;
    const ok = rows.filter(r => r.a.correct).length, ids = new Set(rows.map(r => r.a.id)), topics = [...new Set(rows.map(r => r.q.topic).filter(t => TOPIC[t]))];
    if (topics.length === 1) {
      const old = state.attempts.filter(a => a.topic === topics[0] && !ids.has(a.id)), k = old.filter(a => a.correct).length;
      if (old.length >= 5 && n >= 5) { const d = Math.round(100 * ok / n - 100 * k / old.length); out.push(Math.abs(d) < 5 ? 'Ficou no mesmo nível do seu histórico neste tema.' : `Ficou ${Math.abs(d)} pontos ${d > 0 ? 'acima' : 'abaixo'} do seu histórico neste tema, que era de ${Math.round(100 * k / old.length)}%.`); }
    } else if (n >= 10) {
      const ar = AREAS.map(a => { const r = rows.filter(x => TOPIC[x.q.topic]?.area === a.id); return { name: a.name, n: r.length, p: r.length ? r.filter(x => x.a.correct).length / r.length : 0 }; }).filter(a => a.n >= 3).sort((a, b) => a.p - b.p);
      if (ar.length > 1 && ar[ar.length - 1].p - ar[0].p >= 0.2) out.push(`Sua melhor área foi ${ar[ar.length - 1].name}, e a que mais precisa de atenção foi ${ar[0].name}.`);
    }
    const g = rows.filter(r => r.a.guess && r.a.correct).length;
    if (g) out.push(`${g} ${g === 1 ? 'acerto foi' : 'acertos foram'} no chute. ${g === 1 ? 'A questão volta' : 'As questões voltam'} em 10 dias.`);
    const t = rows.filter(r => r.a.secs > 0);
    if (t.length >= 5) { const m = t.reduce((s, r) => s + r.a.secs, 0) / t.length; if (m > 150) out.push(`Você levou ${Math.floor(m / 60)} min ${String(Math.round(m % 60)).padStart(2, '0')} s por questão, acima dos 2 minutos usados nos simulados.`); }
    const miss = rows.filter(r => !r.a.correct);
    if (miss.length) out.push(`${miss.length === 1 ? 'A que você errou volta' : 'As ' + miss.length + ' que você errou voltam'} no plano em ${br(addDays(date, 3))}.`);
    return out;
  }

  /* ---------- leitura de provas ---------- */
  const strip = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

  const KW = TOPICS.map(t => ({ id: t.id, area: t.area, kws: t.kw.map(k => strip(k)) }));
  function classify(text) {
    const s = ' ' + strip(text).replace(/[^a-z0-9%]+/g, ' ') + ' ';
    let best = null, score = 0;
    for (const t of KW) {
      let v = 0;
      for (const k of t.kws) {
        let i = s.indexOf(' ' + k), c = 0;
        while (i >= 0 && c < 4) { c++; i = s.indexOf(' ' + k, i + 1); }
        if (c) v += (1 + Math.min(k.length, 20) / 10) * (1 + 0.3 * (c - 1));
      }
      if (v > score) { score = v; best = t.id; }
    }
    return score >= 1.4 ? best : null;
  }

  function parseKey(text) {
    const out = {};
    const norm = s => { const u = strip(s).toUpperCase(); return /^[A-E]$/.test(u) ? u.charCodeAt(0) - 65 : -1; };
    const lines = (text || '').split(/\r?\n/).map(l => l.trim()).filter(Boolean);
    const rest = [];
    for (let i = 0; i < lines.length; i++) {
      const nums = lines[i].split(/[\s|;]+/), next = (lines[i + 1] || '').split(/[\s|;]+/);
      if (nums.length > 1 && nums.every(x => /^\d{1,3}$/.test(x)) && next.length === nums.length && next.every(x => /^([A-Ea-e]|X|\*|ANULADA)$/i.test(x))) {
        nums.forEach((n, k) => { out[+n] = norm(next[k]); });
        i++;
      } else rest.push(lines[i]);
    }
    const re = /(\d{1,3})\s*[-–—.:)=|]*\s*([Aa][Nn][Uu][Ll][Aa][Dd][Aa]|[Nn][Uu][Ll][Aa]|[A-Ea-eX*])(?![A-Za-zÀ-ú])/g;
    let m; const s = rest.join('\n');
    while ((m = re.exec(s))) if (!(+m[1] in out)) out[+m[1]] = norm(m[2]);
    return out; // -1 = anulada
  }

  /* Texto de uma página de PDF a partir dos pedaços com posição. Lê a coluna da esquerda inteira e depois a da direita. */
  function pageText(items, width, decode) {
    const l = items.filter(t => t.str !== undefined && t.str.trim()).map(t => ({ s: decode ? decode(t.str) : t.str, x: t.transform[4], y: t.transform[5], w: t.width, h: Math.abs(t.transform[3]) || t.height || 10, f: t.fontName }))
      .filter(t => t.s.trim() && !/^\S{0,4}\s*ITEM \d+\s*-\s*V/.test(t.s)).map(t => (t.s = t.s.replace(/<<[^<>]*ITEM[^<>]*>>/g, '').replace(/[\u0000-\u001f]/g, ' '), t)).filter(t => t.s.trim());
    if (!l.length) return '';
    const mid = width / 2, cross = l.filter(t => t.x < mid - 3 && t.x + t.w > mid + 3);
    const two = l.filter(t => t.x >= mid - 4).length > l.length * 0.12;
    const col = c => {
      const rows = [];
      c.slice().sort((a, b) => b.y - a.y || a.x - b.x).forEach(t => {
        // sobrescrito e subscrito ficam na linha do texto
        const r = rows.find(r => Math.abs(r.y - t.y) < Math.max(r.h, t.h) * 0.5 && rows.indexOf(r) >= rows.length - 3);
        if (r) { r.l.push(t); if (t.h > r.h) { r.h = t.h; r.y = t.y; } } else rows.push({ y: t.y, h: t.h, l: [t] });
      });
      return rows.sort((a, b) => b.y - a.y).map((r, i, all) => {
        const it = r.l.sort((a, b) => a.x - b.x); let s = '', x = null;
        it.forEach((t, k) => {
          // letra sozinha, em fonte própria, no começo da linha é alternativa
          const opt = k === 0 && it[1] && /^[A-E]$/.test(t.s.trim()) && t.f !== it[1].f;
          if (x !== null && t.x - x > t.h * 0.15 && !/\s$/.test(s) && !/^\s/.test(t.s)) s += ' ';
          s += opt ? `(${t.s.trim()})` : t.s; x = t.x + t.w;
        });
        // espaço grande entre linhas separa parágrafos
        return (i && all[i - 1].y - r.y > r.h * 2.1 ? '\n' : '') + s.replace(/\s+/g, ' ').trim();
      }).join('\n');
    };
    if (!two) return col(l);
    // linhas de largura inteira dividem a página em faixas; cada faixa tem as suas colunas
    const wide = t => cross.some(c => Math.abs(c.y - t.y) < Math.max(c.h, t.h) * 0.5), bands = [];
    l.slice().sort((p, q) => q.y - p.y).forEach(t => { const w = wide(t), g = bands[bands.length - 1]; if (g && g.w === w) g.l.push(t); else bands.push({ w, l: [t] }); });
    return bands.map(g => g.w ? col(g.l) : [g.l.filter(t => t.x + t.w / 2 < mid), g.l.filter(t => t.x + t.w / 2 >= mid)].filter(c => c.length).map(col).join('\n')).join('\n');
  }

  function parseExam(text, keyText) {
    let lines = text.replace(/\u00a0/g, ' ').replace(/\f/g, '\n').split(/\r?\n/).map(l => l.trim());
    // cabeçalhos e rodapés repetidos em várias páginas saem
    const freq = {};
    lines.forEach(l => { if (l.length > 3) freq[l] = (freq[l] || 0) + 1; });
    const optRe = /^\(?([A-Ea-e])\s*[).\-–]\s*(.*)$/;
    const optRe2 = /^\(([A-Ea-e])\)\s*(.*)$/;
    lines = lines.filter(l => !(freq[l] >= 4 && !optRe.test(l) && !optRe2.test(l)) && !/^(p[aá]gina\s*)?\d+\s*(de|\/)\s*\d+$/i.test(l));

    const strong = /^QUEST[ÃA]O\s*(?:N[º°o.]*\s*)?(\d{1,3})\b\s*[.):\-–]*\s*(.*)$/i;
    const weak = /^(\d{1,3})\s*[.)\-–]\s*(.*)$/;
    const useStrong = lines.filter(l => strong.test(l)).length >= 2;
    const heads = [];
    let prev = null;
    lines.forEach((l, i) => {
      const m = l.match(useStrong ? strong : weak);
      if (!m) return;
      const n = +m[1];
      // numeração precisa andar para frente; assim "2. " dentro do enunciado não vira questão
      if (useStrong ? (prev === null || n !== prev) : (prev === null ? n >= 1 : n === prev + 1)) { heads.push({ i, n, rest: m[2] }); prev = n; }
    });

    const key = parseKey(keyText);
    const out = [];
    heads.forEach((h, k) => {
      const body = [h.rest].concat(lines.slice(h.i + 1, k + 1 < heads.length ? heads[k + 1].i : lines.length));
      const stem = [], options = [];
      body.forEach(l => {
        const m = l.match(optRe2) || l.match(optRe);
        const idx = m ? m[1].toUpperCase().charCodeAt(0) - 65 : -1;
        if (m && idx === options.length) options.push(m[2]);
        else if (options.length) options[options.length - 1] = (options[options.length - 1] + ' ' + l).trim();
        else stem.push(l);
      });
      const st = joinLines(stem);
      if (options.length < 2 || st.length < 10) return;
      const ans = key[h.n];
      out.push({ n: h.n, stem: st, options: options.map(o => o.trim()), answer: ans >= 0 && ans < options.length ? ans : null, annulled: ans === -1, topic: classify(st + ' ' + options.join(' ')) });
    });
    return out;
  }

  function joinLines(ls) {
    let s = '';
    ls.forEach(l => {
      if (!l) { if (s && !s.endsWith('\n')) s += '\n'; return; }
      if (!s || s.endsWith('\n')) s += l;
      else if (/[a-zà-ú]-$/.test(s) && /^[a-zà-ú]/.test(l)) s = s.slice(0, -1) + l;
      else s += ' ' + l;
    });
    return s.trim();
  }

  function parseCards(text) {
    return text.split(/\r?\n/).filter(l => l.trim() && !l.startsWith('#')).map(l => {
      const p = l.includes('\t') ? l.split('\t') : l.split(';');
      const clean = s => (s || '').replace(/<br\s*\/?>/gi, '\n').replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').trim();
      return { front: clean(p[0]), back: clean(p[1]) };
    }).filter(c => c.front && c.back);
  }

  /* ---------- estatísticas ---------- */
  function weekly(state, date, weeks) {
    const start = addDays(date, -((parse(date).getDay() + 6) % 7) - 7 * (weeks - 1));
    const out = [];
    for (let i = 0; i < weeks; i++) {
      const a = addDays(start, 7 * i), b = addDays(a, 6);
      let n = 0, ok = 0;
      state.attempts.forEach(x => { if (x.date >= a && x.date <= b) { n++; ok += x.correct ? 1 : 0; } });
      state.external.forEach(x => { if (x.date >= a && x.date <= b) { n += x.total; ok += x.correct; } });
      out.push({ from: a, to: b, n, pct: n ? 100 * ok / n : null });
    }
    return out;
  }

  function byArea(state) {
    return AREAS.map(a => {
      let n = 0, ok = 0;
      state.attempts.forEach(x => { if (TOPIC[x.topic]?.area === a.id) { n++; ok += x.correct ? 1 : 0; } });
      state.external.forEach(x => { if (TOPIC[x.topic]?.area === a.id) { n += x.total; ok += x.correct; } });
      return { id: a.id, name: a.name, n, pct: n ? 100 * ok / n : null };
    });
  }

  /* ---------- o que mais cai ---------- */
  // boards: lista de bancas; só conta questões vindas de provas importadas
  function incidence(state, boards) {
    const ids = new Set(boards), qs = state.questions.filter(q => q.exam && ofBoard(q, ids));
    const known = qs.filter(q => TOPIC[q.topic]);
    const ed = q => q.src || q.board + '|' + (q.year || '?');
    const by = {};
    known.forEach(q => { const t = by[q.topic] || (by[q.topic] = { id: q.topic, n: 0, eds: new Set() }); t.n++; t.eds.add(ed(q)); });
    let acc = 0;
    const topics = Object.values(by).sort((a, b) => b.n - a.n || b.eds.size - a.eds.size || (a.id < b.id ? -1 : 1))
      .map(t => { acc += t.n; return { id: t.id, n: t.n, exams: t.eds.size, pct: 100 * t.n / known.length, cum: 100 * acc / known.length }; });
    const areas = AREAS.map(a => { const n = known.filter(q => TOPIC[q.topic].area === a.id).length; return { id: a.id, name: a.name, n, pct: known.length ? 100 * n / known.length : 0 }; });
    return { total: qs.length, known: known.length, exams: new Set(qs.map(ed)).size, topics, areas };
  }

  /* ---------- habilidades ---------- */
  const ABILITY = Object.fromEntries(DATA.ABILITIES.map(a => [a.id, a]));
  function guessAbilities(q) {
    const s = strip(q.stem || ''), cmd = s.slice(-230).split(/[.!]\s+/).slice(-2).join('. '), out = [];
    const add = id => { if (!out.includes(id)) out.push(id); };
    const patient = /\b(paciente|homem|mulher|menin[oa]|lactente|gestante|puerpera|recem-nascido|crianca|escolar|adolescente|idos[oa]|motociclista|vitima|primigesta|multipara)\b/.test(s);
    const isCalc = /\d/.test(s) && /\b(calcul|nnt|numero necessario|valor preditivo|risco relativo|odds ratio|sensibilidade d|especificidade d|reducao absoluta|coeficiente)/.test(cmd);
    const isCond = /\b(conduta|tratamento|tratar|medida(?! de assoc)|proximo passo|manejo|terap|medicacao|medicamento|farmaco|antibiotico|prescr|indicad[oa]|deve ser (iniciad|realizad|feit)|abordagem)/.test(cmd);
    const isDiag = /\b(diagnostico|hipotese|mais provavel|etiologi|agente|causa|trata-se)/.test(cmd);
    if (isCalc) add('calculo');
    if (isDiag || (patient && isCond)) add('diagnostico');
    if (/\b(gasometria|ecg|eletrocardiograma|radiografia|raio-x|tomografia|ultrassom|ultrassonografia|hemograma|liquor|cardiotocografia|ressonancia|paracentese|endoscopia|colonoscopia|ferritina|bilirrubina|espermograma|audiometria|tracado|figura|exames? laboratoria)|\d\s*(mg\/dl|g\/dl|meq|mmol|\/mm)/.test(s) && !isCalc) add('exame');
    if (/\b(classifica|estadi|criterio|escore|escala|grau |tipo de hernia|birads|bi-rads|desenho)/.test(cmd)) add('criterio');
    if (isCond) add('conduta');
    if (/\b(rastreamento|rastreio|vacina|imuniza|notifica|profilaxia|fator(es)? de risco|prevencao)/.test(cmd)) add('prevencao');
    if (!out.length || /\b(fisiopatolog|mecanismo|definicao|conceito|principio|correto afirmar|(in)?corret[ao]\W*$)/.test(cmd)) add('conceito');
    return out.slice(0, 4).map(t => ({ t, name: ABILITY[t].name }));
  }
  const abilitiesOf = q => Array.isArray(q.abilities) && q.abilities.length ? q.abilities : guessAbilities(q);

  const RATE = { seguro: 1, duvida: 0.5, dificuldade: 0 };
  function rateAbility(attempt, q, index, value) {
    if (!attempt.sk) attempt.sk = abilitiesOf(q).map(a => ({ t: a.t, name: a.name, r: null }));
    (index === 'all' ? attempt.sk : [attempt.sk[index]]).forEach(a => { if (a) a.r = value; });
    // a pior nota vira a confiança da questão, que decide se ela volta em 10 dias
    if (attempt.correct) attempt.conf = ['dificuldade', 'duvida', 'seguro'].find(v => attempt.sk.some(a => a.r === v)) || null;
    return attempt;
  }
  function abilityStats(state, by) {
    const m = {};
    state.attempts.forEach(a => (a.sk || []).forEach(k => {
      if (!(k.r in RATE) || (by === 'topic' && !TOPIC[a.topic])) return;
      const key = by === 'topic' ? a.topic + '|' + k.name : k.t;
      const o = m[key] || (m[key] = { t: k.t, name: by === 'topic' ? k.name : ABILITY[k.t]?.name || k.name, topic: by === 'topic' ? a.topic : null, vals: [] });
      o.vals.push(RATE[k.r]);
    }));
    // só as 8 avaliações mais recentes de cada tema contam, para a melhora aparecer
    return Object.values(m).map(o => { const v = by === 'topic' ? o.vals.slice(-8) : o.vals; return { t: o.t, name: o.name, topic: o.topic, n: v.length, pct: 100 * v.reduce((s, x) => s + x, 0) / v.length }; });
  }
  const weakAbilities = (state, topic) => abilityStats(state, 'topic').filter(a => (!topic || a.topic === topic) && a.pct < 70).sort((a, b) => a.pct - b.pct || b.n - a.n);

  /* ---------- caderno de erros ---------- */
  function openErrors(state) {
    const last = lastAttempts(state);
    return state.questions.filter(q => last[q.id] && !last[q.id].correct).map(q => ({ q, a: last[q.id] })).sort((x, y) => y.a.ts - x.a.ts);
  }

  const CORE = {
    ofBoard, myBoards, isOff, focusOn,
    PHASES, phaseOf, areaShares, weekStart, addLog, adaptAfter, schedule, diagnostic, weekReport, loadAdvice, insights, areaGain, sessionFeedback, ADVICE,
    incidence, guessAbilities, abilitiesOf, rateAbility, abilityStats, weakAbilities, openErrors,
    pageText, TOPICS, TOPIC, AREAS, REVIEW_STEPS, today, addDays, diffDays, parse, fmt, uid, emptyState, nextExam, weights, mastery, estimate,
    context, priority, gradable, lastAttempts, redoDue, pickForTopic, shuffle, newCard, dueCards, gradeCard, minutesFor, buildPlan,
    topicAccuracy, completeTopic, simulate, classify, parseKey, parseExam, parseCards, weekly, byArea
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = CORE; else root.CORE = CORE;
})(typeof window !== 'undefined' ? window : globalThis);
