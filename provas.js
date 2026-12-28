// Baixa as provas oficiais do Inep e monta o banco de questões neste computador.
// Uso direto: node provas.js   (o servidor também faz isso sozinho no primeiro uso)
'use strict';
const fs = require('fs');
const path = require('path');
const { pathToFileURL } = require('url');
const C = require('./web/core.js');
const CAT = require('./provas.json');
let TEMAS = {}; try { TEMAS = require('./provas-temas.json'); } catch { /* sem revisão de temas: usa as palavras-chave */ }

const FORMATO = 3; // aumente quando a leitura mudar, para o banco ser refeito
const VERSAO = `${FORMATO}.${CAT.versao}.${TEMAS.versao || 0}`;
const VENDOR = path.join(__dirname, 'web', 'vendor', 'pdfjs');
const MAX = 40 * 1024 * 1024;
const SEM_REDE = 'sem conexão com o Inep'; // sem rede não adianta tentar as outras
const IMG = /\b(figura\b|figuras (?:a seguir|abaixo)|imagem abaixo|imagem a seguir|imagens a seguir|imagens abaixo|seguinte imagem|imagem apresentada|imagem reproduzida|fotografia\b|foto a seguir|gr[aá]fico|heredograma|partograma (?:a seguir|abaixo|apresentado)|(?:eletrocardiograma|ecg|radiografia|tomografia)[^.]{0,80}(?:a seguir|abaixo|reproduzid)|(?:quadro|tabela) (?:a seguir|abaixo))/i;

let lib;
async function pdfjs() {
  if (lib) return lib;
  // só o texto é lido; estes objetos de desenho existem apenas para a biblioteca carregar sem avisos
  for (const n of ['DOMMatrix', 'Path2D', 'ImageData']) if (!globalThis[n]) globalThis[n] = class {};
  const { log, warn } = console; console.log = console.warn = () => {};
  try { lib = await import(pathToFileURL(path.join(VENDOR, 'pdf.min.mjs')).href); } finally { console.log = log; console.warn = warn; }
  lib.GlobalWorkerOptions.workerSrc = pathToFileURL(path.join(VENDOR, 'pdf.worker.min.mjs')).href;
  return lib;
}

async function pages(buf, opts = {}) {
  const p = await pdfjs(), dir = d => path.join(VENDOR, d) + path.sep;
  const task = p.getDocument({ data: new Uint8Array(buf), cMapUrl: dir('cmaps'), cMapPacked: true, standardFontDataUrl: dir('standard_fonts'), isEvalSupported: false, verbosity: 0 });
  const doc = await task.promise, out = [], figs = [], antes = {};
  try {
    for (let i = 1; i <= doc.numPages; i++) {
      const pg = await doc.getPage(i); let { items } = await pg.getTextContent();
      items = items.filter(t => t.str !== undefined && t.str.trim());
      // o número da página é a linha mais baixa
      const low = Math.min(...items.map(t => t.transform[5])), foot = items.filter(t => t.transform[5] < low + 3);
      if (!opts.table && foot.length === 1 && /^\d{1,2}$/.test(foot[0].str.trim())) items = items.filter(t => t !== foot[0]);
      if (!opts.table) figs.push(...await figuras(p, pg, items, antes, i));
      out.push(C.pageText(items, opts.table ? Infinity : pg.view[2] - pg.view[0], opts.decode));
    }
  } finally { await task.destroy(); }
  return opts.table ? out : Object.assign(out, { figs });
}

