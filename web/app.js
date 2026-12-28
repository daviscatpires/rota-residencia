/* Telas do Rota Residência. */
(function () {
  'use strict';
  const C = window.CORE, D = window.DATA, G = window.GUIA;
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const L = i => String.fromCharCode(65 + i);
  const pct = x => x == null ? '–' : Math.round(x) + '%';
  const plural = (n, a, b) => `${n.toLocaleString('pt-BR')} ${n === 1 ? a : b}`;
  const DAYS = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
  const dBR = (s, o = { day: 'numeric', month: 'short' }) => C.parse(s).toLocaleDateString('pt-BR', o);
  const dur = m => m < 60 ? `${m} min` : `${Math.floor(m / 60)} h${m % 60 ? ' ' + String(m % 60).padStart(2, '0') : ''}`;
  const tName = id => C.TOPIC[id]?.name || 'Sem tema';
  const aName = id => C.AREAS.find(a => a.id === C.TOPIC[id]?.area)?.name || '';
  const bName = id => S.profile?.boards.find(b => b.id === id)?.name || D.BOARDS.find(b => b.id === id)?.name || { revalida: 'Revalida' }[id] || id || '';

  let S = C.emptyState(), view = 'hoje', sess = null, cardSess = null, imp = null, flt = { board: '', area: '', topic: '', kind: 'todas', n: 10 }, bank = { q: '', kind: 'todas', limit: 40 }, inc = '', nb = { tab: 'notas', q: '', area: '' }, wk = null;

  /* ---------- provas oficiais ---------- */
  // Ficam fora do arquivo de dados: vêm do banco montado neste computador. O que ela muda nelas vai em S.qfix.
  let inep = { status: { running: false, done: 0, total: 0, failed: [] }, provas: [], questoes: [] }, poll = null;
  const EDIT = ['stem', 'options', 'answer', 'board', 'topic', 'explanation', 'abilities', 'image'];
  // pode redesenhar a tela sem apagar algo que ela esteja preenchendo?
  const idle = () => !sess && !cardSess && !imp && view !== 'ajustes' && !$('#dlg').open && !/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName) && ![...document.querySelectorAll('form input:not([type=checkbox]):not([type=radio]), form textarea')].some(i => i.value !== i.defaultValue);
  const official = () => inep.questoes.filter(q => !S.qfix[q.id]?.hide).map(q => Object.assign({}, q, S.qfix[q.id]));
  const merge = () => { S.questions = S.questions.filter(q => !q.official).concat(official()); };
  const pack = () => JSON.stringify(Object.assign({}, S, { questions: S.questions.filter(q => !q.official) }));
  function keepFix(q) {
    const o = inep.questoes.find(x => x.id === q.id), f = {}; if (!o) return;
    EDIT.forEach(k => { if (JSON.stringify(q[k] ?? null) !== JSON.stringify(o[k] ?? null)) f[k] = q[k] ?? null; });
    if (Object.keys(f).length) S.qfix[q.id] = f; else delete S.qfix[q.id];
  }
  async function loadExams() {
    try {
      const r = await fetch('/api/provas'); if (!r.ok) return;
      const n = inep.questoes.length; inep = await r.json(); merge();
      if (S.profile && idle() && (n !== inep.questoes.length || view === 'banco')) render(true);
      const e = $('#exstat'); if (e) e.textContent = examNews();
    } catch { /* sem as provas o app segue funcionando com o que já tem */ }
    clearTimeout(poll); if (inep.status.running) poll = setTimeout(loadExams, 2500);
  }
  const examNews = () => { const s = inep.status; return s.running ? `Baixando as provas do Inep: ${s.done} de ${s.total}${s.now ? `. Agora, ${s.now.replace(/ \(.*/, '')}` : ''}. Pode usar o app enquanto isso.` : s.failed.length ? `Não entraram: ${s.failed.map(f => `${f.nome.replace(/ \(.*/, '')} (${f.erro})`).join('; ')}.` : ''; };

  /* ---------- dados ---------- */
  let timer = null, dirty = false, saving = false, saveErr = false;
  const bc = 'BroadcastChannel' in window ? new BroadcastChannel('rota') : null;
  if (bc) bc.onmessage = async () => { if (!dirty) { await load(); if (S.profile && idle()) render(true); } };

  function save() { dirty = true; clearTimeout(timer); timer = setTimeout(flush, 350); status(); }
  async function flush() {
    if (saving) { timer = setTimeout(flush, 200); return; }
    saving = true; dirty = false;
    try {
      const r = await fetch('/api/dados', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: pack() });
      if (!r.ok) throw new Error(r.status);
      saveErr = false; bc?.postMessage('ok');
    } catch { dirty = true; saveErr = true; timer = setTimeout(flush, 4000); }
    saving = false; status();
  }
  function status() {
    const e = $('.state'); if (!e) return;
    e.className = 'state' + (saveErr ? ' err' : '');
    e.textContent = saveErr ? 'Não salvou. O Rota ainda está rodando?' : dirty || saving ? 'Salvando…' : 'Tudo salvo neste computador';
  }
  async function load() {
    const r = await fetch('/api/dados'); if (!r.ok) throw new Error('servidor');
    const o = await r.json(); S = Object.assign(C.emptyState(), o.state || {}); merge(); return o.restored;
  }
  addEventListener('beforeunload', e => { if (dirty || saving) e.preventDefault(); });
  const keepSess = () => { try { sess ? sessionStorage.setItem('sess', JSON.stringify(sess)) : sessionStorage.removeItem('sess'); } catch { /* sem espaço: só perde a retomada */ } };

  let tt; const toast = m => { const t = $('#toast'); t.textContent = m; t.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('on'), 3200); };
  function dialog(html) { const d = $('#dlg'); d.innerHTML = html; if (!d.open) d.showModal(); return d; }
  const closeDlg = () => $('#dlg').close();
  let onYes = null;
  function ask(title, text, yes, fn, bad) { onYes = fn; dialog(`<h2>${esc(title)}</h2><p>${esc(text)}</p><div class="row"><button class="btn ${bad ? 'bad' : 'pri'}" data-a="yes">${esc(yes)}</button><button class="btn" data-a="close">Cancelar</button></div>`); }

  /* ---------- plano do dia ---------- */
  function plan() {
    const d = C.today();
    if (!S.plans[d]) {
      S.plans[d] = C.buildPlan(S, d);
      const old = Object.keys(S.plans).sort().slice(0, -120); old.forEach(k => delete S.plans[k]);
      save();
    }
    return S.plans[d];
  }
  function replan() { const d = C.today(), done = (S.plans[d]?.blocks || []).filter(b => b.done); S.plans[d] = C.buildPlan(S, d, { keep: done }); save(); }
  const pctOf = x => Math.round(x * 100) + '%';
  function finish(id) {
    const b = plan().blocks.find(x => x.id === id), d = C.today(); if (!b || b.done) return;
    b.done = true;
    if (b.topic) {
      b.prev = S.topics[b.topic] || null;
      const r = C.completeTopic(S, b.topic, d), q = `${pctOf(r.acc || 0)} de acerto em ${plural(r.n, 'questão', 'questões')}`; b.next = r.next;
      b.fb = r.why === 'forte' ? `Foi muito bem: ${q}. Pulei uma etapa, e o tema volta em ${dBR(r.next)}.` : r.why === 'fraco' ? `Ainda não firmou: ${q}. As revisões recomeçam, e o tema volta em ${dBR(r.next)}.`
        : r.why === 'semprova' ? `Volta logo, em ${dBR(r.next)}: seu histórico aqui ainda é de ${q}, e não há questões novas para mostrar que melhorou.`
        : r.why === 'prova' ? `Adiantei a revisão para ${dBR(r.next)}, antes da prova.` : `Volta para revisão em ${dBR(r.next)}.${r.n ? '' : ' Faça ou registre questões deste tema para o intervalo se ajustar a você.'}`;
      b.fb = b.fb.replace(/\.\./g, '.');
      if (r.why !== 'normal') C.addLog(S, d, b.topic, b.fb, b.id);
    }
    save();
  }
  function reopen(id) {
    const b = plan().blocks.find(x => x.id === id); if (!b) return;
    b.done = false; delete b.fb; S.log = S.log.filter(l => l.ref !== id);
    if (b.topic) { if (b.prev) S.topics[b.topic] = b.prev; else delete S.topics[b.topic]; }
    save();
  }

  /* ---------- moldura ---------- */
  const NAV = [['hoje', 'Hoje'], ['plano', 'Plano de estudo'], ['feedback', 'Feedback'], ['temas', 'Temas'], ['incidencia', 'O que mais cai'], ['questoes', 'Questões'], ['simulado', 'Simulado'], ['cards', 'Flashcards'], ['caderno', 'Caderno'], ['desempenho', 'Desempenho'], ['banco', 'Banco e provas'], ['ajustes', 'Ajustes']];
  function render(keep) {
    const y = scrollY;
    if (!S.profile) { $('#app').innerHTML = `<main style="margin:auto">${setup()}</main>`; return; }
    const due = C.dueCards(S, C.today()).length;
    const body = sess ? session() : cardSess ? cardView() : VIEWS[view]();
    $('#app').innerHTML = `<div class="shell"><nav aria-label="Principal"><div class="brand"><img src="icon.svg" alt="">Rota Residência</div>
      ${NAV.map(([id, n]) => `<button data-a="go" data-v="${id}" ${view === id && !sess && !cardSess ? 'aria-current="page"' : ''}>${n}${id === 'cards' && due ? `<span class="count">${due}</span>` : ''}</button>`).join('')}
      <div class="state"></div></nav><main>${body}</main></div>`;
    status(); scrollTo(0, keep ? y : 0); drawFigs();
  }

  const topicSelect = (name, val, empty) => `<select name="${name}" data-c="${name}" class="wide"><option value="">${empty}</option>${C.AREAS.map(a => `<optgroup label="${a.name}">${C.TOPICS.filter(t => t.area === a.id).map(t => `<option value="${t.id}" ${t.id === val ? 'selected' : ''}>${esc(t.name)}</option>`).join('')}</optgroup>`).join('')}</select>`;
  const boardOptions = val => S.profile.boards.map(b => `<option value="${esc(b.id)}" ${b.id === val ? 'selected' : ''}>${esc(b.name)}</option>`).join('');

  // nos filtros entram também as provas oficiais do banco, mesmo que ela não vá fazer aquela prova
  const filterBoards = val => boardOptions(val) + [...new Set(S.questions.filter(q => q.exam && q.board).map(q => q.board))].filter(b => !S.profile.boards.some(x => x.id === b)).map(b => `<option value="${esc(b)}" ${b === val ? 'selected' : ''}>${esc(bName(b))}</option>`).join('');

  /* ---------- configuração ---------- */
  const boardRow = (b, sel) => `<div class="board ${sel ? 'on' : ''}" data-id="${esc(b.id)}" data-name="${esc(b.name)}"><label><input type="checkbox" data-c="board" ${sel ? 'checked' : ''}><span>${esc(b.name)}${b.uf && b.uf !== 'Nacional' ? ` <span class="small">${esc(b.uf)}</span>` : ''}</span></label><input type="date" value="${esc(sel?.date || '')}" aria-label="Data da prova ${esc(b.name)}"></div>`;
  function setup() {
    const p = S.profile || { name: '', boards: [], current: 55, target: 80, minutes: [120, 180, 180, 180, 180, 180, 240], self: {} };
    const custom = p.boards.filter(b => !D.BOARDS.some(x => x.id === b.id));
    const mins = [0, 30, 60, 90, 120, 150, 180, 240, 300, 360, 420, 480, 600];
    return `<h1>${S.profile ? 'Ajustes' : 'Vamos montar sua rota'}</h1>
    <p class="sub">${S.profile ? 'Mudou de banca, de horário ou de meta? Salve e o plano se refaz.' : 'Responda o que souber. Tudo pode ser mudado depois, e o plano se refaz sozinho.'}</p>
    <form data-f="setup">
      <div class="card"><label class="f">Como quer ser chamada?<br><input name="name" value="${esc(p.name)}" autocomplete="off" maxlength="40"></label></div>
      <div class="card"><h2>Quais provas vai fazer?</h2><p class="hint">Marque quantas quiser. Se a data ainda não saiu, deixe em branco e confira no edital depois. O acesso direto do ENARE usa a nota do ENAMED: para ele, marque o ENAMED com a data da prova.</p>
        <input type="search" class="wide" data-i="boardq" placeholder="Buscar banca ou estado" aria-label="Buscar banca">
        <div class="boards">${custom.concat(D.BOARDS).map(b => boardRow(b, p.boards.find(x => x.id === b.id))).join('')}</div>
        <div class="row"><input id="newboard" placeholder="Outra banca" aria-label="Nome de outra banca" maxlength="60"><button type="button" class="btn" data-a="addboard">Adicionar</button></div></div>
      <div class="card"><h2>De onde sai e aonde quer chegar</h2><div class="row" style="gap:2rem">
        <label class="f">Acerto hoje, em %<br><input type="number" name="current" min="5" max="99" required value="${p.current}"></label>
        <label class="f">Meta, em %<br><input type="number" name="target" min="10" max="100" required value="${p.target}"></label></div>
        <p class="hint">Não sabe o acerto de hoje? Deixe 55. O app corrige conforme você responde questões.</p></div>
      <div class="card"><h2>Tempo de estudo por dia</h2><div class="days">${[1, 2, 3, 4, 5, 6, 0].map(i => `<label>${DAYS[i]}<select name="m${i}">${[...new Set(mins.concat(p.minutes[i]))].sort((a, b) => a - b).map(m => `<option value="${m}" ${m === p.minutes[i] ? 'selected' : ''}>${m ? dur(m) : 'Folga'}</option>`).join('')}</select></label>`).join('')}</div><p class="hint" style="margin:.7rem 0 0">Plantão ou viagem em um dia só? Mude aquele dia em Plano de estudo.</p>${p.load && p.load !== 1 ? `<div class="row small" style="margin-top:.7rem"><span>O plano está usando ${pctOf(p.load)} desses horários, como combinado no Feedback.</span><button type="button" class="btn txt" data-a="loadreset">Voltar a 100%</button></div>` : ''}</div>
      <div class="card"><h2>Como se sente em cada área?</h2><p class="hint">1 é muito insegura, 5 é muito segura.</p><div class="self">${C.AREAS.map(a => `<span id="s${a.id}">${a.name}</span><span class="seg" role="radiogroup" aria-labelledby="s${a.id}">${[1, 2, 3, 4, 5].map(n => `<label><input type="radio" name="s${a.id}" value="${n}" ${(p.self[a.id] ?? 3) === n ? 'checked' : ''}><span>${n}</span></label>`).join('')}</span>`).join('')}</div></div>
      ${S.profile ? '' : `<div class="card"><label class="row"><input type="checkbox" name="starter" checked><span style="flex:1">Começar com ${D.STARTER_CARDS.length} flashcards e ${D.STARTER_QUESTIONS.length} questões comentadas</span></label><p class="hint" style="margin:.5rem 0 0">Foram escritos por IA para este app. Confira com sua fonte de estudo antes de confiar. As provas oficiais do Inep entram sozinhas, à parte.</p></div>`}
      <div class="row"><button class="btn pri">${S.profile ? 'Salvar e refazer o plano' : 'Montar meu plano'}</button></div>
    </form>
    ${S.profile ? `<div class="card" style="margin-top:2rem"><h2>Cópia de segurança</h2><p class="small">O app já guarda uma cópia por dia na pasta <code>dados/backups</code>, com as últimas 30. Baixe uma cópia extra antes de trocar de computador.</p><div class="row"><button class="btn" data-a="export">Baixar cópia</button><label class="btn">Restaurar cópia<input type="file" accept=".json,application/json" data-c="restore" hidden></label></div></div>` : ''}`;
  }

  /* ---------- hoje ---------- */
  const TYPE = {
    cards: ['Flashcards do dia', () => 'Revisão espaçada'],
    redo: ['Refazer questões', b => plural(b.nq, 'questão que você errou ou respondeu em dúvida', 'questões que você errou ou respondeu em dúvida')],
    mock: ['Simulado', b => `${b.nq} questões, com tempo`],
    new: ['Tema novo', b => `Teoria primeiro, depois umas ${b.nq} questões`],
    review: ['Revisão', b => `Releia seus pontos fracos e faça umas ${b.nq} questões`],
    check: ['Checagem', b => `Sem teoria: umas ${b.nq} questões para confirmar`],
    daily: ['Flashcards e questões para refazer', () => 'Conforme o que estiver pendente'],
    diag: ['Diagnóstico inicial', () => 'Ponto de partida do plano'],
    boost: ['Reforço', b => `Um dos seus temas mais fracos. Umas ${b.nq} questões`]
  };
  function block(b) {
    const [n, d] = TYPE[b.type], title = b.topic ? tName(b.topic) : n;
    const has = b.topic ? C.pickForTopic(S, b.topic, 1).length : 0;
    const weak = b.topic && !b.done ? C.weakAbilities(S, b.topic).slice(0, 2) : [], nn = b.topic ? notesOf(b.topic).length : 0;
    let acts = '';
    if (b.type === 'diag') acts = '';
    else if (b.done) acts = `<button class="btn txt" data-a="reopen" data-id="${b.id}">Desfazer</button>`;
    else if (b.type === 'cards') acts = `<button class="btn pri" data-a="cards" data-id="${b.id}">Começar</button>`;
    else if (b.type === 'redo') acts = `<button class="btn pri" data-a="redo" data-id="${b.id}">Começar</button>`;
    else if (b.type === 'mock') acts = `<button class="btn pri" data-a="mockblock" data-id="${b.id}">Começar</button>`;
    else acts = `<button class="btn pri" data-a="done" data-id="${b.id}">Concluir</button>${has ? `<button class="btn" data-a="practopic" data-t="${b.topic}" data-n="${b.nq}">Praticar questões</button>` : ''}<button class="btn txt" data-a="ext" data-t="${b.topic}">Registrar resultado</button>`;
    if (b.topic && !b.done) acts += `<button class="btn txt" data-a="${nn ? 'topicnotes' : 'newnote'}" data-t="${b.topic}">${nn ? plural(nn, 'anotação', 'anotações') : 'Anotar'}</button>`;
    return `<li class="${b.done ? 'done' : ''}"><div class="min">${b.min} min</div><div class="stop"></div><div class="card"><p class="area">${b.topic ? `${n} · ${aName(b.topic)}` : d(b)}</p><h3>${esc(title)}</h3>${b.done && b.fb ? `<p class="small focus">${esc(b.fb)}</p>` : ''}${b.topic && !b.done ? `<p class="small" style="margin:0">${b.deep ? 'Volte à teoria e depois faça umas 10 questões' : d(b)}</p>` : ''}${b.why && !b.done ? `<p class="small why"><b>Por que hoje:</b> ${esc(b.why)}</p>` : ''}${b.topic && !b.done ? `<details class="guide"><summary>${guideSum(b.topic)}</summary>${checklist(b.topic)}</details>` : ''}${weak.length ? `<p class="small focus">Foque em: ${weak.map(w => esc(w.name.toLowerCase())).join('; ')}</p>` : ''}${acts ? `<div class="row acts">${acts}</div>` : ''}</div></li>`;
  }
  /* roteiro do tema: o que dominar, com marcação */
  const guideSum = t => `O que dominar (${(S.guide[t] || []).length} de ${G[t].length})`;
  const checklist = t => `<ul class="chk">${G[t].map((x, i) => `<li><label><input type="checkbox" data-c="gcheck" data-t="${t}" data-i="${i}" ${(S.guide[t] || []).includes(i) ? 'checked' : ''}><span>${esc(x)}</span></label></li>`).join('')}</ul>`;

  const loadCard = l => `<div class="note"><h2>${l.to < l.from ? 'Quer um plano mais leve?' : 'Quer estudar um pouco mais?'}</h2><p>${esc(l.why)} Posso planejar com ${pctOf(l.to)} dos horários que você cadastrou, em vez de ${pctOf(l.from)}. Dá uns ${dur(Math.round(S.profile.minutes.reduce((a, b) => a + b, 0) * l.to / 5) * 5)} por semana.</p><div class="row"><button class="btn pri" data-a="loadyes">Ajustar</button><button class="btn" data-a="loadno">Manter como está</button></div></div>`;
  function alertCard(d) {
    if (!S.diag && S.attempts.length < 30) {
      const n = C.diagnostic(S).length;
      if (n >= 10) return `<div class="note"><h2>Comece pelo diagnóstico</h2><p>São ${n} questões das cinco áreas, uns ${dur(n * 2)}. O resultado corrige sua autoavaliação, e o plano já muda hoje.</p><div class="row"><button class="btn pri" data-a="diag">Fazer agora</button><button class="btn txt" data-a="diagskip">Pular</button></div></div>`;
    }
    const l = C.loadAdvice(S, d); if (l) return loadCard(l);
    const dow = C.parse(d).getDay(), from = dow === 0 ? C.weekStart(d) : dow === 1 ? C.addDays(d, -7) : null;
    if (from && !S.checkins.some(c => c.week === from) && C.weekReport(S, from, d).done > 0) return `<div class="note row between"><span><b>O balanço da semana está pronto.</b> Veja o que melhorou e diga como foi o ritmo.</span><button class="btn pri" data-a="week" data-w="${from}">Ver balanço</button></div>`;
    return '';
  }
  function hoje() {
    const p = plan(), d = C.today(), ex = C.nextExam(S, d), done = p.blocks.filter(b => b.done).reduce((s, b) => s + b.min, 0), all = p.blocks.reduce((s, b) => s + b.min, 0);
    const est = C.estimate(S, d), nm = S.profile.name, ph = C.phaseOf(S, d), news = S.log.filter(l => l.date === d && !p.blocks.some(b => b.id === l.ref));
    const left = ex ? C.diffDays(d, ex.date) : null;
    return `<h1>${nm ? `Oi, ${esc(nm)}` : 'Hoje'}</h1><p class="sub">${C.parse(d).toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' })}${ex ? ` · Fase: ${ph.name}` : ''}</p>
    <dl class="stats num"><div><dt>Estudo de hoje</dt><dd>${dur(done)} <small>de ${dur(all)}</small></dd></div><div><dt>Acerto estimado</dt><dd>${pct(est)} <small>meta ${S.profile.target}%</small></dd></div>${ex ? `<div><dt>${esc(ex.name)}</dt><dd>${left === 0 ? 'É hoje' : plural(left, 'dia', 'dias')}</dd></div>` : ''}</dl>
    ${alertCard(d)}
    ${news.length ? `<div class="card"><h2>O que mudou hoje no plano</h2>${logList(news, true)}</div>` : ''}
    ${p.blocks.length ? `<ol class="route">${p.blocks.map(block).join('')}<li class="end"><div class="min"></div><div class="stop"></div><div class="body">${done >= all ? 'Dia concluído. Pode descansar.' : ex ? `${esc(ex.name)}, ${dBR(ex.date, { day: 'numeric', month: 'long', year: 'numeric' })}` : 'Coloque a data da prova em Ajustes para ver a contagem'}</div></li></ol>
    <div class="row" style="margin-top:1rem"><button class="btn" data-a="replan">Refazer o plano de hoje</button><button class="btn txt" data-a="daytime" data-d="${d}">Mudar o tempo de hoje</button></div>`
      : ph.id === 'prova' ? '<div class="card"><h2>Hoje é dia de prova</h2><p>Nada para estudar. Confira documento, local e horário. Boa prova!</p></div>'
      : `<div class="card"><h2>Hoje é folga</h2><p>Se quiser adiantar alguma coisa, diga quanto tempo tem.</p><button class="btn" data-a="daytime" data-d="${d}">Tenho um tempo hoje</button></div>`}`;
  }
  const logList = (l, noDate) => `<ul class="log ${noDate ? 'nod' : ''}">${l.map(x => `<li>${noDate ? '' : `<span class="small num">${dBR(x.date)}</span>`}<span>${x.topic ? `<b>${esc(tName(x.topic))}.</b> ` : ''}${esc(x.text)}</span></li>`).join('')}</ul>`;

  /* ---------- plano de estudo ---------- */
  function plano() {
    const d = C.today(); plan();
    const r = C.schedule(S, d), ex = r.exam, near = C.simulate(S, d, 8).days, weeks = r.weeks.filter(w => w.from > d), ph = C.phaseOf(S, d);
    const count = w => [w.fresh.length && plural(w.fresh.length, 'tema novo', 'temas novos'), w.reviews && plural(w.reviews, 'revisão', 'revisões'), w.boosts && plural(w.boosts, 'reforço', 'reforços'), w.mocks && plural(w.mocks, 'simulado', 'simulados')].filter(Boolean).join(', ') || 'Folga';
    const groups = []; weeks.forEach(w => { const g = groups[groups.length - 1]; if (g && g.id === w.phase.id) g.l.push(w); else groups.push({ id: w.phase.id, phase: w.phase, l: [w] }); });
    const dayCard = (p, i) => { const l = p.blocks.filter(b => b.type !== 'daily' && b.type !== 'cards' && b.type !== 'redo'), exc = p.date in S.exc; return `<div class="card"><h3>${i === 0 ? 'Hoje' : i === 1 ? 'Amanhã' : DAYS[C.parse(p.date).getDay()]} <span class="small">${dBR(p.date)}</span></h3>${ex && p.date === ex.date ? `<p><b>${esc(ex.name)}</b></p>` : l.length ? `<ul>${l.map(b => `<li>${b.topic ? esc(tName(b.topic)) : 'Simulado'}<br><span class="small">${TYPE[b.type][0]} · ${b.min} min</span></li>`).join('')}</ul>` : `<p class="small">${p.total ? 'Flashcards e questões para refazer' : 'Folga'}</p>`}<button class="btn txt small" data-a="daytime" data-d="${p.date}">${exc ? `${S.exc[p.date] ? dur(S.exc[p.date]) : 'Folga'}, só neste dia` : 'Mudar tempo'}</button></div>`; };
    const seen = a => C.TOPICS.filter(t => t.area === a.id && S.topics[t.id]).length, tot = a => C.TOPICS.filter(t => t.area === a.id).length;
    return `<h1>Plano de estudo</h1><p class="sub">Vai de hoje até a prova e se refaz todo dia com o que você fez, acertou e errou. O que ficar para trás volta para a fila.</p>
    <div class="note">${ex ? `Até ${esc(ex.name)}, em ${dBR(ex.date, { day: 'numeric', month: 'long', year: 'numeric' })}` : 'Em seis meses'}, neste ritmo, você passa por <b>${r.covered} de ${C.TOPICS.length} temas</b>, cerca de ${pct(r.weight * 100)} do peso estimado da prova.${r.off ? ` Você tirou ${plural(r.off, 'tema', 'temas')} do plano, que ${r.off === 1 ? 'vale' : 'valem'} cerca de ${pct(r.offWeight * 100)} da prova.` : ''}${r.short ? (r.extra ? ` Com mais ${dur(r.extra)} por dia de estudo, cobriria quase tudo${r.off ? ' o que ficou no plano' : ''}.` : ex ? ' O tempo não cobre tudo, então o plano começa pelos temas que mais pesam.' : '') : ''}${ex ? '' : ' Coloque a data da prova em Ajustes para o plano ganhar fases.'}</div>
    ${ex ? `<p><b>Fase atual: ${ph.name}.</b> ${ph.text}</p>` : ''}
    ${focusCard()}
    <h2 style="margin-top:1.5rem">Próximos dias</h2><div class="week">${near.map(dayCard).join('')}</div>
    <p class="small" style="margin:1rem 0 1.75rem">Os flashcards e as questões para refazer entram no dia, conforme o que estiver pendente.</p>
    <div class="card"><h2>Temas já vistos por área</h2>${C.AREAS.map(a => hbar(a.name, 100 * seen(a) / tot(a), `${seen(a)} de ${tot(a)}`)).join('')}</div>
    ${groups.map(g => `<div class="card"><h2>${g.phase.name} <span class="small">${dBR(g.l[0].from)} a ${dBR(ex && g.l[g.l.length - 1].to > ex.date ? ex.date : g.l[g.l.length - 1].to)}</span></h2>${ex ? `<p class="small">${g.phase.text}</p>` : ''}${g.l.map(w => `<details class="wk"><summary><span>${dBR(w.from)} a ${dBR(w.to)}</span><span class="small">${count(w)} · ${dur(w.min)}</span></summary>${w.fresh.length ? `<p class="small"><b>Temas novos:</b> ${w.fresh.map(t => esc(tName(t))).join(', ')}</p>` : '<p class="small">Sem tema novo previsto: a semana é de revisão, questões e pontos fracos.</p>'}</details>`).join('')}</div>`).join('')}`;
  }

  /* ---------- feedback ---------- */
  function feedback() {
    const d = C.today(), now = C.weekStart(d), first = C.weekStart(S.profile.created); if (!wk || wk > now) wk = now;
    const r = C.weekReport(S, wk, d), cur = wk === now, ins = C.insights(S, d), ck = S.checkins.find(c => c.week === wk), ctx = C.context(S, d), gains = C.areaGain(S, ctx), l = C.loadAdvice(S, d);
    const ratio = r.due ? r.done / r.due : null, est = C.estimate(S, d);
    const pace = !r.due && !r.n ? (cur ? 'A semana está começando.' : 'Nenhum estudo previsto nesta semana.') : !r.due || ratio >= 0.9 ? 'Você está cumprindo o plano.' : ratio >= 0.65 ? 'Quase tudo do plano foi feito.' : r.done || r.n ? 'O estudo andou, mas abaixo do planejado.' : 'Ainda não há estudo registrado nesta semana.';
    const tr = r.trend == null ? (r.n ? 'Ainda são poucas questões para comparar com a semana anterior.' : '') : Math.abs(r.trend) < 5 ? 'O acerto ficou estável em relação à semana anterior.' : `O acerto ${r.trend > 0 ? 'subiu' : 'caiu'} ${Math.round(Math.abs(r.trend))} pontos em relação à semana anterior.`;
    return `<h1>Feedback</h1><p class="sub">Como foi a semana, o que seus erros mostram e o que o plano mudou por causa disso.</p>
    <div class="row" style="margin-bottom:1.25rem"><button class="btn" data-a="week" data-w="${C.addDays(wk, -7)}" ${wk <= first ? 'disabled' : ''}>Semana anterior</button><b class="num">${dBR(r.from)} a ${dBR(r.to)}</b><button class="btn" data-a="week" data-w="${C.addDays(wk, 7)}" ${cur ? 'disabled' : ''}>Próxima semana</button></div>
    <div class="card"><h2>${pace}</h2>${tr ? `<p>${tr}</p>` : ''}
      <dl class="stats num" style="margin-bottom:1rem"><div><dt>Estudo concluído</dt><dd>${dur(r.done)} <small>de ${dur(r.planned)} na semana</small></dd></div><div><dt>Dias com estudo</dt><dd>${r.active}${r.study ? ` <small>de ${r.study}</small>` : ''}</dd></div><div><dt>Questões</dt><dd>${r.n}${r.n ? ` <small>${pct(r.pct)} de acerto</small>` : ''}</dd></div></dl>
      ${r.days.filter(x => !x.off).map(x => `<div class="hbar day"><span>${DAYS[C.parse(x.date).getDay()]}</span><div class="track" role="img" aria-label="${dur(x.done)} de ${dur(x.plan)}">${x.plan ? `<s></s><i style="width:${Math.min(100, 100 * x.done / x.plan)}%"></i>` : ''}</div><span class="small num">${x.plan ? `${dur(x.done)} de ${dur(x.plan)}` : 'Folga'}</span></div>`).join('')}
      ${r.topics.length ? `<p class="small" style="margin:1rem 0 0"><b>Temas concluídos:</b> ${[...new Set(r.topics)].map(t => esc(tName(t))).join(', ')}</p>` : ''}</div>
    ${wk >= C.addDays(now, -7) ? `<div class="card"><h2>Como foi o ritmo?</h2><p class="small">Sua resposta ajusta a carga das próximas semanas.</p><span class="segb" role="group" aria-label="Ritmo da semana">${[['leve', 'Leve'], ['certa', 'Na medida'], ['pesada', 'Pesada']].map(([v, t]) => `<button data-a="checkin" data-v="${v}" aria-pressed="${ck?.feel === v}">${t}</button>`).join('')}</span></div>` : ''}
    ${l ? loadCard(l) : ''}
    <div class="card"><h2>O que seus resultados mostram</h2>${ins.map(i => `<div class="ins ${i.tone}"><h3>${esc(i.title)}</h3><p>${esc(i.text)}</p>${i.act ? `<button class="btn" data-a="${{ topic: 'guide', errors: 'goerrs', plan: 'go' }[i.act.a]}" data-v="plano" data-t="${i.act.topic || ''}">${{ topic: 'Ver roteiro do tema', errors: 'Abrir meus erros', plan: 'Ver o plano' }[i.act.a]}</button>` : ''}</div>`).join('') || '<p>Sem pontos de atenção por enquanto.</p>'}${S.attempts.length < 30 ? '<p class="small" style="margin:.8rem 0 0">Com umas 30 questões respondidas, e o motivo marcado em cada erro, esta parte fica bem mais específica.</p>' : ''}</div>
    <div class="card"><h2>Onde estão os pontos</h2><p class="small">Quanto seu acerto estimado, hoje em ${pct(est)}, subiria se cada área chegasse à meta de ${S.profile.target}%.</p><table><thead><tr><th>Área</th><th class="n">Peso na prova</th><th class="n">Pontos a ganhar</th></tr></thead><tbody>${gains.map(g => `<tr><td>${g.name}</td><td class="n">${pct(100 * C.TOPICS.filter(t => t.area === g.id).reduce((s, t) => s + ctx.w[t.id], 0))}</td><td class="n">${g.gain.toFixed(1).replace('.', ',')}</td></tr>`).join('')}</tbody></table></div>
    <div class="card"><h2>O que mudou no plano</h2>${S.log.length ? logList(S.log.slice(-12).reverse()) : '<p>Nenhum ajuste ainda. Quando um tema for muito bem ou muito mal, a mudança e o motivo aparecem aqui.</p>'}</div>`;
  }

  /* ---------- temas ---------- */
  function focusCard() {
    const f = C.focusOn(S, C.today());
    return f ? `<div class="note row between"><span><b>Foco em ${C.AREAS.find(a => a.id === f.area).name} até ${dBR(f.until, { day: 'numeric', month: 'long' })}.</b> Os temas novos dessa área vêm primeiro. As revisões das outras continuam.</span><button class="btn" data-a="unfocus">Encerrar foco</button></div>`
      : `<form class="card" data-f="focus"><h2>Focar em uma área</h2><p class="small">Os temas novos dessa área passam na frente durante o período. As revisões das outras continuam, para você não perder o que já estudou.</p><div class="row" style="align-items:end"><label>Área<br><select name="area">${C.AREAS.map(a => `<option value="${a.id}">${a.name}</option>`).join('')}</select></label><label>Por<br><select name="days"><option value="7">1 semana</option><option value="14" selected>2 semanas</option><option value="30">1 mês</option><option value="60">2 meses</option></select></label><button class="btn">Focar</button></div></form>`;
  }
  function temas() {
    const ctx = C.context(S, C.today()), cnt = C.mastery(S, C.today()).count, imported = S.questions.filter(q => q.exam && C.TOPIC[q.topic] && C.ofBoard(q, C.myBoards(S))).length, off = C.TOPICS.filter(t => C.isOff(S, t.id));
    return `<h1>Temas</h1><p class="sub">O peso de cada área vem de um levantamento público das suas bancas, e a divisão entre os temas é uma estimativa. ${imported ? `${imported} questões de provas anteriores das suas bancas já corrigem esses números.` : 'Suas bancas ainda não têm prova no banco. Importe uma em Banco e provas para corrigir esses números.'} Não quer estudar algum? Tire do plano, e ele volta quando você quiser.</p>
    ${off.length ? `<div class="note row between"><span><b>${plural(off.length, 'tema está', 'temas estão')} fora do plano.</b> ${off.length === 1 ? 'Vale' : 'Valem'} cerca de ${pct(100 * off.reduce((s, t) => s + ctx.w[t.id], 0))} da prova.</span><button class="btn" data-a="allon">Voltar todos</button></div>` : ''}
    ${C.AREAS.map(a => `<div class="card"><div class="row between" style="margin-bottom:.8rem"><h2 style="margin:0">${a.name}</h2><button class="btn txt small" data-a="areaoff" data-v="${a.id}">${C.TOPICS.some(t => t.area === a.id && !C.isOff(S, t.id)) ? 'Tirar a área do plano' : 'Voltar a área ao plano'}</button></div><div class="scroll"><table><thead><tr><th>Tema</th><th class="n">Peso</th><th class="n">Domínio</th><th class="n">Questões</th><th>Próxima revisão</th><th>Importância</th></tr></thead><tbody>
    ${C.TOPICS.filter(t => t.area === a.id).sort((x, y) => ctx.w[y.id] - ctx.w[x.id]).map(t => { const s = S.topics[t.id], r = S.relevance[t.id] || t.rel, out = C.isOff(S, t.id); return `<tr class="${out ? 'off' : ''}"><td><button class="lnk" data-a="guide" data-t="${t.id}">${esc(t.name)}</button></td><td class="n">${(ctx.w[t.id] * 100).toFixed(1).replace('.', ',')}%</td><td class="n">${pct(ctx.m[t.id] * 100)}</td><td class="n">${cnt[t.id] || 0}</td><td class="small">${out ? `Fora do plano<br><button class="lnk" data-a="topicon" data-t="${t.id}">Voltar ao plano</button>` : `${s ? dBR(s.next) : S.pins[t.id] ? 'Próximo da fila' : 'Ainda não visto'}<br>${s && s.next <= C.today() || S.pins[t.id] ? '' : `<button class="lnk" data-a="pin" data-t="${t.id}">Adiantar</button> · `}<button class="lnk" data-a="topicoff" data-t="${t.id}" aria-label="Tirar ${esc(t.name)} do plano">Tirar</button>`}</td><td><select data-c="rel" data-t="${t.id}" aria-label="Importância de ${esc(t.name)}">${['', 'Baixa', 'Média', 'Alta'].map((n, i) => i ? `<option value="${i}" ${r === i ? 'selected' : ''}>${n}</option>` : '').join('')}</select></td></tr>`; }).join('')}</tbody></table></div></div>`).join('')}`;
  }

  /* ---------- questões ---------- */
  function pool() {
    const last = C.lastAttempts(S);
    return S.questions.filter(q => C.gradable(q) && (!flt.board || C.ofBoard(q, new Set([flt.board]))) && (!flt.area || C.TOPIC[q.topic]?.area === flt.area) && (!flt.topic || q.topic === flt.topic)
      && (flt.kind === 'todas' || (flt.kind === 'novas' && !last[q.id]) || (flt.kind === 'erradas' && last[q.id] && !last[q.id].correct)));
  }
  const filters = () => `<div class="row"><label>Banca<br><select data-c="fboard"><option value="">Todas</option>${filterBoards(flt.board)}</select></label><label>Área<br><select data-c="farea"><option value="">Todas</option>${C.AREAS.map(a => `<option value="${a.id}" ${flt.area === a.id ? 'selected' : ''}>${a.name}</option>`).join('')}</select></label></div>`;
  function questoes() {
    const n = pool().length;
    return `<h1>Questões</h1><p class="sub">Treino livre, com correção na hora. O que você errar volta sozinho no plano, três dias depois.</p>
    <div class="card">${filters()}<label class="f" style="margin-top:.9rem">Tema${topicSelect('ftopic', flt.topic, 'Todos')}</label>
    <div class="row"><label>Quais<br><select data-c="fkind">${[['todas', 'Todas'], ['novas', 'Ainda não feitas'], ['erradas', 'Que errei na última vez']].map(([v, t]) => `<option value="${v}" ${flt.kind === v ? 'selected' : ''}>${t}</option>`).join('')}</select></label><label>Quantas<br><input type="number" data-c="fn" min="1" max="200" value="${flt.n}"></label></div>
    <div class="row" style="margin-top:1.1rem"><button class="btn pri" data-a="practice" ${n ? '' : 'disabled'}>Começar treino</button><span class="small">${plural(n, 'questão disponível', 'questões disponíveis')}</span></div></div>
    <div class="card"><h2>Fez questões em outro lugar?</h2><p class="small">Registre o resultado e ele entra no cálculo do plano.</p><button class="btn" data-a="ext" data-t="">Registrar resultado</button></div>
    ${inep.status.running || !inep.provas.length ? `<div class="note">${inep.status.running ? '<span id="exstat">' + esc(examNews()) + '</span>' : 'As provas oficiais do Inep ainda não foram baixadas. Veja em <b>Banco e provas</b>.'}</div>` : ''}`;
  }
  function simulado() {
    const n = pool().length, q = Math.min(n, flt.mock || 50);
    return `<h1>Simulado</h1><p class="sub">Sem correção durante a prova. O resultado sai no fim, por área.</p>
    <div class="card">${filters()}<div class="row" style="margin-top:.9rem"><label>Questões<br><input type="number" data-c="fmock" min="1" max="200" value="${flt.mock || 50}"></label></div>
    <div class="row" style="margin-top:1.1rem"><button class="btn pri" data-a="mock" ${n ? '' : 'disabled'}>Começar simulado</button><span class="small">${n ? `${plural(q, 'questão', 'questões')}, ${dur(q * 2)}` : 'Nenhuma questão com esse filtro'}</span></div></div>
    ${S.mocks.length ? `<div class="card"><h2>Simulados feitos</h2><table><thead><tr><th>Data</th><th class="n">Questões</th><th class="n">Acerto</th></tr></thead><tbody>${S.mocks.slice().reverse().map(m => `<tr><td>${dBR(m.date, { day: 'numeric', month: 'short', year: 'numeric' })}</td><td class="n">${m.total}</td><td class="n">${pct(100 * m.correct / m.total)}</td></tr>`).join('')}</tbody></table></div>` : ''}`;
  }
  const qById = id => S.questions.find(q => q.id === id);
  function start(kind, qs, extra) {
    if (!qs.length) return toast('Nenhuma questão disponível para isso.');
    sess = Object.assign({ kind, qids: qs.map(q => q.id), i: 0, ans: {}, att: {}, gs: {}, tm: {}, at: Date.now(), sel: null, end: kind === 'mock' ? Date.now() + qs.length * 120000 : null }, extra); keepSess(); render();
  }
  function tick() {
    if (!sess || sess.over) return; const id = sess.qids[sess.i], now = Date.now(); sess.tm = sess.tm || {}; sess.gs = sess.gs || {};
    if (sess.at && (sess.kind === 'mock' || !(id in sess.ans))) sess.tm[id] = (sess.tm[id] || 0) + Math.min(600, (now - sess.at) / 1000);
    sess.at = now;
  }
  const exName = q => inep.provas.find(p => p.id === q.src)?.nome.replace(/ \(.*/, '');
  const orig = q => q.official ? `<p class="small" style="margin:0 0 1rem"><a href="/api/provas/${esc(q.src)}.pdf${q.page ? '#page=' + q.page : ''}" target="_blank" rel="noreferrer">Ver na prova original</a> · Fonte: Inep</p>` : '';
  const meta = q => q.official ? `${exName(q) || bName(q.board)} · questão ${q.n}` : [q.board && bName(q.board), q.year, q.n && `questão ${q.n}`].filter(Boolean).join(' · ') || (q.starter ? 'Exemplo inicial, escrito por IA' : 'Questão própria');
  const img = q => q.image?.startsWith('data:image/') ? `<img class="qimg" src="${esc(q.image)}" alt="Imagem da questão">` : q.figs?.length ? q.figs.map(f => `<canvas class="qimg fig" data-src="${esc(q.src)}" data-p="${f.p}" data-box="${f.box.join()}" role="img" aria-label="Figura da questão, recortada da prova original"></canvas>`).join('') : q.needsImage ? `<p class="note small">${q.official ? 'Esta questão pode depender de uma figura ou tabela. Confira na prova original antes de responder.' : 'Esta questão cita uma imagem que não veio do PDF. Dá para anexar em Editar.'}</p>` : '';
  /* recorta a figura direto do PDF oficial guardado neste computador */
  const docs = {};
  async function drawFigs() {
    for (const c of $$('canvas.fig')) {
      try {
        const lib = await pdfLib(), src = c.dataset.src, p = await (await (docs[src] ||= lib.getDocument(Object.assign({ url: `/api/provas/${src}.pdf` }, PDFOPT)).promise)).getPage(+c.dataset.p);
        const [bx0, y0, bx1, y1] = c.dataset.box.split(',').map(Number), x0 = bx0 - 6, x1 = bx1 + 6, k = Math.min(3, 1400 / (x1 - x0)), v = p.getViewport({ scale: k }), [ax, ay] = v.convertToViewportPoint(x0, y1);
        c.width = (x1 - x0) * k; c.height = (y1 - y0) * k; c.style.maxWidth = `min(100%, ${Math.round((x1 - x0) * 1.7)}px)`;
        await p.render({ canvasContext: c.getContext('2d'), viewport: p.getViewport({ scale: k, offsetX: -ax, offsetY: -ay }) }).promise; c.dataset.ok = 1;
      } catch { delete docs[c.dataset.src]; if (c.isConnected) c.outerHTML = '<p class="note small">Não consegui mostrar a figura aqui. Abra a prova original para ver.</p>'; }
    }
  }
  function session() {
    if (sess.over) return result();
    const q = qById(sess.qids[sess.i]); if (!q) { sess = null; keepSess(); return VIEWS[view](); }
    const mock = sess.kind === 'mock', shown = !mock && q.id in sess.ans, my = sess.ans[q.id], att = shown && S.attempts.find(a => a.id === sess.att[q.id]);
    return `<div class="row between" style="margin-bottom:.6rem"><span class="small num">Questão ${sess.i + 1} de ${sess.qids.length}</span>${mock ? '<span class="num" id="clock" role="timer"></span>' : ''}<button class="btn txt" data-a="quit">${mock ? 'Entregar' : 'Encerrar'}</button></div>
    <div class="bar" style="margin-bottom:1.25rem"><i style="width:${100 * (mock ? Object.keys(sess.ans).length : sess.i + (shown ? 1 : 0)) / sess.qids.length}%"></i></div>
    <div class="card"><p class="small">${esc(meta(q))}${shown ? ` · ${esc(tName(q.topic))}` : ''}</p>${orig(q)}${img(q)}<div class="stem">${esc(q.stem)}</div>
    <div class="opts">${q.options.map((o, i) => { const sel = mock ? my === i : sess.sel === i, ok = shown && i === q.answer, no = shown && i === my && !ok; return `<button class="opt ${ok ? 'ok' : no ? 'no' : sel && !shown ? 'sel' : ''}" data-a="opt" data-i="${i}" aria-pressed="${shown ? my === i : sel}" ${shown ? 'disabled' : ''}><b>${L(i)}</b><span>${esc(o)}</span>${ok ? '<em>Correta</em>' : no ? '<em>Sua resposta</em>' : ''}</button>`; }).join('')}</div>
    ${shown ? '' : `<label class="row small" style="margin-bottom:1rem"><input type="checkbox" data-c="guess" ${sess.gs?.[q.id] ? 'checked' : ''}>Vou no chute</label>`}
    ${mock ? `<div class="row"><button class="btn" data-a="prev" ${sess.i ? '' : 'disabled'}>Anterior</button><button class="btn pri" data-a="next">${sess.i + 1 < sess.qids.length ? 'Próxima' : 'Entregar'}</button></div>`
      : !shown ? `<button class="btn pri" data-a="answer" ${sess.sel == null ? 'disabled' : ''}>Responder</button>`
        : `${q.explanation ? `<div class="expl"><h3>Comentário</h3><p>${esc(q.explanation)}</p></div>` : q.official ? `<div class="expl"><p class="small">O gabarito é o oficial, mas o Inep não publica comentário. Se quiser guardar o seu, use Editar.</p>${G[q.topic] ? `<details class="guide"><summary>${guideSum(q.topic)}</summary>${checklist(q.topic)}</details>` : ''}</div>` : ''}
      ${att ? reflect(q, att) : ''}${topicNotes(q.topic)}
      <div class="row"><button class="btn pri" data-a="next">${sess.i + 1 < sess.qids.length ? 'Próxima questão' : 'Ver resultado'}</button><button class="btn" data-a="cardfrom" data-id="${q.id}">Criar flashcard</button><button class="btn" data-a="newnote" data-t="${q.topic || ''}" data-q="${q.id}">Anotar</button><button class="btn txt" data-a="editq" data-id="${q.id}">Editar</button></div>`}</div>
    ${mock ? `<div class="grid-nav" aria-label="Ir para a questão">${sess.qids.map((id, i) => `<button class="${id in sess.ans ? 'a' : ''} ${i === sess.i ? 'cur' : ''}" data-a="jump" data-i="${i}" aria-label="Questão ${i + 1}${id in sess.ans ? ', respondida' : ''}">${i + 1}</button>`).join('')}</div>` : ''}`;
  }
  const RATES = [['seguro', 'Segurança'], ['duvida', 'Dúvida'], ['dificuldade', 'Dificuldade']];
  function reflect(q, a) {
    const sk = a.sk || C.abilitiesOf(q).map(x => ({ ...x, r: null }));
    return `<div class="reflect" data-att="${a.id}">${a.correct ? '' : `<h3>Por que errou?</h3><div class="row" style="margin-bottom:1.1rem">${D.SKILLS.map(s => `<button class="btn" data-a="feel" data-v="${s.id}" aria-pressed="${a.skill === s.id}">${s.name}</button>`).join('')}</div>`}
    <h3>Como foi em cada habilidade?</h3>${sk.map((k, i) => `<div class="sk" data-k="${i}"><span>${esc(k.name)}</span><span class="segb" role="group" aria-label="${esc(k.name)}">${RATES.map(([v, t]) => `<button data-a="rate" data-v="${v}" aria-pressed="${k.r === v}">${t}</button>`).join('')}</span></div>`).join('')}${sk.length > 1 && a.correct ? '<button class="btn txt" data-a="rateall" style="margin-left:-.4rem">Segurança em todas</button>' : ''}</div>`;
  }
  const paint = box => { const a = S.attempts.find(x => x.id === box.dataset.att); $$('.sk', box).forEach((r, i) => $$('button', r).forEach(b => b.setAttribute('aria-pressed', a.sk?.[i]?.r === b.dataset.v))); $$('[data-a=feel]', box).forEach(b => b.setAttribute('aria-pressed', a.skill === b.dataset.v)); };
  const boxOf = e => { const box = e.closest('.reflect'), a = S.attempts.find(x => x.id === box.dataset.att); return { box, a, q: qById(a.qid) }; };
  function record(q, my, mode) {
    const a = { id: C.uid(), qid: q.id, topic: q.topic, correct: my === q.answer, guess: !!sess.gs?.[q.id] && my >= 0, secs: Math.round(sess.tm?.[q.id] || 0), conf: null, skill: null, date: C.today(), ts: Date.now(), mode };
    S.attempts.push(a); return a;
  }
  function endSession() {
    tick(); const d = C.today(), before = sess.diag ? C.estimate(S, d) : null;
    if (sess.kind === 'mock') {
      let ok = 0;
      sess.qids.forEach(id => { const q = qById(id); if (q) { const a = record(q, sess.ans[id] ?? -1, 'mock'); sess.att[id] = a.id; ok += a.correct ? 1 : 0; } });
      if (sess.diag) S.diag = { date: d, total: sess.qids.length, correct: ok }; else S.mocks.push({ date: d, total: sess.qids.length, correct: ok });
    }
    const answered = Object.keys(sess.ans).length;
    if (sess.blockId && (sess.kind === 'mock' || answered === sess.qids.length)) finish(sess.blockId);
    if (!answered && sess.kind !== 'mock') { sess = null; keepSess(); return render(); }
    sess.moved = C.adaptAfter(S, sess.qids.filter(id => id in sess.att).map(id => qById(id)?.topic), d);
    const ar = C.AREAS.map(a => { const l = sess.qids.map(qById).filter(q => q && C.TOPIC[q.topic]?.area === a.id && q.id in sess.att); return { name: a.name, p: l.filter(q => sess.ans[q.id] === q.answer).length / (l.length || 1) }; }).sort((a, b) => a.p - b.p), weakA = ar[1].p - ar[0].p > 0.1 ? ar[0].name : '';
    if (sess.diag) { sess.est = [before, C.estimate(S, d)]; C.addLog(S, d, null, `O diagnóstico levou o acerto estimado de ${pct(before)} para ${pct(sess.est[1])}, e o plano foi refeito.${weakA ? ` ${weakA} ganhou prioridade.` : ''}`); plan().blocks.push({ id: C.uid(), type: 'diag', done: true, min: sess.qids.length * 2 }); replan(); }
    sess.over = true; save(); keepSess(); render();
  }
  function result() {
    const rows = sess.qids.filter(id => id in sess.att).map(id => ({ q: qById(id), a: S.attempts.find(x => x.id === sess.att[id]), my: sess.ans[id] })).filter(r => r.q && r.a);
    const ok = rows.filter(r => r.a.correct).length, tb = sess.topic && plan().blocks.find(b => b.topic === sess.topic && !b.done);
    const fb = C.sessionFeedback(S, rows, C.today());
    return `<h1>${ok} de ${rows.length}: ${pct(100 * ok / (rows.length || 1))} de acerto</h1><p class="sub">${sess.diag ? 'Diagnóstico concluído. O plano de hoje já foi refeito com este resultado.' : ok === rows.length ? 'Gabaritou.' : 'Veja o que esta sessão mostrou.'}</p>
    ${fb.length || sess.moved?.length || sess.est ? `<div class="card"><h2>Feedback</h2><ul class="fb">${sess.est ? `<li>Seu acerto estimado foi de ${pct(sess.est[0])} para ${pct(sess.est[1])}. São ${plural(rows.length, 'questão', 'questões')}: é um ponto de partida, e o número se corrige com o uso.</li>` : ''}${fb.map(x => `<li>${esc(x)}</li>`).join('')}${(sess.moved || []).map(m => `<li>A revisão de ${esc(tName(m.topic))} foi adiantada de ${dBR(m.from)} para ${dBR(m.to).replace(/\.$/, '')}.</li>`).join('')}</ul></div>` : ''}
    ${sess.kind === 'mock' ? `<div class="card"><h2>Por área</h2>${C.AREAS.map(a => { const r = rows.filter(x => C.TOPIC[x.q.topic]?.area === a.id), k = r.filter(x => x.a.correct).length; return r.length ? hbar(a.name, 100 * k / r.length, `${k} de ${r.length}`) : ''; }).join('')}</div>` : ''}
    <div class="row" style="margin-bottom:1.25rem">${tb ? `<button class="btn pri" data-a="donesess" data-id="${tb.id}">Concluir ${esc(tName(tb.topic))}</button>` : ''}<button class="btn ${tb ? '' : 'pri'}" data-a="closesess">Voltar</button></div>
    ${rows.map(r => `<div class="card"><p class="small">${r.a.correct ? r.a.guess ? 'Acertou no chute' : 'Acertou' : r.my == null ? 'Em branco' : 'Errou'} · ${esc(tName(r.q.topic))}</p><details><summary class="clip">${esc(r.q.stem.slice(0, 150))}${r.q.stem.length > 150 ? '…' : ''}</summary><div style="margin-top:.8rem">${img(r.q)}<div class="stem">${esc(r.q.stem)}</div><p>${r.my != null && !r.a.correct ? `Sua resposta: ${L(r.my)}) ${esc(r.q.options[r.my])}<br>` : ''}<b>Correta: ${L(r.q.answer)}) ${esc(r.q.options[r.q.answer])}</b></p><p class="expl">${esc(r.q.explanation || '')}</p>${reflect(r.q, r.a)}<div class="row" style="margin-top:1rem"><button class="btn" data-a="cardfrom" data-id="${r.q.id}">Criar flashcard</button><button class="btn" data-a="newnote" data-t="${r.q.topic || ''}" data-q="${r.q.id}">Anotar</button></div></div></details></div>`).join('')}`;
  }
  setInterval(() => {
    const c = $('#clock'); if (!c || !sess?.end) return;
    const s = Math.round((sess.end - Date.now()) / 1000), a = Math.abs(s);
    c.textContent = `${s < 0 ? 'Passou ' : ''}${Math.floor(a / 3600) ? Math.floor(a / 3600) + ':' : ''}${String(Math.floor(a / 60) % 60).padStart(2, '0')}:${String(a % 60).padStart(2, '0')}`;
  }, 500);

  /* ---------- flashcards ---------- */
  function cards() {
    const d = C.today(), due = C.dueCards(S, d), nw = S.cards.filter(c => !c.due).length;
    const list = S.cards.filter(c => !bank.cq || (c.front + ' ' + c.back + ' ' + tName(c.topic)).toLowerCase().includes(bank.cq.toLowerCase()));
    return `<h1>Flashcards</h1><p class="sub">Cada cartão volta no intervalo certo, conforme você acha fácil ou difícil. Entram até 15 novos por dia.</p>
    <div class="card row between"><div><h2 style="margin:0">${due.length ? `${plural(due.length, 'cartão', 'cartões')} para hoje` : 'Nada para revisar agora'}</h2><p class="small" style="margin:0">${S.cards.length} no total, ${nw} ainda não vistos</p></div><button class="btn pri" data-a="cards" ${due.length ? '' : 'disabled'}>Revisar</button></div>
    <div class="row" style="margin-bottom:1.1rem"><button class="btn" data-a="newcard">Novo cartão</button><button class="btn" data-a="impcards">Importar do Anki ou planilha</button></div>
    <div class="card"><input type="search" class="wide" data-i="cq" value="${esc(bank.cq || '')}" placeholder="Buscar nos cartões" aria-label="Buscar nos cartões"><div class="scroll"><table><tbody>${list.slice(0, bank.limit).map(c => `<tr><td><div class="clip">${esc(c.front)}</div><span class="small">${esc(tName(c.topic))}${c.starter ? ' · inicial' : ''}</span></td><td class="small">${c.due ? dBR(c.due) : 'Novo'}</td><td class="n"><button class="btn txt" data-a="editcard" data-id="${c.id}">Editar</button></td></tr>`).join('') || '<tr><td>Nenhum cartão encontrado.</td></tr>'}</tbody></table></div>${list.length > bank.limit ? '<button class="btn txt" data-a="more">Mostrar mais</button>' : ''}</div>`;
  }
  function cardView() {
    const c = S.cards.find(x => x.id === cardSess.queue[0]);
    if (!c) return `<h1>Revisão concluída</h1><p class="sub">${plural(cardSess.n, 'resposta registrada', 'respostas registradas')}.</p><button class="btn pri" data-a="endcards">Voltar</button>`;
    const when = g => { const x = C.gradeCard(c, g, C.today()); return g === 0 ? 'de novo agora' : x.interval === 1 ? 'amanhã' : `em ${x.interval} dias`; };
    return `<div class="row between" style="margin-bottom:1rem"><span class="small num">${plural(cardSess.queue.length, 'cartão restante', 'cartões restantes')}</span><button class="btn txt" data-a="endcards">Encerrar</button></div>
    <p class="small">${esc(aName(c.topic))} · ${esc(tName(c.topic))}${c.starter ? ' · inicial, escrito por IA' : ''}</p>
    <div class="card flash"><div>${esc(c.front)}</div>${cardSess.show ? `<hr><div class="back">${esc(c.back)}</div>` : ''}</div>
    ${cardSess.show ? `<div class="grades">${['Errei', 'Difícil', 'Bom', 'Fácil'].map((n, g) => `<button class="btn" data-a="grade" data-g="${g}">${n}<small>${when(g)}</small></button>`).join('')}</div><p class="small" style="margin-top:.8rem">Teclas 1 a 4 também funcionam.</p>` : '<button class="btn pri" data-a="show">Mostrar resposta</button> <span class="small">ou barra de espaço</span>'}`;
  }

  /* ---------- desempenho ---------- */
  const hbar = (n, p, label, goal) => `<div class="hbar"><span>${esc(n)}</span><div class="track" role="img" aria-label="${esc(n)}: ${pct(p)}"><i style="width:${p ?? 0}%"></i>${goal ? `<u style="left:${goal}%"></u>` : ''}</div><span class="num">${pct(p)} <span class="small">${esc(label)}</span></span></div>`;
  function chart(w) {
    const W = 720, H = 220, l = 40, r = 80, t = 14, b = 28, step = (W - l - r) / Math.max(1, w.length - 1), x = i => l + i * step, y = v => t + (H - t - b) * (1 - v / 100), g = S.profile.target;
    const pts = w.map((k, i) => ({ ...k, i })).filter(k => k.pct != null);
    return `<div class="chart"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Acerto por semana. Os valores estão na tabela abaixo.">
    ${[0, 50, 100].map(v => `<line class="g" x1="${l}" x2="${W - r}" y1="${y(v)}" y2="${y(v)}"/><text x="${l - 8}" y="${y(v) + 4}" text-anchor="end">${v}%</text>`).join('')}
    <line class="goal" x1="${l}" x2="${W - r}" y1="${y(g)}" y2="${y(g)}"/><text x="${W - r + 6}" y="${y(g) + 4}">Meta ${g}%</text>
    <polyline class="ln" points="${pts.map(k => `${x(k.i)},${y(k.pct)}`).join(' ')}"/>${pts.map(k => `<circle class="pt" cx="${x(k.i)}" cy="${y(k.pct)}" r="5"/>`).join('')}
    ${w.map((k, i) => i % 3 === (w.length - 1) % 3 ? `<text x="${x(i)}" y="${H - 8}" text-anchor="middle">${dBR(k.from)}</text>` : '').join('')}
    ${pts.map(k => `<rect class="hit" x="${x(k.i) - step / 2}" y="${t}" width="${step}" height="${H - t - b}" data-tip="Semana de ${dBR(k.from)}: ${pct(k.pct)} em ${plural(k.n, 'questão', 'questões')}" data-x="${100 * x(k.i) / W}" data-y="${100 * y(k.pct) / H}"/>`).join('')}</svg><div class="tip" hidden></div></div>`;
  }
  function desempenho() {
    const d = C.today(), w = C.weekly(S, d, 12), ar = C.byArea(S), n = ar.reduce((s, a) => s + a.n, 0), m = C.mastery(S, d), ctx = C.context(S, d);
    if (!n) return `<h1>Desempenho</h1><p class="sub">Os gráficos aparecem quando você responder as primeiras questões ou registrar questões feitas fora.</p><button class="btn pri" data-a="go" data-v="questoes">Fazer questões</button>`;
    const weak = C.TOPICS.filter(t => m.count[t.id]).sort((a, b) => C.priority(S, ctx, b.id) - C.priority(S, ctx, a.id)).slice(0, 10);
    const ab = C.abilityStats(S, 'type').sort((a, b) => a.pct - b.pct), wk = C.weakAbilities(S).slice(0, 8);
    const err = D.SKILLS.map(s => ({ ...s, n: S.attempts.filter(a => !a.correct && a.skill === s.id).length })).filter(s => s.n).sort((a, b) => b.n - a.n), te = err.reduce((s, e) => s + e.n, 0);
    return `<h1>Desempenho</h1><p class="sub">Acerto estimado de ${pct(C.estimate(S, d))} se a prova fosse hoje, com base em ${plural(n, 'questão', 'questões')} e na sua autoavaliação.${n < 200 ? ' Com poucas questões, o número ainda oscila bastante.' : ''}</p>
    <div class="card"><h2>Acerto por semana</h2>${chart(w)}<details><summary>Ver em tabela</summary><table><thead><tr><th>Semana de</th><th class="n">Questões</th><th class="n">Acerto</th></tr></thead><tbody>${w.filter(k => k.n).map(k => `<tr><td>${dBR(k.from)}</td><td class="n">${k.n}</td><td class="n">${pct(k.pct)}</td></tr>`).join('')}</tbody></table></details></div>
    <div class="card"><h2>Acerto por área</h2>${ar.map(a => hbar(a.name, a.pct, a.n ? `em ${a.n}` : '', S.profile.target)).join('')}<p class="small" style="margin:.8rem 0 0">O traço marca sua meta de ${S.profile.target}%.</p></div>
    ${ab.length ? `<div class="card"><h2>Segurança por habilidade</h2><p class="small">Segurança vale 100%, dúvida 50% e dificuldade 0%.</p>${ab.map(a => hbar(a.name, a.pct, `em ${a.n}`)).join('')}${wk.length ? `<h3 style="margin-top:1.3rem">Pontos fracos por tema</h3><table><tbody>${wk.map(w => `<tr><td>${esc(tName(w.topic))}<br><span class="small">${esc(w.name)}</span></td><td class="n">${pct(w.pct)}</td></tr>`).join('')}</tbody></table>` : ''}</div>` : ''}
    ${err.length ? `<div class="card"><h2>Por que você erra</h2>${err.map(e => hbar(e.name, 100 * e.n / te, plural(e.n, 'vez', 'vezes'))).join('')}</div>` : ''}
    <div class="card"><h2>Onde estudar rende mais</h2><p class="small">Temas já praticados, por peso na prova e espaço para melhorar.</p><div class="scroll"><table><thead><tr><th>Tema</th><th class="n">Domínio</th><th class="n">Questões</th><th></th></tr></thead><tbody>${weak.map(t => `<tr><td>${esc(t.name)}<br><span class="small">${aName(t.id)}</span></td><td class="n">${pct(m.value[t.id] * 100)}</td><td class="n">${m.count[t.id]}</td><td class="n">${C.pickForTopic(S, t.id, 1).length ? `<button class="btn txt" data-a="practopic" data-t="${t.id}" data-n="10">Praticar</button>` : ''}</td></tr>`).join('')}</tbody></table></div></div>`;
  }

  /* ---------- o que mais cai ---------- */
  function incidencia() {
    const have = [...new Set(S.questions.filter(q => q.exam && q.board).map(q => q.board))], own = S.profile.boards.map(b => b.id), mine = S.questions.some(q => q.exam && C.ofBoard(q, new Set(own))) ? own : have;
    if (!have.length) return `<h1>O que mais cai</h1><p class="sub">O peso por área já vem de um levantamento público. O ranking de temas é feito com as provas do banco, e ainda não há nenhuma.</p>${refCard()}<button class="btn pri" data-a="go" data-v="banco">Importar prova</button>`;
    if (inc && !have.includes(inc)) inc = '';
    const r = C.incidence(S, inc ? [inc] : mine), m = C.mastery(S, C.today()).value, un = r.total - r.known;
    const half = r.topics.findIndex(t => t.cum >= 50) + 1;
    return `<h1>O que mais cai</h1><p class="sub">Contagem feita nas provas do banco: as oficiais do Inep e as que você importar.</p>
    ${mine !== own && !inc ? '<div class="note">Suas bancas ainda não têm prova no banco, então a conta usa as provas do Inep. Serve de referência, mas cada banca tem seu estilo: importe as dela para ver o que ela cobra.</div>' : ''}
    <div class="row noprint" style="margin-bottom:1.25rem"><label>Banca<br><select data-c="inc"><option value="">${mine === own ? 'Todas as minhas bancas' : 'Todas as provas do banco'}</option>${have.map(b => `<option value="${esc(b)}" ${b === inc ? 'selected' : ''}>${esc(bName(b))}</option>`).join('')}</select></label>${r.known ? '<button class="btn" data-a="print" style="align-self:end">Imprimir ou salvar em PDF</button>' : ''}</div>
    ${!r.known ? '<div class="card">Nenhuma questão com tema nesta seleção. Escolha outra banca ou importe uma prova.</div>' : `
    <dl class="stats num"><div><dt>Provas</dt><dd>${r.exams}</dd></div><div><dt>Questões</dt><dd>${r.known}</dd></div><div><dt>Metade da prova está em</dt><dd>${plural(half, 'tema', 'temas')}</dd></div></dl>
    ${r.known < 200 || r.exams < 2 ? `<div class="note">Ainda são poucas questões para confiar na ordem. Importe mais ${r.exams < 2 ? 'provas' : 'anos'}: com umas três edições por banca, o ranking fica mais estável.</div>` : ''}
    ${un ? `<p class="small">${plural(un, 'questão ficou', 'questões ficaram')} de fora por estar${un === 1 ? '' : 'em'} sem tema. Corrija em Banco e provas, no filtro Sem tema.</p>` : ''}
    <div class="card"><h2>Por área</h2>${r.areas.map(a => hbar(a.name, a.pct, plural(a.n, 'questão', 'questões'))).join('')}</div>
    <div class="card"><h2>Ranking de temas</h2><p class="small">Soma é quanto da prova você cobre estudando até aquela linha. Provas é em quantas o tema apareceu.</p><div class="scroll"><table><thead><tr><th class="n">#</th><th>Tema</th><th class="n">Questões</th><th class="n">Da prova</th><th class="n">Soma</th><th class="n">Provas</th><th class="n">Domínio</th><th class="noprint"></th></tr></thead><tbody>${r.topics.map((t, i) => `<tr><td class="n">${i + 1}</td><td>${esc(tName(t.id))}<br><span class="small">${aName(t.id)}</span></td><td class="n">${t.n}</td><td class="n">${t.pct.toFixed(1).replace('.', ',')}%</td><td class="n">${pct(t.cum)}</td><td class="n">${t.exams} de ${r.exams}</td><td class="n">${pct(m[t.id] * 100)}</td><td class="n noprint">${C.pickForTopic(S, t.id, 1).length ? `<button class="btn txt" data-a="practopic" data-t="${t.id}" data-n="10">Praticar</button>` : ''}</td></tr>`).join('')}</tbody></table></div></div>`}${refCard()}`;
  }
  function refCard() {
    const b = S.profile.boards, R = D.REF, miss = b.filter(x => !R.boards[x.id]), n = v => v.toFixed(1).replace('.', ',') + '%';
    const row = (name, v) => `<tr><td>${esc(name)}</td>${v.map(x => `<td class="n">${n(x)}</td>`).join('')}</tr>`;
    return `<div class="card"><h2>Peso das áreas nas suas bancas</h2><div class="scroll"><table><thead><tr><th>Banca</th>${['Clínica', 'Cirurgia', 'Pediatria', 'GO', 'Preventiva'].map(x => `<th class="n">${x}</th>`).join('')}</tr></thead><tbody>${b.filter(x => R.boards[x.id]).map(x => row(x.name, R.boards[x.id])).join('')}${row('Média de 20 instituições', R.avg)}</tbody></table></div>
    <p class="small" style="margin:.9rem 0 0">${miss.length ? `${esc(miss.map(x => x.name).join(', '))}: fora do levantamento, então o plano usa a média. ` : ''}Provas de acesso direto de 2022 a 2026, ${R.total.toLocaleString('pt-BR')} questões. Fonte: <a href="${R.url}" target="_blank" rel="noreferrer">MedAlvo</a>. É um levantamento de empresa, não um dado oficial das bancas.</p>${b.some(x => x.id === 'enare') ? '<p class="small" style="margin:.6rem 0 0">O acesso direto do ENARE agora usa a nota do ENAMED. Os números do ENARE são das edições com prova própria.</p>' : ''}</div>`;
  }

  /* ---------- caderno ---------- */
  const notesOf = t => t ? S.notes.filter(n => n.topic === t) : [];
  const noteHtml = n => { const q = n.qid && qById(n.qid); return `<div class="nt"><div class="expl">${esc(n.text)}</div>${q ? `<p class="small clip">Da questão: ${esc(q.stem)}</p>` : ''}<div class="row"><span class="small">${dBR(n.updated)}</span><button class="btn txt" data-a="editnote" data-id="${n.id}">Editar</button><button class="btn txt" data-a="notecard" data-id="${n.id}">Virar flashcard</button></div></div>`; };
  const topicNotes = t => { const l = notesOf(t); return l.length ? `<details style="margin:1.1rem 0"><summary>${plural(l.length, 'anotação sua', 'anotações suas')} sobre ${esc(tName(t))}</summary>${l.map(noteHtml).join('')}</details>` : '<div style="height:1.1rem"></div>'; };
  function caderno() {
    const s = nb.q.toLowerCase(), inA = t => !nb.area || C.TOPIC[t]?.area === nb.area, errs = C.openErrors(S);
    const head = `<h1>Caderno</h1><p class="sub">Suas anotações por tema, e as questões que você ainda não acertou.</p>
    <div class="row between" style="margin-bottom:1.1rem"><span class="segb" role="group" aria-label="Mostrar">${[['notas', `Anotações (${S.notes.length})`], ['erros', `Erros (${errs.length})`]].map(([v, t]) => `<button data-a="nbtab" data-v="${v}" aria-pressed="${nb.tab === v}">${t}</button>`).join('')}</span><button class="btn pri" data-a="newnote" data-t="">Nova anotação</button></div>
    <div class="row" style="margin-bottom:1.1rem"><input type="search" data-i="nq" value="${esc(nb.q)}" placeholder="Buscar" aria-label="Buscar no caderno" style="flex:1"><select data-c="narea" aria-label="Área"><option value="">Todas as áreas</option>${C.AREAS.map(a => `<option value="${a.id}" ${nb.area === a.id ? 'selected' : ''}>${a.name}</option>`).join('')}</select></div>`;
    if (nb.tab === 'erros') {
      const l = errs.filter(e => inA(e.q.topic) && (!s || (e.q.stem + ' ' + tName(e.q.topic)).toLowerCase().includes(s)));
      return head + (l.length ? `<div class="row" style="margin-bottom:1.1rem"><button class="btn" data-a="redoerrs">Refazer ${plural(Math.min(l.length, 30), 'questão', 'questões')}</button></div>` : '') + (l.slice(0, bank.limit).map(({ q, a }) => `<div class="card"><p class="small">${esc(tName(q.topic))} · ${dBR(a.date)}${a.skill ? ` · ${esc(D.SKILLS.find(k => k.id === a.skill)?.name || '')}` : ''}</p><details><summary class="clip">${esc(q.stem.slice(0, 170))}${q.stem.length > 170 ? '…' : ''}</summary><div style="margin-top:.8rem">${img(q)}<div class="stem">${esc(q.stem)}</div><p><b>Correta: ${L(q.answer)}) ${esc(q.options[q.answer])}</b></p><p class="expl">${esc(q.explanation || '')}</p><button class="btn" data-a="newnote" data-t="${q.topic || ''}" data-q="${q.id}">Anotar</button></div></details></div>`).join('') || `<div class="card">${errs.length ? 'Nada com essa busca.' : 'Nenhum erro em aberto. As questões que você errar aparecem aqui até você acertar.'}</div>`) + (l.length > bank.limit ? '<button class="btn txt" data-a="more">Mostrar mais</button>' : '');
    }
    const l = S.notes.filter(n => inA(n.topic) && (!s || (n.text + ' ' + tName(n.topic)).toLowerCase().includes(s))), g = {};
    l.forEach(n => { (g[n.topic || ''] = g[n.topic || ''] || []).push(n); });
    return head + (Object.keys(g).sort((a, b) => tName(a).localeCompare(tName(b), 'pt-BR')).map(t => `<div class="card"><h2>${esc(tName(t))}${t ? ` <span class="small">${aName(t)}</span>` : ''}</h2>${g[t].map(noteHtml).join('')}</div>`).join('') || `<div class="card">${S.notes.length ? 'Nada com essa busca.' : 'Seu caderno está vazio. Anote por aqui, na tela Hoje ou logo depois de responder uma questão.'}</div>`);
  }
  function noteForm(n) {
    const q = n.qid && qById(n.qid);
    dialog(`<form data-f="note" data-id="${esc(n.id || '')}" data-q="${esc(n.qid || '')}"><h2>${n.id ? 'Editar anotação' : 'Nova anotação'}</h2>${q ? `<p class="small clip">Da questão: ${esc(q.stem)}</p>` : ''}<label class="f">Tema${topicSelect('topic', n.topic, 'Sem tema')}</label><label class="f">Anotação<textarea name="text" required style="min-height:190px">${esc(n.text)}</textarea></label>
    <div class="row"><button class="btn pri">Salvar</button><button type="button" class="btn" data-a="close">Cancelar</button>${n.id ? `<button type="button" class="btn txt bad" data-a="delnote" data-id="${n.id}">Excluir</button>` : ''}</div></form>`);
  }

  /* ---------- banco e importação ---------- */
  const missing = () => D.STARTER_QUESTIONS.filter(q => !S.questions.some(x => x.stem === q.stem));
  function banco() {
    if (imp?.items) return review();
    const miss = missing().length, list = S.questions.filter(q => (bank.kind === 'todas' || (bank.kind === 'semgab' && !C.gradable(q)) || (bank.kind === 'semtema' && !C.TOPIC[q.topic]) || (bank.kind === 'semimg' && q.needsImage && !q.image) || (bank.kind === 'oficiais' && q.official) || (bank.kind === 'minhas' && !q.official)) && (!bank.q || (q.stem + ' ' + tName(q.topic) + ' ' + bName(q.board)).toLowerCase().includes(bank.q.toLowerCase())));
    return `<h1>Banco e provas</h1><p class="sub">As provas do Inep entram sozinhas. As das outras bancas você importa aqui.</p>
    ${examCard()}
    <form class="card" data-f="import"><h2>Importar prova de outra banca</h2><p class="small">Baixe a prova e o gabarito no site da banca. O app separa as questões e sugere o tema de cada uma.</p>
      <div class="row"><label>Banca<br><select name="board">${boardOptions()}<option value="">Outra ou nenhuma</option></select></label><label>Ano<br><input type="number" name="year" min="1990" max="2100" value="${new Date().getFullYear()}"></label></div>
      <label class="f" style="margin-top:1rem">PDF da prova<br><input type="file" name="pdf" accept=".pdf,application/pdf"></label>
      <label class="f">PDF do gabarito<br><input type="file" name="keypdf" accept=".pdf,application/pdf"></label>
      <details style="margin-bottom:1rem"><summary>Prefiro colar o texto</summary><label class="f" style="margin-top:.8rem">Texto da prova<textarea name="text"></textarea></label><label class="f">Gabarito, como 1-A 2-C 3-B<textarea name="key" style="min-height:70px"></textarea></label></details>
      <button class="btn pri">Ler prova</button> <span class="small">Nada sai deste computador.</span></form>
    <div class="card"><div class="row between" style="margin-bottom:.8rem"><h2 style="margin:0">${plural(S.questions.length, 'questão', 'questões')} no banco</h2><span class="row">${miss ? `<button class="btn txt" data-a="addsamples">Adicionar ${plural(miss, 'exemplo', 'exemplos')}</button>` : ''}<button class="btn" data-a="editq" data-id="">Nova questão</button></span></div>
    <div class="row"><input type="search" data-i="bq" value="${esc(bank.q)}" placeholder="Buscar" aria-label="Buscar no banco" style="flex:1"><select data-c="bkind" aria-label="Mostrar">${[['todas', 'Todas'], ['oficiais', 'Provas do Inep'], ['minhas', 'As outras'], ['semgab', 'Sem gabarito'], ['semtema', 'Sem tema'], ['semimg', 'Faltando imagem']].map(([v, t]) => `<option value="${v}" ${bank.kind === v ? 'selected' : ''}>${t}</option>`).join('')}</select></div>
    <div class="scroll"><table><tbody>${list.slice(0, bank.limit).map(q => `<tr><td><div class="clip">${esc(q.stem)}</div><span class="small">${esc(meta(q))} · ${esc(tName(q.topic))}</span></td><td>${C.gradable(q) ? `<span class="tag">Gabarito ${L(q.answer)}</span>` : '<span class="tag">Sem gabarito</span>'}</td><td class="n"><button class="btn txt" data-a="editq" data-id="${q.id}">Editar</button></td></tr>`).join('') || '<tr><td>Nenhuma questão aqui.</td></tr>'}</tbody></table></div>${list.length > bank.limit ? '<button class="btn txt" data-a="more">Mostrar mais</button>' : ''}</div>`;
  }
  function examCard() {
    const s = inep.status, n = inep.questoes.length, news = examNews();
    return `<div class="card"><h2>${n ? `${plural(n, 'questão oficial', 'questões oficiais')} do Inep` : 'Provas oficiais do Inep'}</h2><p class="small">ENAMED e Revalida, com gabarito definitivo e sem as anuladas. O ENARE usa a nota do ENAMED. O tema de cada questão foi definido por IA: se algum parecer errado, corrija em Editar.</p>
    ${news ? `<p id="exstat" class="small" role="status">${esc(news)}</p>` : ''}${!s.running && (s.failed.length || !inep.provas.length) ? '<button class="btn" data-a="exretry">Baixar agora</button>' : ''}
    ${inep.provas.length ? `<details><summary>Ver as ${inep.provas.length} provas</summary><table style="margin-top:.6rem"><thead><tr><th>Prova</th><th class="n">Questões</th><th class="n">Anuladas</th></tr></thead><tbody>${inep.provas.map(p => `<tr><td><a href="/api/provas/${esc(p.id)}.pdf" target="_blank" rel="noreferrer">${esc(p.nome)}</a></td><td class="n">${p.questoes}</td><td class="n">${p.anuladas}</td></tr>`).join('')}</tbody></table><p class="small" style="margin:.8rem 0 0">Fonte: Inep, licença CC BY-ND 3.0. As provas foram baixadas de download.inep.gov.br para este computador.</p></details>` : ''}</div>`;
  }
  function review() {
    const it = imp.items, ok = it.filter(q => q.use), ng = ok.filter(q => q.answer == null).length, nt = ok.filter(q => !q.topic).length;
    return `<h1>Conferir antes de importar</h1><p class="sub">Encontrei ${plural(it.length, 'questão', 'questões')}. ${ng ? `${ng} sem gabarito: entram no banco, mas só aparecem no treino depois que você marcar a resposta. ` : ''}${nt ? `${nt} sem tema reconhecido. ` : ''}Os temas são sugestões, confira os que parecerem estranhos.</p>
    <div class="row" style="margin-bottom:1.1rem"><button class="btn pri" data-a="impsave">Importar ${plural(ok.length, 'questão', 'questões')}</button><button class="btn" data-a="impcancel">Cancelar</button></div>
    ${it.map((q, i) => `<div class="card"><div class="row"><label class="row" style="flex:1"><input type="checkbox" data-c="iuse" data-i="${i}" ${q.use ? 'checked' : ''}><b>Questão ${q.n}</b>${q.annulled ? '<span class="tag">Anulada</span>' : ''}${q.dup ? '<span class="tag">Já está no banco</span>' : ''}${q.needsImage ? '<span class="tag">Cita imagem</span>' : ''}</label><label class="small">Gabarito <select data-c="ians" data-i="${i}"><option value="">?</option>${q.options.map((_, k) => `<option value="${k}" ${q.answer === k ? 'selected' : ''}>${L(k)}</option>`).join('')}</select></label></div>
    <details style="margin:.6rem 0"><summary class="clip">${esc(q.stem.slice(0, 170))}${q.stem.length > 170 ? '…' : ''}</summary><div class="stem" style="margin-top:.7rem;font-size:1rem">${esc(q.stem)}</div>${q.options.map((o, k) => `<p class="small">${L(k)}) ${esc(o)}</p>`).join('')}</details><div data-imp="${i}">${topicSelect('itopic', q.topic, 'Sem tema')}</div></div>`).join('')}`;
  }
  let pdfjs = null;
  const PDFOPT = { cMapUrl: '/vendor/pdfjs/cmaps/', cMapPacked: true, standardFontDataUrl: '/vendor/pdfjs/standard_fonts/', isEvalSupported: false };
  async function pdfLib() { if (!pdfjs) { pdfjs = await import('./vendor/pdfjs/pdf.min.mjs'); pdfjs.GlobalWorkerOptions.workerSrc = '/vendor/pdfjs/pdf.worker.min.mjs'; } return pdfjs; }
  // gabarito é tabela: lê a linha inteira. Prova pode ter duas colunas: lê uma de cada vez.
  async function pdfText(file, table) {
    const task = (await pdfLib()).getDocument(Object.assign({ data: new Uint8Array(await file.arrayBuffer()) }, PDFOPT));
    const doc = await task.promise; let out = '';
    for (let i = 1; i <= doc.numPages; i++) {
      const pg = await doc.getPage(i), items = (await pg.getTextContent()).items.filter(t => t.str !== undefined && t.str.trim());
      if (items.length) out += C.pageText(items, table ? Infinity : pg.view[2] - pg.view[0]) + '\n';
    }
    await task.destroy(); return out;
  }
  const NEEDS = /\b(figura|imagem|imagens|fotografia|gr[aá]fico|heredograma|tra[cç]ado|a seguir reproduz|abaixo reproduz)\b/i;

  function qForm(q) {
    dialog(`<form data-f="q" data-id="${esc(q.id || '')}"><h2>${q.id ? 'Editar questão' : 'Nova questão'}</h2><label class="f">Enunciado<textarea name="stem" required style="min-height:150px">${esc(q.stem)}</textarea></label><label class="f">Alternativas, uma por linha<textarea name="options" required>${esc((q.options || []).join('\n'))}</textarea></label>
    <div class="row" style="margin-bottom:1rem"><label>Gabarito<br><select name="answer"><option value="">Não sei</option>${[0, 1, 2, 3, 4].map(i => `<option value="${i}" ${q.answer === i ? 'selected' : ''}>${L(i)}</option>`).join('')}</select></label><label>Banca<br><select name="board"><option value="">Nenhuma</option>${boardOptions(q.board)}${q.board && !S.profile.boards.some(b => b.id === q.board) ? `<option value="${esc(q.board)}" selected>${esc(bName(q.board))}</option>` : ''}</select></label></div>
    <label class="f">Tema${topicSelect('topic', q.topic, 'Sem tema')}</label><details style="margin-bottom:1rem"><summary>Habilidades que ela exige</summary><p class="hint" style="margin-top:.6rem">Marque as que valem e, se quiser, descreva melhor. Ex.: “Escolher o antibiótico”.</p>${D.ABILITIES.map(a => { const h = q.stem && C.abilitiesOf(q).find(x => x.t === a.id); return `<div class="abl"><input type="checkbox" name="ab" value="${a.id}" aria-label="${esc(a.name)}" ${h ? 'checked' : ''}><input name="abn-${a.id}" value="${esc(h ? h.name : a.name)}" maxlength="90" aria-label="Descrição"></div>`; }).join('')}</details><label class="f">Comentário<textarea name="explanation">${esc(q.explanation)}</textarea></label><label class="f">Imagem${q.image ? ' (trocar a atual)' : ''}<br><input type="file" name="image" accept="image/*"></label>
    <div class="row"><button class="btn pri">Salvar</button><button type="button" class="btn" data-a="close">Cancelar</button>${q.id ? `<button type="button" class="btn txt bad" data-a="delq" data-id="${q.id}">Excluir</button>` : ''}</div></form>`);
  }
  function cardForm(c) {
    dialog(`<form data-f="card" data-id="${esc(c.id || '')}"><h2>${c.id ? 'Editar cartão' : 'Novo cartão'}</h2><label class="f">Frente<textarea name="front" required>${esc(c.front)}</textarea></label><label class="f">Verso<textarea name="back" required>${esc(c.back)}</textarea></label><label class="f">Tema${topicSelect('topic', c.topic, 'Sem tema')}</label>
    <div class="row"><button class="btn pri">Salvar</button><button type="button" class="btn" data-a="close">Cancelar</button>${c.id ? `<button type="button" class="btn txt bad" data-a="delcard" data-id="${c.id}">Excluir</button>` : ''}</div></form>`);
  }
  async function shrink(file) {
    const url = await new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = no; r.readAsDataURL(file); });
    const im = await new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = url; });
    const k = Math.min(1, 1400 / Math.max(im.width, im.height)), c = document.createElement('canvas'); c.width = im.width * k; c.height = im.height * k;
    const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(im, 0, 0, c.width, c.height); return c.toDataURL('image/jpeg', 0.85);
  }

  const VIEWS = { hoje, plano, temas, questoes, simulado, cards, desempenho, banco, incidencia, caderno, feedback, ajustes: setup };

  /* ---------- ações ---------- */
  // no simulado do plano, primeiro as provas das bancas dela que ainda não fez, depois as outras oficiais
  const ranker = () => { const done = new Set(S.attempts.map(a => a.qid)), ids = C.myBoards(S); return q => (q.exam ? C.ofBoard(q, ids) ? 4 : 2 : 0) - (done.has(q.id) ? 3 : 0); };
  function setOff(l, off) {
    if (off && C.TOPICS.every(t => l.includes(t.id) || C.isOff(S, t.id))) return toast('Deixe pelo menos um tema no plano.');
    l.forEach(t => { if (off) { S.off[t] = 1; delete S.pins[t]; } else delete S.off[t]; });
    replan(); render(true); toast(off ? `${l.length === 1 ? 'Tema fora' : 'Área fora'} do plano.` : 'De volta ao plano.');
  }
  const A = {
    go: e => { const go = () => { sess = null; cardSess = null; keepSess(); view = e.dataset.v; bank.limit = 40; render(); }; if (sess?.kind === 'mock' && !sess.over) ask(sess.diag ? 'Sair do diagnóstico?' : 'Sair do simulado?', 'As respostas marcadas até aqui serão perdidas.', 'Sair', go, true); else go(); },
    close: closeDlg, yes: () => { closeDlg(); const f = onYes; onYes = null; f?.(); },
    done: e => { finish(e.dataset.id); render(true); }, reopen: e => { reopen(e.dataset.id); render(true); },
    replan: () => { replan(); render(); toast('Plano refeito. O que já foi concluído ficou.'); },
    daytime: e => { const d = e.dataset.d, has = d in S.exc, m = has ? S.exc[d] : C.minutesFor(S, d), t = C.today(); dialog(`<form data-f="time" data-d="${d}"><h2>${d === t ? 'Quanto tempo você tem hoje?' : `Quanto tempo você tem em ${dBR(d)}?`}</h2><p class="small">Vale só para esse dia. Use 0 para plantão, viagem ou folga.</p><label class="f">Minutos<br><input type="number" name="min" min="0" max="900" required value="${m}"></label><div class="row"><button class="btn pri">Refazer o plano</button>${has ? `<button type="button" class="btn" data-a="dayreset" data-d="${d}">Voltar ao normal</button>` : ''}<button type="button" class="btn" data-a="close">Cancelar</button></div></form>`); },
    dayreset: e => { delete S.exc[e.dataset.d]; if (e.dataset.d === C.today()) replan(); save(); closeDlg(); render(true); },
    diag: () => start('mock', C.diagnostic(S), { diag: true }),
    diagskip: () => { S.diag = { date: C.today(), skipped: true }; save(); render(true); },
    week: e => { wk = e.dataset.w; view = 'feedback'; render(); },
    checkin: e => { S.checkins = S.checkins.filter(c => c.week !== wk).concat({ week: wk, date: C.today(), ts: Date.now(), feel: e.dataset.v }); save(); render(true); if (!C.loadAdvice(S, C.today())) toast('Anotado. O ritmo continua como está.'); },
    loadyes: () => { const l = C.loadAdvice(S, C.today()); if (!l) return; S.profile.load = l.to; S.loadTs = Date.now(); C.addLog(S, C.today(), null, `Ritmo ajustado de ${pctOf(l.from)} para ${pctOf(l.to)} dos seus horários. ${l.why}`); replan(); render(true); toast('Ritmo ajustado.'); },
    loadno: () => { S.loadTs = Date.now(); save(); render(true); },
    loadreset: () => { S.profile.load = 1; S.loadTs = Date.now(); replan(); render(true); toast('O plano voltou a usar todo o tempo cadastrado.'); },
    guide: e => { const t = e.dataset.t, k = notesOf(t); dialog(`<h2>${esc(tName(t))}</h2><p class="small">${aName(t)}. O que sair sabendo:</p>${checklist(t)}${k.length ? `<h3 style="margin-top:1rem">Suas anotações</h3>${k.map(noteHtml).join('')}` : ''}<div class="row" style="margin-top:1rem">${C.pickForTopic(S, t, 1).length ? `<button class="btn pri" data-a="practopic" data-t="${t}" data-n="10">Praticar questões</button>` : ''}<button class="btn" data-a="newnote" data-t="${t}">Anotar</button><button class="btn" data-a="close">Fechar</button></div>`); },
    goerrs: () => { nb.tab = 'erros'; view = 'caderno'; render(); },
    pin: e => { const t = e.dataset.t; if (S.topics[t]) S.topics[t].next = C.today(); else S.pins[t] = 1; save(); render(true); toast('Entra no próximo dia de estudo. Para fazer hoje, refaça o plano na tela Hoje.'); },
    topicoff: e => setOff([e.dataset.t], true), topicon: e => setOff([e.dataset.t], false), allon: () => setOff(Object.keys(S.off), false),
    areaoff: e => { const l = C.TOPICS.filter(t => t.area === e.dataset.v).map(t => t.id), on = l.some(t => !C.isOff(S, t)); on ? ask('Tirar esta área do plano?', 'Os temas dela param de aparecer nos dias de estudo. Os simulados continuam com todas as áreas, como na prova.', 'Tirar', () => setOff(l, true)) : setOff(l, false); },
    unfocus: () => { S.focus = null; replan(); render(true); toast('Foco encerrado. O plano voltou a alternar as áreas.'); },
    exretry: async () => { await fetch('/api/provas', { method: 'POST' }).catch(() => {}); loadExams(); },
    addsamples: () => { const l = missing(); l.forEach(q => S.questions.push(Object.assign({ id: C.uid(), starter: true }, q))); save(); render(true); toast(`${plural(l.length, 'questão adicionada', 'questões adicionadas')}. Foram escritas por IA: confira com sua fonte.`); },
    practice: () => start('practice', C.shuffle(pool()).slice(0, flt.n)),
    practopic: e => { closeDlg(); start('practice', C.pickForTopic(S, e.dataset.t, +e.dataset.n), { topic: e.dataset.t }); },
    redo: e => { const b = plan().blocks.find(x => x.id === e.dataset.id), q = C.redoDue(S, C.today()).slice(0, b.nq); if (!q.length) { finish(b.id); render(true); return toast('Você já refez todas.'); } start('redo', C.shuffle(q), { blockId: b.id }); },
    mock: () => start('mock', C.shuffle(pool()).slice(0, flt.mock || 50)),
    mockblock: e => { const rank = ranker(), b = plan().blocks.find(x => x.id === e.dataset.id); start('mock', C.shuffle(C.shuffle(S.questions.filter(C.gradable)).sort((x, y) => rank(y) - rank(x)).slice(0, b.nq)), { blockId: b.id }); },
    opt: e => { const i = +e.dataset.i; if (sess.kind === 'mock') sess.ans[sess.qids[sess.i]] = i; else sess.sel = i; keepSess(); render(true); },
    answer: () => { const q = qById(sess.qids[sess.i]); if (sess.sel == null || q.id in sess.ans) return; tick(); sess.ans[q.id] = sess.sel; sess.att[q.id] = record(q, sess.sel, sess.kind).id; sess.sel = null; save(); keepSess(); render(true); },
    feel: e => { const { box, a } = boxOf(e); a.skill = e.dataset.v; save(); paint(box); },
    rate: e => { const { box, a, q } = boxOf(e); C.rateAbility(a, q, +e.closest('.sk').dataset.k, e.dataset.v); save(); paint(box); },
    rateall: e => { const { box, a, q } = boxOf(e); C.rateAbility(a, q, 'all', 'seguro'); save(); paint(box); },
    print: () => window.print(),
    nbtab: e => { nb.tab = e.dataset.v; bank.limit = 40; render(true); },
    newnote: e => noteForm({ topic: e.dataset.t, qid: e.dataset.q }), editnote: e => noteForm(S.notes.find(n => n.id === e.dataset.id)),
    topicnotes: e => dialog(`<h2>${esc(tName(e.dataset.t))}</h2>${notesOf(e.dataset.t).map(noteHtml).join('')}<div class="row" style="margin-top:1rem"><button class="btn pri" data-a="newnote" data-t="${e.dataset.t}">Nova anotação</button><button class="btn" data-a="close">Fechar</button></div>`),
    notecard: e => { const n = S.notes.find(x => x.id === e.dataset.id); cardForm({ front: '', back: n.text, topic: n.topic }); },
    delnote: e => ask('Excluir esta anotação?', 'Não dá para desfazer.', 'Excluir', () => { S.notes = S.notes.filter(n => n.id !== e.dataset.id); save(); render(true); }, true),
    redoerrs: () => { const s = nb.q.toLowerCase(); start('practice', C.shuffle(C.openErrors(S).map(e => e.q).filter(q => C.gradable(q) && (!nb.area || C.TOPIC[q.topic]?.area === nb.area) && (!s || (q.stem + ' ' + tName(q.topic)).toLowerCase().includes(s))).slice(0, 30))); },
    next: () => { tick(); if (sess.i + 1 < sess.qids.length) { sess.i++; sess.sel = null; keepSess(); render(); } else if (sess.kind === 'mock') A.quit(); else endSession(); },
    prev: () => { tick(); sess.i--; keepSess(); render(); }, jump: e => { tick(); sess.i = +e.dataset.i; keepSess(); render(); },
    quit: () => { if (sess.kind !== 'mock') return endSession(); const m = sess.qids.length - Object.keys(sess.ans).length; ask(sess.diag ? 'Entregar o diagnóstico?' : 'Entregar o simulado?', m ? `${plural(m, 'questão está', 'questões estão')} em branco e conta${m === 1 ? '' : 'm'} como erro.` : 'Todas as questões estão respondidas.', 'Entregar', endSession); },
    closesess: () => { sess = null; keepSess(); render(); }, donesess: e => { finish(e.dataset.id); sess = null; view = 'hoje'; keepSess(); render(); },
    ext: e => dialog(`<form data-f="ext"><h2>Questões feitas fora</h2><label class="f">Tema${topicSelect('topic', e.dataset.t, 'Escolha o tema')}</label><div class="row" style="margin-bottom:1rem"><label>Quantas fez<br><input type="number" name="total" min="1" max="500" required></label><label>Quantas acertou<br><input type="number" name="correct" min="0" max="500" required></label><label>Dessas, no chute<br><input type="number" name="guess" min="0" max="500" placeholder="0"></label></div><div class="row"><button class="btn pri">Registrar</button><button type="button" class="btn" data-a="close">Cancelar</button></div></form>`),
    cards: e => { cardSess = { queue: C.dueCards(S, C.today()).map(c => c.id), show: false, n: 0, blockId: e.dataset.id }; if (!cardSess.queue.length && e.dataset.id) finish(e.dataset.id); render(); },
    show: () => { cardSess.show = true; render(true); },
    grade: e => { const id = cardSess.queue.shift(), i = S.cards.findIndex(c => c.id === id), g = +e.dataset.g; S.cards[i] = C.gradeCard(S.cards[i], g, C.today()); if (g === 0) cardSess.queue.splice(Math.min(4, cardSess.queue.length), 0, id); cardSess.n++; cardSess.show = false; if (!cardSess.queue.length) { const b = cardSess.blockId || plan().blocks.find(x => x.type === 'cards' && !x.done)?.id; if (b) finish(b); } save(); render(); },
    endcards: () => { cardSess = null; render(); },
    newcard: () => cardForm({}), editcard: e => cardForm(S.cards.find(c => c.id === e.dataset.id)),
    cardfrom: e => { const q = qById(e.dataset.id); cardForm({ front: q.stem, back: q.options[q.answer] + (q.explanation ? '\n\n' + q.explanation : ''), topic: q.topic }); },
    delcard: e => ask('Excluir este cartão?', 'Ele sai do app e o histórico dele se perde.', 'Excluir', () => { S.cards = S.cards.filter(c => c.id !== e.dataset.id); if (cardSess) cardSess.queue = cardSess.queue.filter(i => i !== e.dataset.id); save(); render(true); }, true),
    impcards: () => dialog(`<form data-f="impcards"><h2>Importar cartões</h2><p class="small">No Anki, exporte como “Notas em texto simples”. Em planilha, use frente e verso em duas colunas. Cole aqui ou escolha o arquivo.</p><label class="f">Arquivo<br><input type="file" name="file" accept=".txt,.csv,.tsv"></label><label class="f">Ou texto<textarea name="text"></textarea></label><div class="row"><button class="btn pri">Importar</button><button type="button" class="btn" data-a="close">Cancelar</button></div></form>`),
    editq: e => qForm(e.dataset.id ? qById(e.dataset.id) : {}),
    delq: e => ask('Excluir esta questão?', 'Seu histórico de acertos no tema continua valendo.', 'Excluir', () => { if (qById(e.dataset.id)?.official) S.qfix[e.dataset.id] = { hide: true }; S.questions = S.questions.filter(q => q.id !== e.dataset.id); if (sess && !sess.over) { sess.qids = sess.qids.filter(i => i !== e.dataset.id); sess.i = Math.min(sess.i, sess.qids.length - 1); if (!sess.qids.length) sess = null; keepSess(); } save(); render(true); }, true),
    more: () => { bank.limit += 60; render(true); },
    impcancel: () => { imp = null; render(); },
    impsave: () => { const l = imp.items.filter(q => q.use); l.forEach(q => S.questions.push({ id: C.uid(), exam: true, board: imp.board, year: imp.year, n: q.n, stem: q.stem, options: q.options, answer: q.answer, topic: q.topic || null, explanation: '', needsImage: q.needsImage })); imp = null; save(); render(); toast(`${plural(l.length, 'questão importada', 'questões importadas')}.`); },
    addboard: () => { const i = $('#newboard'), n = i.value.trim(); if (!n) return i.focus(); $('.boards').insertAdjacentHTML('afterbegin', boardRow({ id: 'x-' + C.uid(), name: n }, { date: '' })); i.value = ''; },
    export: () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([pack()], { type: 'application/json' })); a.download = `rota-${C.today()}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); }
  };
  const setF = (k, v) => { flt[k] = v; render(true); };
  const CH = {
    guess: e => { sess.gs = sess.gs || {}; sess.gs[sess.qids[sess.i]] = e.checked; keepSess(); },
    gcheck: e => { const t = e.dataset.t, i = +e.dataset.i, l = (S.guide[t] || []).filter(x => x !== i); S.guide[t] = e.checked ? l.concat(i) : l; save(); const s = e.closest('.guide')?.querySelector('summary'); if (s) s.textContent = guideSum(t); },
    board: e => e.closest('.board').classList.toggle('on', e.checked),
    inc: e => { inc = e.value; render(true); }, narea: e => { nb.area = e.value; render(true); },
    fboard: e => setF('board', e.value), farea: e => { flt.topic = ''; setF('area', e.value); }, ftopic: e => { if (e.value) flt.area = ''; setF('topic', e.value); }, fkind: e => setF('kind', e.value),
    fn: e => setF('n', Math.max(1, Math.min(200, +e.value || 10))), fmock: e => setF('mock', Math.max(1, Math.min(200, +e.value || 50))),
    rel: e => { S.relevance[e.dataset.t] = +e.value; save(); render(true); }, bkind: e => { bank.kind = e.value; render(true); },
    iuse: e => { imp.items[e.dataset.i].use = e.checked; render(true); }, ians: e => { imp.items[e.dataset.i].answer = e.value === '' ? null : +e.value; render(true); },
    itopic: e => { imp.items[e.closest('[data-imp]').dataset.imp].topic = e.value || null; },
    restore: async e => { let o; try { o = JSON.parse(await e.files[0].text()); } catch { /* tratado abaixo */ } e.value = ''; if (!o || o.v !== 1 || !o.profile || !['questions', 'attempts', 'cards', 'external', 'mocks'].every(k => Array.isArray(o[k]))) return toast('Este arquivo não é uma cópia do Rota.'); ask('Substituir os dados atuais?', `A cópia tem ${plural(o.questions.length, 'questão', 'questões')} e ${plural(o.cards.length, 'cartão', 'cartões')}. O que está no app agora será trocado por ela.`, 'Restaurar', () => { S = Object.assign(C.emptyState(), o); merge(); save(); view = 'hoje'; render(); toast('Cópia restaurada.'); }, true); }
  };
  const IN = {
    boardq: e => { const q = e.value.toLowerCase(); $$('.board').forEach(b => { b.hidden = !!q && !b.textContent.toLowerCase().includes(q); b.style.display = b.hidden ? 'none' : ''; }); },
    bq: e => { bank.q = e.value; refocus(e); }, cq: e => { bank.cq = e.value; refocus(e); }, nq: e => { nb.q = e.value; refocus(e); }
  };
  function refocus(e) { const k = e.dataset.i, p = e.selectionStart; render(true); const n = $(`[data-i="${k}"]`); n.focus(); n.setSelectionRange(p, p); }

  const F = {
    setup: f => {
      const v = new FormData(f), first = !S.profile, boards = $$('.board.on', f).map(b => ({ id: b.dataset.id, name: b.dataset.name, date: $('input[type=date]', b).value || '' }));
      if (!boards.length) return toast('Marque pelo menos uma prova.');
      const minutes = [0, 1, 2, 3, 4, 5, 6].map(i => +v.get('m' + i)); if (!minutes.some(Boolean)) return toast('Escolha pelo menos um dia de estudo.');
      if (+v.get('target') <= +v.get('current')) return toast('A meta precisa ser maior que o acerto de hoje.');
      S.profile = { name: v.get('name').trim(), boards, current: +v.get('current'), target: +v.get('target'), minutes, self: Object.fromEntries(C.AREAS.map(a => [a.id, +v.get('s' + a.id)])), created: S.profile?.created || C.today(), load: S.profile && String(S.profile.minutes) === String(minutes) ? S.profile.load || 1 : 1 };
      if (first && v.get('starter')) {
        S.cards = D.STARTER_CARDS.map(c => C.newCard(c.topic, c.front, c.back, { starter: true })); S.cards = C.shuffle(S.cards);
        S.questions = D.STARTER_QUESTIONS.map(q => Object.assign({ id: C.uid(), starter: true }, q)); merge();
      }
      replan(); view = 'hoje'; render(); toast(first ? 'Plano pronto.' : 'Salvo. O plano foi refeito.');
    },
    time: f => { const d = f.dataset.d, m = +new FormData(f).get('min'); S.exc[d] = m; Object.keys(S.exc).forEach(k => { if (k < C.addDays(C.today(), -120)) delete S.exc[k]; }); if (d === C.today()) replan(); save(); closeDlg(); render(true); },
    ext: f => { const v = new FormData(f), t = v.get('topic'), n = +v.get('total'), k = +v.get('correct'), g = +v.get('guess'); if (!t) return toast('Escolha o tema.'); if (k > n) return toast('Os acertos passam do total.'); if (g > k) return toast('Os chutes passam dos acertos.'); S.external.push({ topic: t, total: n, correct: k, guess: g, date: C.today() }); const mv = C.adaptAfter(S, [t], C.today()); save(); closeDlg(); render(true); toast(mv.length ? `Registrado. A revisão deste tema foi adiantada para ${dBR(mv[0].to).replace(/\.$/, '')}.` : 'Registrado.'); },
    q: async f => {
      const v = new FormData(f), options = v.get('options').split('\n').map(s => s.trim().replace(/^\(?[A-Ea-e]\)\s*/, '')).filter(Boolean), ans = v.get('answer') === '' ? null : +v.get('answer');
      if (options.length < 2 || options.length > 5) return toast('Use de 2 a 5 alternativas.'); if (ans != null && ans >= options.length) return toast('O gabarito aponta para uma alternativa que não existe.');
      let q = f.dataset.id && qById(f.dataset.id); if (!q) { q = { id: C.uid() }; S.questions.push(q); }
      Object.assign(q, { stem: v.get('stem').trim(), options, answer: ans, board: v.get('board'), topic: v.get('topic') || C.classify(v.get('stem')), explanation: v.get('explanation').trim() });
      const ab = v.getAll('ab').map(t => ({ t, name: v.get('abn-' + t).trim() || D.ABILITIES.find(a => a.id === t).name })); if (ab.length && JSON.stringify(ab) !== JSON.stringify(D.ABILITIES.filter(a => C.guessAbilities(q).some(g => g.t === a.id)).map(a => ({ t: a.id, name: a.name })))) q.abilities = ab; else delete q.abilities;
      S.attempts.forEach(a => { if (a.qid === q.id) a.topic = q.topic; });
      const im = v.get('image'); if (im?.size) try { q.image = await shrink(im); } catch { toast('Não consegui ler a imagem.'); }
      if (q.official) keepFix(q);
      save(); closeDlg(); render(true);
    },
    focus: f => { const v = new FormData(f); S.focus = { area: v.get('area'), until: C.addDays(C.today(), +v.get('days')) }; replan(); render(true); toast('Foco ligado. O plano de hoje já mudou.'); },
    note: f => { const v = new FormData(f), o = { topic: v.get('topic') || null, text: v.get('text').trim(), updated: C.today() }; if (!o.text) return toast('Escreva a anotação.'); const n = f.dataset.id && S.notes.find(x => x.id === f.dataset.id); if (n) Object.assign(n, o); else S.notes.unshift(Object.assign({ id: C.uid(), qid: f.dataset.q || null, created: C.today() }, o)); save(); closeDlg(); render(true); toast('Anotação salva.'); },
    card: f => { const v = new FormData(f), o = { front: v.get('front').trim(), back: v.get('back').trim(), topic: v.get('topic') || null }, c = f.dataset.id && S.cards.find(x => x.id === f.dataset.id); if (c) Object.assign(c, o); else S.cards.unshift(C.newCard(o.topic || C.classify(o.front + ' ' + o.back), o.front, o.back)); save(); closeDlg(); render(true); toast('Cartão salvo.'); },
    impcards: async f => { const v = new FormData(f), fl = v.get('file'), l = C.parseCards(fl?.size ? await fl.text() : v.get('text')); if (!l.length) return toast('Não encontrei cartões. Use frente e verso separados por tabulação ou ponto e vírgula.'); const have = new Set(S.cards.map(c => c.front)); const nw = l.filter(c => !have.has(c.front)); nw.forEach(c => S.cards.push(C.newCard(C.classify(c.front + ' ' + c.back), c.front, c.back))); save(); closeDlg(); render(true); toast(`${plural(nw.length, 'cartão importado', 'cartões importados')}${l.length > nw.length ? `, ${l.length - nw.length} repetidos ignorados` : ''}.`); },
    import: async f => {
      const v = new FormData(f), btn = $('button.pri', f); btn.disabled = true; btn.textContent = 'Lendo…';
      try {
        const pdf = v.get('pdf'), kp = v.get('keypdf'), text = pdf?.size ? await pdfText(pdf) : v.get('text'), key = kp?.size ? await pdfText(kp, true) : v.get('key');
        if (!text.trim()) throw new Error(pdf?.size ? 'Este PDF é uma imagem escaneada, sem texto. Procure outra versão no site da banca.' : 'Escolha o PDF da prova ou cole o texto.');
        const items = C.parseExam(text, key); if (!items.length) throw new Error('Não reconheci as questões. Tente copiar o texto do PDF e colar.');
        const have = new Set(S.questions.map(q => q.stem.slice(0, 120)));
        imp = { board: v.get('board'), year: +v.get('year') || null, items: items.map(q => { const dup = have.has(q.stem.slice(0, 120)); return Object.assign(q, { dup, use: !q.annulled && !dup, needsImage: NEEDS.test(q.stem) }); }) }; render();
      } catch (e) { btn.disabled = false; btn.textContent = 'Ler prova'; toast(e.name === 'PasswordException' ? 'Este PDF tem senha.' : e.name === 'InvalidPDFException' ? 'Este arquivo não é um PDF válido.' : e.message); }
    }
  };

  document.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b && !b.disabled) A[b.dataset.a]?.(b); });
  document.addEventListener('change', e => CH[e.target.dataset.c]?.(e.target));
  document.addEventListener('input', e => IN[e.target.dataset.i]?.(e.target));
  document.addEventListener('submit', e => { e.preventDefault(); F[e.target.dataset.f]?.(e.target); });
  document.addEventListener('mouseover', e => { const h = e.target.closest?.('.hit'), t = $('.tip'); if (!t) return; if (!h) { t.hidden = true; return; } t.hidden = false; t.textContent = h.dataset.tip; t.style.left = Math.min(82, Math.max(18, h.dataset.x)) + '%'; t.style.top = h.dataset.y + '%'; });
  document.addEventListener('keydown', e => {
    if ($('#dlg').open || e.metaKey || e.ctrlKey || e.altKey || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;
    if (cardSess?.queue.length) {
      if (!cardSess.show && (e.key === ' ' || e.key === 'Enter')) { e.preventDefault(); A.show(); }
      else if (cardSess.show && /^[1-4]$/.test(e.key)) A.grade({ dataset: { g: e.key - 1 } });
    } else if (sess && !sess.over) {
      const i = e.key.toUpperCase().charCodeAt(0) - 65, q = qById(sess.qids[sess.i]), shown = sess.kind !== 'mock' && q.id in sess.ans;
      if (e.key.length === 1 && i >= 0 && i < q.options.length && !shown) A.opt({ dataset: { i } });
      else if (e.key === 'Enter' && e.target.tagName !== 'BUTTON') shown || sess.kind === 'mock' ? A.next() : A.answer();
    }
  });
  // virou o dia com a página aberta: monta o plano novo
  let day = C.today(); document.addEventListener('visibilitychange', () => { if (!document.hidden && C.today() !== day) { day = C.today(); if (S.profile && !sess && !cardSess && !$('#dlg').open && !imp) render(); } });

  load().then(async restored => { await loadExams(); return restored; }).then(restored => {
    try { sess = JSON.parse(sessionStorage.getItem('sess')); if (sess && !sess.qids.some(qById)) sess = null; } catch { sess = null; }
    render(); if (restored) toast(`O arquivo de dados estava danificado. Voltei para a cópia de ${restored}.`);
  }).catch(() => { $('#app').innerHTML = '<main><h1>O Rota não está rodando</h1><p>Com Docker: abra o Docker e rode <code>docker compose up -d</code> na pasta do projeto. Sem Docker: abra o arquivo <code>iniciar.command</code>. Depois recarregue esta página.</p></main>'; });
})();
