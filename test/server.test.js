const test = require('node:test'), assert = require('node:assert/strict');
const { spawn } = require('node:child_process'), fs = require('node:fs'), os = require('node:os'), path = require('node:path'), http = require('node:http');
const PORT = 4799, dir = fs.mkdtempSync(path.join(os.tmpdir(), 'rota-'));
const req = (method, p, body, headers = {}) => new Promise((ok, no) => { const r = http.request({ host: '127.0.0.1', port: PORT, method, path: p, headers: Object.assign({ Host: `localhost:${PORT}` }, headers) }, s => { let t = ''; s.on('data', c => { t += c; }); s.on('end', () => ok({ code: s.statusCode, text: t })); }); r.on('error', no); r.end(body); });
const J = { 'Content-Type': 'application/json' }, st = n => JSON.stringify({ v: 1, questions: [], n });
let p;
test.before(() => new Promise(ok => { p = spawn(process.execPath, [path.join(__dirname, '../server.js')], { env: { ...process.env, PORT, ROTA_DADOS: dir } }); p.stdout.once('data', ok); }));
test.after(() => { p.kill(); fs.rmSync(dir, { recursive: true }); });
test('começa vazio, grava e lê de volta', async () => {
  assert.deepEqual(JSON.parse((await req('GET', '/api/dados')).text), { state: null, restored: null });
  assert.equal((await req('PUT', '/api/dados', st(1), J)).code, 200); assert.equal((await req('PUT', '/api/dados', st(2), J)).code, 200);
  assert.equal(JSON.parse((await req('GET', '/api/dados')).text).state.n, 2); assert.equal(fs.readdirSync(path.join(dir, 'backups')).length, 1);
});
test('recusa dados inválidos sem estragar o arquivo', async () => { assert.equal((await req('PUT', '/api/dados', 'null', J)).code, 400); assert.equal((await req('PUT', '/api/dados', '{', J)).code, 500); assert.equal(JSON.parse((await req('GET', '/api/dados')).text).state.n, 2); });
test('outros sites não acessam', async () => {
  assert.equal((await req('GET', '/api/dados', null, { Host: 'mal.com' })).code, 403); assert.equal((await req('PUT', '/api/dados', st(9), { ...J, Origin: 'https://mal.com' })).code, 403); assert.equal((await req('PUT', '/api/dados', st(9), { 'Content-Type': 'text/plain' })).code, 415);
});
test('não serve arquivos fora da pasta web', async () => { for (const u of ['/../server.js', '/%2e%2e/server.js', '/..%2fdados/rota.json']) assert.notEqual((await req('GET', u)).code, 200, u); assert.equal((await req('GET', '/')).code, 200); });
test('arquivo danificado volta para o backup', async () => { fs.writeFileSync(path.join(dir, 'rota.json'), '{quebrado'); const r = JSON.parse((await req('GET', '/api/dados')).text); assert.equal(r.state.n, 1); assert.ok(r.restored); assert.ok(fs.readdirSync(dir).some(f => f.startsWith('rota-danificado'))); });