// Questões que têm uma figura dentro do seu espaço na página (logotipos e fundos ficam de fora).
async function figuras(p, pg, items, antes, pagina) {
  const { fnArray, argsArray } = await pg.getOperatorList(), O = p.OPS, [, , W, H] = pg.view, mul = (a, b) => [a[0] * b[0] + a[2] * b[1], a[1] * b[0] + a[3] * b[1], a[0] * b[2] + a[2] * b[3], a[1] * b[2] + a[3] * b[3], a[0] * b[4] + a[2] * b[5] + a[4], a[1] * b[4] + a[3] * b[5] + a[5]];
  let m = [1, 0, 0, 1, 0, 0]; const pilha = [], achadas = [];
  fnArray.forEach((f, i) => {
    if (f === O.save) pilha.push(m); else if (f === O.restore) m = pilha.pop() || m;
    else if (f === O.transform) m = mul(m, argsArray[i]);
    else if (f === O.paintFormXObjectBegin) { pilha.push(m); if (argsArray[i][0]) m = mul(m, argsArray[i][0]); } else if (f === O.paintFormXObjectEnd) m = pilha.pop() || m;
    else if (f === O.paintImageXObject || f === O.paintInlineImageXObject) {
      const w = Math.abs(m[0]) + Math.abs(m[2]), h = Math.abs(m[1]) + Math.abs(m[3]), x = Math.min(m[4], m[4] + m[0] + m[2]), y = Math.min(m[5], m[5] + m[1] + m[3]);
      if (w > 70 && h > 45 && w < W * 0.95 && y + h < H * 0.93) achadas.push({ x: x + w / 2, y: y + h / 2, box: [x, y, x + w, y + h] });
    }
  });
  const cab = items.map(t => ({ m: t.str.match(/^\s*QUEST[ÃA]O\s*(\d{1,3})\s*$/i), x: t.transform[4], y: t.transform[5] })).filter(t => t.m).map(t => ({ n: +t.m[1], x: t.x, y: t.y }));
  // duas colunas: há título na metade direita, ou muitas linhas começando no mesmo ponto logo depois do meio
  const comeca = {}; items.forEach(t => { const x = Math.round(t.transform[4]); if (x > W / 2 - 5 && x < W / 2 + 40) comeca[x] = (comeca[x] || 0) + 1; });
  const duas = cab.some(c => c.x > W / 2 - 5) || Math.max(0, ...Object.values(comeca)) >= 6, col = x => duas && x > W / 2 - 5 ? 1 : 0;
  const ultima = c => cab.filter(t => col(t.x) === c).sort((t, u) => t.y - u.y)[0]?.n;
  // a figura é da questão que começa logo acima, na mesma coluna; se não houver, é da que vinha antes na leitura
  const donos = achadas.map(a => cab.filter(c => col(c.x) === col(a.x) && c.y > a.y).sort((t, u) => t.y - u.y)[0]?.n || (col(a.x) && ultima(0)) || antes.n);
  // depois da questão 100 vêm folhas de rascunho e questionário: figura de página sem questão ali não conta
  const acabou = antes.n === 100 && !cab.length;
  antes.n = ultima(1) || ultima(0) || antes.n;
  const out = [];
  achadas.forEach((a, i) => {
    const n = donos[i]; if (!n || acabou) return;
    // pedaços encostados da mesma figura viram um recorte só
    const viz = out.find(o => o.n === n && a.box[0] < o.box[2] + 25 && a.box[2] > o.box[0] - 25 && a.box[1] < o.box[3] + 25 && a.box[3] > o.box[1] - 25);
    if (viz) viz.box = [0, 1, 2, 3].map(k => (k < 2 ? Math.min : Math.max)(viz.box[k], a.box[k])); else out.push({ n, p: pagina, box: a.box });
  });
  // legenda logo abaixo entra inteira no recorte
  out.forEach(o => items.forEach(t => { const x = t.transform[4], y = t.transform[5]; if (x + t.width > o.box[0] && x < o.box[2] && y < o.box[1] + 2 && y > o.box[1] - 15) o.leg = Math.min(o.leg ?? y, y); }));
  return out.map(({ n, p: pg, box, leg }) => ({ n, p: pg, box: [box[0], leg === undefined ? box[1] : Math.min(box[1], leg - 3), box[2], box[3]].map(Math.round) }));
}

