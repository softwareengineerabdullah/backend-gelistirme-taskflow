const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'taskflow-'));
process.env.DATA_FILE = path.join(tmp, 'db.json');
process.env.LOG_DIR = tmp;
process.env.LOG_SILENT = '1';
fs.copyFileSync(path.join(__dirname, '..', 'src', 'data', 'seed.json'), process.env.DATA_FILE);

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
  const created = await call('POST', '/tasks', { title: 'Test görevi', assignee: 'Zeynep', priority: 'high', projectId: 1 });
  assert.equal(created.status, 201);
  const id = created.body.data.id;
  assert.equal(created.body.data.assignee, 'zeynep');
  assert.equal(created.body.data.projectId, 1);
  assert.equal(created.body.data.status, 'todo');
  assert.equal(created.headers.get('location'), `/tasks/${id}`);

  const detail = await call('GET', `/tasks/${id}`);
  assert.equal(detail.status, 200);
  assert.equal(detail.body.data.title, 'Test görevi');

  const put = await call('PUT', `/tasks/${id}`, { title: 'Güncel başlık', assignee: 'mert', status: 'in-progress' });
  assert.equal(put.status, 200);
  assert.equal(put.body.data.title, 'Güncel başlık');
  assert.equal(put.body.data.priority, 'medium');
  assert.equal(put.body.data.projectId, null);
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
  const created = await call('POST', '/tasks', { title: 'Kalıcı görev', assignee: 'deniz' });
  const onDisk = JSON.parse(fs.readFileSync(process.env.DATA_FILE, 'utf8'));
  assert.ok(onDisk.tasks.some((t) => t.id === created.body.data.id));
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
  const r = await call('GET', '/tasks/search?keyword=İMZA');
  assert.equal(r.status, 200);
  assert.ok(r.body.data.some((t) => t.id === 4));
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

test('projeler: CRUD, ilerleme ve projenin görevleri', async () => {
  const list = await call('GET', '/projects?status=active');
  assert.equal(list.status, 200);
  assert.ok(list.body.data.every((p) => p.status === 'active'));
  assert.ok(list.body.data.every((p) => typeof p.progress === 'number'));

  const created = await call('POST', '/projects', { name: 'Deneme projesi', client: 'Test Müşterisi', owner: 'Abdullah', startDate: '2026-12-01', dueDate: '2026-12-20' });
  assert.equal(created.status, 201);
  const id = created.body.data.id;
  assert.equal(created.body.data.owner, 'abdullah');
  assert.equal(created.body.data.status, 'planning');

  await call('POST', '/tasks', { title: 'Projeye bağlı görev', assignee: 'mert', projectId: id, status: 'completed' });
  await call('POST', '/tasks', { title: 'İkinci görev', assignee: 'mert', projectId: id });
  const detail = await call('GET', `/projects/${id}`);
  assert.equal(detail.body.data.totalTasks, 2);
  assert.equal(detail.body.data.progress, 50);

  const tasksOf = await call('GET', `/projects/${id}/tasks`);
  assert.equal(tasksOf.body.count, 2);

  const patch = await call('PATCH', `/projects/${id}`, { status: 'active' });
  assert.equal(patch.body.data.status, 'active');
  assert.equal((await call('PATCH', `/projects/${id}`, { dueDate: '2026-11-01' })).status, 400);

  const blocked = await call('DELETE', `/projects/${id}`);
  assert.equal(blocked.status, 409);
});

test('çalışanlar: CRUD, benzersizlik ve iş yükü', async () => {
  const created = await call('POST', '/members', { username: 'Selin', fullName: 'Selin Yıldız', role: 'designer', email: 'Selin@Meridyen.example' });
  assert.equal(created.status, 201);
  const id = created.body.data.id;
  assert.equal(created.body.data.username, 'selin');
  assert.equal(created.body.data.email, 'selin@meridyen.example');
  assert.equal(created.body.data.active, true);

  assert.equal((await call('POST', '/members', { username: 'selin', fullName: 'Başka Selin', role: 'tester', email: 'x@y.example' })).status, 409);
  assert.equal((await call('POST', '/members', { username: 's', fullName: 'Ab', role: 'ceo', email: 'yanlis' })).status, 400);

  const t = await call('POST', '/tasks', { title: 'Logo revizyonu', assignee: 'selin', priority: 'high' });
  const m = await call('GET', `/members/${id}`);
  assert.equal(m.body.data.openTasks, 1);
  assert.equal(m.body.data.highPriorityOpen, 1);
  assert.equal((await call('GET', `/members/${id}/tasks`)).body.count, 1);

  await call('PATCH', `/members/${id}`, { username: 'selin.y' });
  assert.equal((await call('GET', `/tasks/${t.body.data.id}`)).body.data.assignee, 'selin.y');

  assert.equal((await call('DELETE', `/members/${id}`)).status, 409);
  await call('PATCH', `/members/${id}`, { active: false });
  const refused = await call('POST', '/tasks', { title: 'Yeni iş', assignee: 'selin.y' });
  assert.equal(refused.status, 400);
  assert.match(refused.body.errors[0].message, /aktif değil/);
});

test('ilişki kuralları: olmayan çalışan veya proje 400', async () => {
  const r = await call('POST', '/tasks', { title: 'Sahipsiz görev', assignee: 'hayalet', projectId: 999 });
  assert.equal(r.status, 400);
  assert.deepEqual(r.body.errors.map((e) => e.field).sort(), ['assignee', 'projectId']);
});

test('iş yükü raporu en yoğundan en aza sıralı', async () => {
  const r = await call('GET', '/reports/workload');
  assert.equal(r.status, 200);
  const counts = r.body.data.map((m) => m.openTasks);
  assert.deepEqual(counts, [...counts].sort((a, b) => b - a));
  assert.ok(r.body.data.every((m) => m.username !== 'burak'));
});
