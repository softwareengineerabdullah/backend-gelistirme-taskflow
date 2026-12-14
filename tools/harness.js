const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

async function startTemp() {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'taskflow-doc-'));
  process.env.DATA_FILE = path.join(tmp, 'db.json');
  process.env.LOG_DIR = tmp;
  process.env.LOG_SILENT = '1';
  fs.copyFileSync(path.join(__dirname, '..', 'src', 'data', 'seed.json'), process.env.DATA_FILE);

  const app = require('../src/app');
  const server = app.listen(0);
  await new Promise((r) => server.once('listening', r));
  const base = `http://127.0.0.1:${server.address().port}`;

  async function call(method, url, body) {
    const raw = typeof body === 'string' ? body : body !== undefined ? JSON.stringify(body, null, 2) : undefined;
    const res = await fetch(base + url, { method, headers: raw ? { 'Content-Type': 'application/json' } : {}, body: raw });
    return { status: res.status, body: await res.json(), raw };
  }

  function stop() {
    server.close();
    fs.rmSync(tmp, { recursive: true, force: true });
  }

  return { call, stop };
}

module.exports = { startTemp };
