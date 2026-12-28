// Servidor local do Rota Residência. Só usa módulos do Node; não precisa de npm install.
'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');
const { execFile } = require('child_process');
const provas = require('./provas.js');

const PORT = Number(process.env.PORT) || 4780;
// Só este computador enxerga. No Docker o servidor escuta dentro do contêiner, e o compose publica a porta só em 127.0.0.1.
const HOST = process.env.ROTA_HOST || '127.0.0.1';
const WEB = path.join(__dirname, 'web');
const DIR = process.env.ROTA_DADOS || path.join(__dirname, 'dados');
const FILE = path.join(DIR, 'rota.json');
const BACKUPS = path.join(DIR, 'backups');
const KEEP = 30;
const MAX = 200 * 1024 * 1024;
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.json': 'application/json', '.bcmap': 'application/octet-stream', '.pfb': 'application/octet-stream', '.ttf': 'font/ttf' };

fs.mkdirSync(BACKUPS, { recursive: true });

const readJson = f => { const t = fs.readFileSync(f, 'utf8'); JSON.parse(t); return t; };
const backups = () => fs.readdirSync(BACKUPS).filter(f => /^rota-\d{4}-\d\d-\d\d\.json$/.test(f)).sort();

function load() {
  if (fs.existsSync(FILE)) {
    try { return { text: readJson(FILE) }; } catch {
      // arquivo danificado: guarda para análise e volta ao backup mais recente que abrir
      fs.renameSync(FILE, path.join(DIR, `rota-danificado-${Date.now()}.json`));
    }
  }
  for (const b of backups().reverse()) {
    try { const text = readJson(path.join(BACKUPS, b)); fs.writeFileSync(FILE, text); return { text, restored: b.slice(5, 15) }; } catch { /* tenta o anterior */ }
  }
  return { text: 'null' };
}

function save(text) {
  const d = new Date();
  const day = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const b = path.join(BACKUPS, `rota-${day}.json`);
  // a primeira gravação do dia guarda como os dados estavam antes dela
  if (!fs.existsSync(b) && fs.existsSync(FILE)) {
    fs.copyFileSync(FILE, b);
    backups().slice(0, -KEEP).forEach(f => fs.unlinkSync(path.join(BACKUPS, f)));
  }
  fs.writeFileSync(FILE + '.tmp', text);
  fs.renameSync(FILE + '.tmp', FILE);
}

/* Provas oficiais: baixa do Inep em segundo plano; o app funciona enquanto isso e também sem internet. */
const exams = { running: false, done: 0, total: provas.CAT.provas.length, now: '', failed: [], at: 0 };
async function fetchExams() {
  if (exams.running || process.env.ROTA_SEM_PROVAS) return;
  exams.running = true; exams.at = Date.now();
  try {
    const r = await provas.preparar(DIR, s => { exams.done = s.feitas; exams.now = s.nome; });
    exams.failed = r.falhas;
    console.log(`Provas oficiais: ${r.provas.length} de ${exams.total}, com ${r.questoes} questões.`);
    r.falhas.forEach(f => console.log(`  Não entrou ${f.nome}: ${f.erro}`));
  } catch (e) { exams.failed = [{ nome: 'Provas oficiais', erro: e.message }]; console.log('Provas oficiais:', e.message); }
  exams.running = false;
}

const server = http.createServer((req, res) => {
  const send = (code, body, type = 'application/json', extra = {}) => {
    res.writeHead(code, Object.assign({ 'Content-Type': type, 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' }, extra));
    res.end(body);
  };
  // outros sites abertos no navegador não podem ler nem gravar os dados
  const okHosts = [`localhost:${PORT}`, `127.0.0.1:${PORT}`];
  if (!okHosts.includes(req.headers.host)) return send(403, '{"error":"host"}');
  const origin = req.headers.origin;
  if (origin && !okHosts.includes(origin.replace(/^http:\/\//, ''))) return send(403, '{"error":"origin"}');

  let url;
  try { url = decodeURIComponent(new URL(req.url, 'http://x').pathname); } catch { return send(400, '{"error":"url"}'); }

  if (url === '/api/dados') {
    if (req.method === 'GET') {
      try { const r = load(); return send(200, `{"state":${r.text},"restored":${JSON.stringify(r.restored || null)}}`); }
      catch (e) { return send(500, JSON.stringify({ error: e.message })); }
    }
    if (req.method === 'PUT') {
      if (!/^application\/json/.test(req.headers['content-type'] || '')) return send(415, '{"error":"tipo"}');
      const parts = []; let size = 0, dead = false;
      req.on('data', c => { size += c.length; if (size > MAX && !dead) { dead = true; send(413, '{"error":"grande demais"}'); req.destroy(); } else if (!dead) parts.push(c); });
      req.on('end', () => {
        if (dead) return;
        try {
          const text = Buffer.concat(parts).toString('utf8'), o = JSON.parse(text);
          if (!o || o.v !== 1 || !Array.isArray(o.questions)) return send(400, '{"error":"formato"}');
          save(text); send(200, '{"ok":true}');
        } catch (e) { send(500, JSON.stringify({ error: e.message })); }
      });
      return;
    }
    return send(405, '{"error":"metodo"}');
  }

  if (url === '/api/provas') {
    if (req.method === 'POST') { if (!origin) return send(403, '{"error":"origin"}'); fetchExams(); return send(202, '{"ok":true}'); }
    if (req.method !== 'GET') return send(405, '{"error":"metodo"}');
    // ficou faltando prova (sem internet na hora): tenta de novo quando o app é aberto, no máximo uma vez por minuto
    if (exams.failed.length && Date.now() - exams.at > 60000) fetchExams();
    const b = provas.lerBanco(DIR), { running, done, total, now, failed } = exams;
    return send(200, JSON.stringify({ status: { running, done, total, now, failed }, provas: b?.provas || [], questoes: b?.questoes || [] }));
  }
  const pdf = url.match(/^\/api\/provas\/([a-z0-9-]+)\.pdf$/);
  if (pdf && req.method === 'GET') {
    const f = provas.pdfDe(DIR, pdf[1]);
    if (!f) return send(404, '{"error":"prova"}');
    return fs.readFile(f, (err, buf) => err ? send(404, '{"error":"prova"}') : send(200, buf, 'application/pdf', { 'Cache-Control': 'private, max-age=86400' }));
  }

  if (req.method !== 'GET' && req.method !== 'HEAD') return send(405, '{"error":"metodo"}');
  const file = path.join(WEB, url === '/' ? 'index.html' : url);
  if (!file.startsWith(WEB + path.sep)) return send(403, 'proibido', 'text/plain');
  fs.readFile(file, (err, buf) => err ? send(404, 'não encontrado', 'text/plain; charset=utf-8') : send(200, buf, TYPES[path.extname(file)] || 'application/octet-stream'));
});

const address = `http://localhost:${PORT}`;
const open = () => { if (process.argv.includes('--abrir') && process.platform === 'darwin') execFile('open', [address]); };
server.on('error', e => {
  if (e.code === 'EADDRINUSE') { console.log(`A porta ${PORT} já está em uso. Se o Rota já estiver aberto, use ${address}`); open(); process.exitCode = 1; }
  else throw e;
});
server.listen(PORT, HOST, () => { console.log(`Rota Residência em ${address}\nDados em ${FILE}\nPara encerrar: Ctrl+C`); open(); fetchExams(); });
// o Docker encerra com SIGTERM
process.on('SIGTERM', () => process.exit(0));