// um dos gabaritos traz as letras trocadas pela fonte do arquivo; a troca é sempre a mesma
const CIFRA = Object.assign({ '\u0004': 'A', '\u0011': 'B', '\u0012': 'C', '\u0018': 'D', 'Ŷ': 'n', 'Ƶ': 'u', 'ů': 'l', 'Ă': 'a', 'Ě': 'd' }, Object.fromEntries([...'0123456789'].map((d, i) => [String.fromCharCode(0x3ec + i), d])));
const decifrar = s => [...s].map(c => CIFRA[c] || c).join('');

function gabarito(textos) {
  const t = textos.join('\n').split('\n').map(l => l.replace(/^\s*(quest[ãa]o|gabarito)\s+/i, '').replace(/(^|\s)[-–—\u0336]+(?=\s|$)/g, '$1X')).join('\n');
  return { texto: t, chave: C.parseKey(t) };
}

const RUIDO = /^(área livre|rascunho|(revalida|enamed)?\s*(20\d\d(\/\d)?)?(\s*[–-]\s*reaplicação)?(\s*(primeira|segunda) edição)?(\s*caderno\s*0?\d)?|prova objetiva)$/i;

function montar(prova, textos, gab) {
  const { texto, chave } = gabarito(gab), marca = [], figs = n => (textos.figs || []).filter(f => f.n === n).map(f => ({ p: f.p, box: f.box }));
  textos.forEach((t, i) => t.split('\n').forEach(l => { const m = l.match(/^QUEST[ÃA]O\s*(\d{1,3})\s*$/i); if (m && marca[+m[1]] === undefined) marca[+m[1]] = i + 1; }));
  let linhas = textos.join('\n').split('\n').map(l => l.replace(/^ÁREA LIVRE\s+/, '')).filter(l => !RUIDO.test(l.trim()));
  const fim = linhas.findIndex(l => /^QUESTION[ÁA]RIO DE PERCEP/i.test(l.trim()) && linhas.indexOf(l) > linhas.length / 2);
  if (fim > 0) linhas = linhas.slice(0, fim);
  const vistos = new Set(), temas = TEMAS[prova.id] || {};
  const lidas = C.parseExam(linhas.join('\n'), texto).filter(q => q.n >= 1 && q.n <= 100 && !vistos.has(q.n) && vistos.add(q.n));
  const boas = lidas.filter(q => q.options.length === 4 && q.options.every(o => o && o.length < 700) && q.stem.length >= 40);
  const questoes = boas.filter(q => q.answer !== null && !q.annulled).map(q => ({
    id: `inep:${prova.id}:${q.n}`, exam: true, official: true, src: prova.id, board: prova.board, also: prova.also || [], year: prova.ano, n: q.n, page: marca[q.n] || null,
    stem: q.stem.replace(/^(\S{0,5}\s*)?ITEM \d+\s*-\s*V\.?\s*\d+\s*/, ''), options: q.options.map(o => o.replace(/([.?)])\s\d{1,2}$/, '$1')), answer: q.answer, topic: temas[q.n] || q.topic, explanation: '', figs: figs(q.n), needsImage: !figs(q.n).length && IMG.test(q.stem)
  }));
  const anuladas = Object.values(chave).filter(v => v === -1).length;
  return { questoes, lidas: lidas.length, boas: boas.length, gabarito: Object.keys(chave).filter(n => n >= 1 && n <= 100).length, anuladas };
}

