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
      topics: {}, relevance: {}, plans: {}, mocks: []
    };
  }

  /* ---------- exames ---------- */
  function nextExam(state, date) {
    const l = (state.profile?.boards || []).filter(b => b.date && b.date >= date).sort((a, b) => a.date < b.date ? -1 : 1);
    return l[0] || null;
  }

  /* ---------- peso de cada tema na prova ---------- */
  function weights(state) {
    const w = {};
    for (const a of AREAS) {
      const ts = TOPICS.filter(t => t.area === a.id);
      const rel = t => state.relevance[t.id] || t.rel;
      const sum = ts.reduce((s, t) => s + rel(t), 0);
      ts.forEach(t => { w[t.id] = (1 / AREAS.length) * rel(t) / sum; });
    }
    // Provas importadas das bancas escolhidas corrigem a estimativa inicial.
    const ids = new Set((state.profile?.boards || []).map(b => b.id));
    const qs = state.questions.filter(q => q.exam && TOPIC[q.topic] && ids.has(q.board));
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
      const v = a.correct ? (a.conf === 'dificuldade' ? 0.6 : a.conf === 'duvida' ? 0.8 : 1) : 0;
      add(a.topic, 1, v, a.date);
    });
    state.external.forEach(e => add(e.topic, e.total, e.correct, e.date));
    for (const t of TOPICS) {
      const self = p.self?.[t.area] ?? 3;
      const p0 = Math.min(0.95, Math.max(0.1, base + (self - 3) * 0.08));
      out[t.id] = (PRIOR_STRENGTH * p0 + (ok[t.id] || 0)) / (PRIOR_STRENGTH + (n[t.id] || 0));
    }
    return { value: out, count: raw };
  }

  function estimate(state, date) {
    const w = weights(state), m = mastery(state, date).value;
    return 100 * TOPICS.reduce((s, t) => s + w[t.id] * m[t.id], 0);
  }

  function context(state, date) {
    return { w: weights(state), m: mastery(state, date).value };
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
      if (!a || !gradable(q)) return false;
      const wait = !a.correct ? 3 : a.conf && a.conf !== 'seguro' ? 10 : null;
      return wait !== null && addDays(a.date, wait) <= date;
    });
  }

  function pickForTopic(state, topic, n) {
    const last = lastAttempts(state);
    return state.questions.filter(q => q.topic === topic && gradable(q))
      .sort((a, b) => (last[a.id]?.ts || 0) - (last[b.id]?.ts || 0))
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
    const rev = state.cards.filter(c => c.due && c.due <= date).sort((a, b) => a.due < b.due ? -1 : a.due > b.due ? 1 : 0);
    const introduced = state.cards.filter(c => c.first === date).length;
    const fresh = state.cards.filter(c => !c.due).slice(0, Math.max(0, NEW_CARDS_PER_DAY - introduced));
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
  function minutesFor(state, date) {
    return (state.profile?.minutes || [])[parse(date).getDay()] || 0;
  }

  function mockDue(state, date) {
    const exam = nextExam(state, date);
    const left = exam ? diffDays(date, exam.date) : 999;
    const every = left <= 60 ? 7 : 21;
    const mins = state.profile.minutes;
    if (minutesFor(state, date) !== Math.max(...mins) || minutesFor(state, date) < 60) return false;
    const last = state.mocks.length ? state.mocks[state.mocks.length - 1].date : state.profile.created;
    return diffDays(last, date) >= every;
  }

  function buildPlan(state, date, opt = {}) {
    const ctx = opt.ctx || context(state, date);
    const total = minutesFor(state, date);
    const kept = opt.keep || [];
    const used = new Set(kept.map(b => b.topic).filter(Boolean));
    let left = total - kept.reduce((s, b) => s + b.min, 0);
    const blocks = [];
    const push = b => { blocks.push(Object.assign({ id: uid(), done: false }, b)); left -= b.min; if (b.topic) used.add(b.topic); };
    const has = type => kept.some(b => b.type === type);
    if (left < 10) return { date, total, blocks: kept.slice() };

    if (!opt.sim) {
      const cards = dueCards(state, date).length;
      if (cards && !has('cards')) push({ type: 'cards', min: Math.min(Math.max(5, Math.ceil(cards * 0.6)), Math.max(10, Math.round(total * 0.25))) });
      const bank = state.questions.filter(gradable).length;
      if (!has('mock') && bank >= 20 && mockDue(state, date)) {
        const nq = Math.min(bank, 100, Math.floor(total * 0.6 / MIN_PER_Q));
        if (nq >= 20 && nq * MIN_PER_Q <= left) push({ type: 'mock', nq, min: nq * MIN_PER_Q });
      }
      const redo = redoDue(state, date).length;
      if (redo && !has('redo') && left >= 10) {
        const nq = Math.min(redo, 10, Math.floor(left / MIN_PER_Q));
        push({ type: 'redo', nq, min: Math.max(5, nq * MIN_PER_Q) });
      }
    }

    const pr = id => priority(state, ctx, id);
    // Revisões vencidas ocupam no máximo metade do tempo, para o conteúdo novo sempre andar.
    const due = Object.keys(state.topics).filter(id => TOPIC[id] && state.topics[id].next <= date && !used.has(id))
      .sort((a, b) => pr(b) - pr(a));
    const fresh = TOPICS.filter(t => !state.topics[t.id] && !used.has(t.id)).map(t => t.id).sort((a, b) => pr(b) - pr(a));
    let revLeft = fresh.length ? Math.max(25, total * 0.5) - kept.filter(b => b.type === 'review').reduce((s, b) => s + b.min, 0) : Infinity;
    while (due.length && left >= 25 && revLeft >= 25) { push({ type: 'review', topic: due.shift(), min: 25, nq: 10 }); revLeft -= 25; }

    const areasToday = {};
    kept.concat(blocks).forEach(b => { if (b.topic) { const a = TOPIC[b.topic].area; areasToday[a] = (areasToday[a] || 0) + 1; } });
    while (fresh.length && left >= 30) {
      // alterna as áreas: cada repetição da mesma área no dia divide a prioridade
      let bi = 0, bv = -1;
      fresh.forEach((id, i) => { const v = pr(id) / (1 + (areasToday[TOPIC[id].area] || 0)); if (v > bv) { bv = v; bi = i; } });
      const id = fresh.splice(bi, 1)[0];
      const min = left >= 90 || left === 60 ? 60 : left >= 60 ? left : left;
      push({ type: 'new', topic: id, min: Math.min(min, 75), nq: min >= 60 ? 12 : 6 });
      areasToday[TOPIC[id].area] = (areasToday[TOPIC[id].area] || 0) + 1;
    }
    while (due.length && left >= 20) push({ type: 'review', topic: due.shift(), min: Math.min(25, left), nq: 8 });

    // Sem tema novo e com tempo sobrando: reforço dos pontos mais fracos.
    if (!fresh.length && left >= 25) {
      const weak = TOPICS.map(t => t.id).filter(id => !used.has(id)).sort((a, b) => pr(b) - pr(a));
      while (weak.length && left >= 25) push({ type: 'boost', topic: weak.shift(), min: 25, nq: 12 });
    }
    return { date, total, blocks: kept.concat(blocks) };
  }

  function topicAccuracy(state, topic, since) {
    let n = 0, ok = 0;
    state.attempts.forEach(a => { if (a.topic === topic && a.date >= since) { n++; ok += a.correct ? 1 : 0; } });
    state.external.forEach(e => { if (e.topic === topic && e.date >= since) { n += e.total; ok += e.correct; } });
    return { n, acc: n ? ok / n : null };
  }

  function completeTopic(state, topic, date) {
    const cur = state.topics[topic];
    const { n, acc } = topicAccuracy(state, topic, addDays(date, -14));
    let step = cur ? Math.min(cur.step + 1, REVIEW_STEPS.length - 1) : 0;
    if (n >= 5 && acc < 0.6) step = 0;               // foi mal: volta para o começo
    state.topics[topic] = { step, last: date, next: addDays(date, REVIEW_STEPS[step]), times: (cur?.times || 0) + 1 };
    return state.topics[topic];
  }

  /* Simula o plano daqui para frente supondo que tudo seja cumprido. */
  function simulate(state, date, days) {
    const sim = {
      profile: state.profile, questions: state.questions, attempts: [], external: [], cards: [], mocks: [],
      relevance: state.relevance, topics: JSON.parse(JSON.stringify(state.topics)), plans: {}
    };
    const ctx = context(state, date);
    const out = [];
    for (let i = 0; i < days; i++) {
      const d = addDays(date, i);
      const p = i === 0 && state.plans[d] ? state.plans[d] : buildPlan(sim, d, { ctx, sim: true });
      p.blocks.forEach(b => { if (b.topic && !b.done) completeTopic(sim, b.topic, d); });
      out.push(p);
    }
    const seen = Object.keys(sim.topics).filter(id => TOPIC[id]);
    return { days: out, covered: seen.length, weight: seen.reduce((s, id) => s + ctx.w[id], 0) };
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
    const re = /(\d{1,3})\s*[-–—.:)=|]*\s*(ANULADA|NULA|[A-Ea-eX*])(?![A-Za-zÀ-ú])/g;
    let m; const s = rest.join('\n');
    while ((m = re.exec(s))) if (!(+m[1] in out)) out[+m[1]] = norm(m[2]);
    return out; // -1 = anulada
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

  const CORE = {
    TOPICS, TOPIC, AREAS, REVIEW_STEPS, today, addDays, diffDays, parse, fmt, uid, emptyState, nextExam, weights, mastery, estimate,
    context, priority, gradable, lastAttempts, redoDue, pickForTopic, shuffle, newCard, dueCards, gradeCard, minutesFor, buildPlan,
    topicAccuracy, completeTopic, simulate, classify, parseKey, parseExam, parseCards, weekly, byArea
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = CORE; else root.CORE = CORE;
})(typeof window !== 'undefined' ? window : globalThis);
