// Uçtan uca API testleri: npm test
// Her çalıştırma geçici bir veri dosyası ve log klasörü kullanır; asıl veri bozulmaz.
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'taskflow-'));
process.env.TASKS_FILE = path.join(tmp, 'tasks.json');
process.env.LOG_DIR = tmp;
process.env.LOG_SILENT = '1';
fs.copyFileSync(path.join(__dirname, '..', 'src', 'data', 'seed.json'), process.env.TASKS_FILE);

const app = require('../src/app');
let server;
let base;

before(async () => {
  server = app.listen(0);
  await new Promise((r) => server.once('listening', r));
  base = `http://127.0.0.1:${server.address().port}`;
});
after(() => {
  server.close();
  fs.rmSync(tmp, { recursive: true, force: true });
});

async function call(method, url, body, raw) {
  const res = await fetch(base + url, {
    method,
    headers: body !== undefined ? { 'Content-Type': 'application/json' } : {},
    body: raw ?? (body !== undefined ? JSON.stringify(body) : undefined),
  });
  return { status: res.status, body: await res.json(), headers: res.headers };
}

test('GET / API bilgisini döner', async () => {
  const r = await call('GET', '/');
  assert.equal(r.status, 200);
  assert.equal(r.body.name, 'TaskFlow API');
});

test('CRUD: ekle → detay → güncelle → kısmi güncelle → sil', async () => {
  const created = await call('POST', '/tasks', { title: 'Test görevi', assignee: 'Ayse', priority: 'high' });
  assert.equal(created.status, 201);
  const id = created.body.data.id;
  assert.equal(created.body.data.assignee, 'ayse');
  assert.equal(created.body.data.status, 'todo');
  assert.equal(created.headers.get('location'), `/tasks/${id}`);

  const detail = await call('GET', `/tasks/${id}`);
  assert.equal(detail.status, 200);
  assert.equal(detail.body.data.title, 'Test görevi');

  const put = await call('PUT', `/tasks/${id}`, { title: 'Güncel başlık', assignee: 'mehmet', status: 'in-progress' });
  assert.equal(put.status, 200);
  assert.equal(put.body.data.title, 'Güncel başlık');
  assert.equal(put.body.data.priority, 'medium'); // PUT bütünüyle değiştirir
  assert.equal(put.body.data.createdAt, created.body.data.createdAt);

  const patch = await call('PATCH', `/tasks/${id}`, { status: 'completed' });
  assert.equal(patch.status, 200);
  assert.equal(patch.body.data.status, 'completed');
  assert.equal(patch.body.data.title, 'Güncel başlık');

  const del = await call('DELETE', `/tasks/${id}`);
  assert.equal(del.status, 200);
  assert.equal((await call('GET', `/tasks/${id}`)).status, 404);
});

test('veri dosyaya yazılır (kalıcılık)', async () => {
  const created = await call('POST', '/tasks', { title: 'Kalıcı görev', assignee: 'emre' });
  const onDisk = JSON.parse(fs.readFileSync(process.env.TASKS_FILE, 'utf8'));
  assert.ok(onDisk.some((t) => t.id === created.body.data.id));
});

test('listeleme: filtre, sayfalama, sıralama', async () => {
  const high = await call('GET', '/tasks?priority=high&limit=100');
  assert.ok(high.body.data.length > 0);
  assert.ok(high.body.data.every((t) => t.priority === 'high'));

  const page = await call('GET', '/tasks?page=1&limit=3');
  assert.equal(page.body.data.length, 3);
  assert.equal(page.body.meta.limit, 3);

  const sorted = await call('GET', '/tasks?sort=-priority&limit=100');
  assert.equal(sorted.body.data[0].priority, 'high');
  assert.equal(sorted.body.data.at(-1).priority, 'low');

  assert.equal((await call('GET', '/tasks?status=bitti')).status, 400);
  assert.equal((await call('GET', '/tasks?limit=0')).status, 400);
  assert.equal((await call('GET', '/tasks?sort=parola')).status, 400);
});

test('arama Türkçe karakterde büyük/küçük harf duyarsız', async () => {
  const r = await call('GET', '/tasks/search?keyword=KULAKLIK');
  assert.equal(r.status, 200);
  assert.ok(r.body.data.some((t) => t.id === 1));
  assert.equal((await call('GET', '/tasks/search?keyword=a')).status, 400);
});

test('çalışana göre listeleme', async () => {
  const r = await call('GET', '/tasks/assignee/zeynep');
  assert.ok(r.body.data.length > 0 && r.body.data.every((t) => t.assignee === 'zeynep'));
});

test('validation: eksik/hatalı alanlar 400 + alan listesi', async () => {
  const r = await call('POST', '/tasks', { title: 'ab', priority: 'acil', dueDate: '2026-02-30', foo: 1 });
  assert.equal(r.status, 400);
  assert.equal(r.body.success, false);
  const fields = r.body.errors.map((e) => e.field).sort();
  assert.deepEqual(fields, ['assignee', 'dueDate', 'foo', 'priority', 'title']);

  assert.equal((await call('PATCH', '/tasks/1', {})).status, 400);
  assert.equal((await call('POST', '/tasks', undefined, '{bozuk')).status, 400);
});

test('hatalar: geçersiz id 400, olmayan görev 404, olmayan rota 404', async () => {
  assert.equal((await call('GET', '/tasks/abc')).status, 400);
  assert.equal((await call('GET', '/tasks/9999')).status, 404);
  assert.equal((await call('DELETE', '/tasks/9999')).status, 404);
  const r = await call('GET', '/yok');
  assert.equal(r.status, 404);
  assert.match(r.body.message, /Endpoint bulunamadı/);
});

test('raporlar', async () => {
  const s = await call('GET', '/reports/summary');
  assert.equal(s.status, 200);
  const d = s.body.data;
  assert.equal(d.completed + d.pending, d.total);
  assert.equal(Object.values(d.byStatus).reduce((a, b) => a + b, 0), d.total);

  const c = await call('GET', '/reports/completed');
  assert.equal(c.body.data.completed, d.completed);
  const p = await call('GET', '/reports/pending');
  assert.equal(p.body.data.pending, d.pending);
});

test('logger her isteği dosyaya yazar', async () => {
  await call('GET', '/health');
  await new Promise((r) => setTimeout(r, 50));
  const log = fs.readFileSync(path.join(tmp, 'requests.log'), 'utf8');
  assert.match(log, /\] GET \/health 200 [\d.]+ms/);
});