async function baixar(rel, destino) {
  if (fs.existsSync(destino)) return fs.readFileSync(destino);
  const url = new URL(rel, CAT.base).href;
  if (!url.startsWith(CAT.base)) throw new Error('endereço fora do Inep');
  let erro;
  for (let t = 0; t < 3; t++) {
    try {
      const r = await fetch(url, { signal: AbortSignal.timeout(120000) });
      if (!r.ok) throw new Error(`o Inep respondeu ${r.status}`);
      const buf = Buffer.from(await r.arrayBuffer());
      if (buf.length > MAX || buf.subarray(0, 5).toString() !== '%PDF-') throw new Error('o arquivo recebido não é um PDF');
      fs.writeFileSync(destino + '.tmp', buf); fs.renameSync(destino + '.tmp', destino);
      return buf;
    } catch (e) { erro = e; if (t < 2) await new Promise(k => setTimeout(k, 1500 * (t + 1))); }
  }
  throw new Error(erro.name === 'TimeoutError' ? 'o Inep demorou demais para responder' : erro.cause ? SEM_REDE : erro.message);
}

const arquivo = dir => path.join(dir, 'provas', 'banco.json');
function lerBanco(dir) { try { return JSON.parse(fs.readFileSync(arquivo(dir), 'utf8')); } catch { return null; } }

// Refaz só o que falta: provas já montadas nesta versão são mantidas.
async function preparar(dir, aviso = () => {}) {
  const pdf = path.join(dir, 'provas', 'pdf'); fs.mkdirSync(pdf, { recursive: true });
  const antes = lerBanco(dir), ok = antes && antes.versao === VERSAO ? antes : { versao: VERSAO, provas: [], questoes: [] };
  const falhas = [];
  for (const [i, p] of CAT.provas.entries()) {
    aviso({ feitas: i, total: CAT.provas.length, nome: p.nome });
    if (ok.provas.some(x => x.id === p.id)) continue;
    try {
      const [a, b] = await Promise.all([baixar(p.prova, path.join(pdf, p.id + '.pdf')), baixar(p.gabarito, path.join(pdf, p.id + '-gabarito.pdf'))]);
      const r = montar(p, await pages(a), await pages(b, { table: true, decode: p.gabaritoCifrado ? decifrar : null }));
      // leitura ruim não entra: melhor faltar questão do que ter gabarito trocado
      if (r.gabarito !== 100 || r.boas < 85) throw new Error(`leitura incompleta (${r.boas} questões, ${r.gabarito} respostas)`);
      ok.provas.push({ id: p.id, nome: p.nome, board: p.board, ano: p.ano, questoes: r.questoes.length, anuladas: r.anuladas, link: new URL(p.prova, CAT.base).href });
      ok.questoes.push(...r.questoes);
      fs.writeFileSync(arquivo(dir) + '.tmp', JSON.stringify(ok)); fs.renameSync(arquivo(dir) + '.tmp', arquivo(dir));
    } catch (e) { falhas.push({ nome: p.nome, erro: e.message }); if (e.message === SEM_REDE) { falhas[falhas.length - 1].nome = `${CAT.provas.length - ok.provas.length} provas`; break; } }
  }
  aviso({ feitas: CAT.provas.length, total: CAT.provas.length, nome: '' });
  return { provas: ok.provas, questoes: ok.questoes.length, falhas };
}

// só os arquivos do catálogo podem ser pedidos pelo navegador
const pdfDe = (dir, id) => CAT.provas.some(p => p.id === id) ? path.join(dir, 'provas', 'pdf', id + '.pdf') : null;

module.exports = { preparar, pdfDe, lerBanco, montar, gabarito, pages, decifrar, CAT, VERSAO };

if (require.main === module) {
  const dir = process.env.ROTA_DADOS || path.join(__dirname, 'dados');
  preparar(dir, s => s.nome && console.log(`${s.feitas + 1}/${s.total} ${s.nome}`)).then(r => {
    r.provas.forEach(p => console.log(`${p.nome}: ${p.questoes} questões (${p.anuladas} anuladas)`));
    r.falhas.forEach(f => console.log(`NÃO ENTROU ${f.nome}: ${f.erro}`));
    console.log(`Total: ${r.questoes} questões`); if (r.falhas.length) process.exitCode = 1;
  });
}
