const fs = require('node:fs');
const path = require('node:path');
const { startTemp } = require('./harness');

const ids = {};
const fields = (b) => (b.errors || []).map((e) => e.field).sort().join(', ');

const groups = [
  ['A. Görev CRUD (zorunlu kapsam)', [
    ['Yeni görev ekleme', 'Örnek veri yüklü', 'POST', '/tasks', { title: 'Servis fişine garanti notu ekle', assignee: 'Elif', priority: 'high', projectId: 1 }, 201,
      'Görev oluşur, id verilir, `status` varsayılan `todo`, kullanıcı adı küçük harfe çevrilir',
      (b) => { ids.task = b.data.id; ids.created = b.data.createdAt; return [b.data.status === 'todo' && b.data.assignee === 'elif', `id=${b.data.id}, status=${b.data.status}, assignee=${b.data.assignee}`]; }],
    ['Görevleri listeleme', '—', 'GET', '/tasks?limit=100', null, 200, 'Tüm görevler ve `meta.total` döner',
      (b) => [b.meta.total === 17, `${b.meta.total} görev (16 örnek + 1 yeni)`]],
    ['Görev detayı', 'A1 çalıştı', 'GET', () => `/tasks/${ids.task}`, null, 200, 'A1\'de eklenen görev döner',
      (b) => [b.data.id === ids.task, `id=${b.data.id}, title="${b.data.title}"`]],
    ['Görevi bütünüyle güncelleme (PUT)', 'A1 çalıştı', 'PUT', () => `/tasks/${ids.task}`, { title: 'Garanti notu ve QR', assignee: 'zeynep', status: 'in-progress' }, 200,
      'Gönderilen alanlar yazılır, gönderilmeyenler varsayılana döner (`priority` → `medium`, `projectId` → `null`), `createdAt` değişmez',
      (b) => [b.data.priority === 'medium' && b.data.projectId === null && b.data.assignee === 'zeynep' && b.data.createdAt === ids.created, `priority=${b.data.priority}, projectId=${b.data.projectId}, assignee=${b.data.assignee}, createdAt ${b.data.createdAt === ids.created ? 'aynı' : 'DEĞİŞTİ'}`]],
    ['Durum güncelleme (PATCH)', 'A4 çalıştı', 'PATCH', () => `/tasks/${ids.task}`, { status: 'completed' }, 200, 'Yalnızca `status` değişir, başlık aynı kalır',
      (b) => [b.data.status === 'completed' && b.data.title === 'Garanti notu ve QR', `status=${b.data.status}, title="${b.data.title}"`]],
    ['Görev silme', 'A1 çalıştı', 'DELETE', () => `/tasks/${ids.task}`, null, 200, '"Görev silindi" mesajı ve silinen kayıt döner',
      (b) => [b.message === 'Görev silindi', `"${b.message}"`]],
    ['Silinen görevi getirme', 'A6 çalıştı', 'GET', () => `/tasks/${ids.task}`, null, 404, 'Görev artık yoktur',
      (b) => [b.success === false, `"${b.message}"`]],
  ]],
  ['B. Doğrulama ve hata yönetimi', [
    ['Eksik ve hatalı alanlar', '—', 'POST', '/tasks', { title: 'ab', priority: 'acil', dueDate: '2026-02-30', renk: 'mavi' }, 400,
      'Her sorunlu alan ayrı listelenir: `assignee` (eksik), `dueDate` (takvimde yok), `priority`, `renk` (tanınmıyor), `title` (kısa)',
      (b) => [fields(b) === 'assignee, dueDate, priority, renk, title', `errors: ${fields(b)}`]],
    ['Boş PATCH gövdesi', '—', 'PATCH', '/tasks/1', {}, 400, 'En az bir alan gönderilmesi istenir',
      (b) => [b.errors?.[0]?.message.startsWith('Güncellenecek en az bir alan'), `"${b.errors?.[0]?.message.slice(0, 45)}…"`]],
    ['Bozuk JSON', '—', 'POST', '/tasks', '{"title": "eksik tırnak}', 400, 'Sunucu çökmez, anlaşılır mesaj döner',
      (b) => [b.success === false, `"${b.message}"`]],
    ['Geçersiz id', '—', 'GET', '/tasks/abc', null, 400, 'id\'nin pozitif tam sayı olması gerektiği söylenir',
      (b) => [/Geçersiz id/.test(b.message), `"${b.message}"`]],
    ['Olmayan görev', '—', 'GET', '/tasks/9999', null, 404, 'Kayıt bulunamadı', (b) => [b.success === false, `"${b.message}"`]],
    ['Geçersiz filtre değeri', '—', 'GET', '/tasks?status=bitti', null, 400, 'İzin verilen değerler listelenir',
      (b) => [/İzin verilenler/.test(b.message), `"${b.message}"`]],
    ['Olmayan endpoint', '—', 'GET', '/olmayan-adres', null, 404, 'Endpoint bulunamadı', (b) => [/Endpoint bulunamadı/.test(b.message), `"${b.message}"`]],
  ]],
  ['C. Filtreleme, arama, sayfalama, sıralama', [
    ['Duruma göre filtre', '—', 'GET', '/tasks?status=in-progress&limit=100', null, 200, 'Yalnızca `in-progress` görevler',
      (b) => [b.data.length > 0 && b.data.every((t) => t.status === 'in-progress'), `${b.data.length} görev, hepsi in-progress`]],
    ['Proje ve öncelik birlikte', '—', 'GET', '/tasks?projectId=1&priority=high&limit=100', null, 200, 'Proje 1\'in yüksek öncelikli görevleri',
      (b) => [b.data.length > 0 && b.data.every((t) => t.projectId === 1 && t.priority === 'high'), `${b.data.length} görev: ${b.data.map((t) => '#' + t.id).join(', ')}`]],
    ['Türkçe karakterli arama', '—', 'GET', '/tasks/search?keyword=İMZA', null, 200, '"imza" geçen görev bulunur (İ → i)',
      (b) => [b.data.some((t) => t.id === 4), b.data.map((t) => `#${t.id} "${t.title}"`).join(', ')]],
    ['Çalışana göre', '—', 'GET', '/tasks/assignee/zeynep?limit=100', null, 200, 'Yalnızca zeynep\'in görevleri',
      (b) => [b.data.length > 0 && b.data.every((t) => t.assignee === 'zeynep'), `${b.data.length} görev`]],
    ['Sayfalama', '—', 'GET', '/tasks?page=2&limit=5', null, 200, '2. sayfada 5 kayıt, `totalPages` = 4',
      (b) => [b.data.length === 5 && b.meta.totalPages === 4, `${b.data.length} kayıt, ilk id=${b.data[0].id}, totalPages=${b.meta.totalPages}`]],
    ['Önceliğe göre azalan sıralama', '—', 'GET', '/tasks?sort=-priority&limit=100', null, 200, 'Önce `high`, en sonda `low`',
      (b) => [b.data[0].priority === 'high' && b.data.at(-1).priority === 'low', `ilk=${b.data[0].priority}, son=${b.data.at(-1).priority}`]],
    ['Geçersiz sayfa boyutu', '—', 'GET', '/tasks?limit=500', null, 400, '`limit` 1–100 arası olmalı', (b) => [/limit/.test(b.message), `"${b.message}"`]],
  ]],
  ['D. Projeler', [
    ['Proje ekleme', '—', 'POST', '/projects', { name: 'Kırtasiye stok uygulaması', client: 'Selçuk Kırtasiye', owner: 'abdullah', startDate: '2026-12-16', dueDate: '2027-01-20' }, 201,
      'Proje oluşur, durum varsayılan `planning`',
      (b) => { ids.project = b.data.id; return [b.data.status === 'planning', `id=${b.data.id}, status=${b.data.status}`]; }],
    ['Projeye iki görev bağlama, birini tamamlama', 'D1 çalıştı; ardından projeye iki görev eklendi (biri `completed`)', 'GET', () => `/projects/${ids.project}`, null, 200, 'İlerleme %50 olarak hesaplanır',
      (b) => [b.data.totalTasks === 2 && b.data.progress === 50, `totalTasks=${b.data.totalTasks}, completedTasks=${b.data.completedTasks}, progress=%${b.data.progress}`],
      async (call) => {
        await call('POST', '/tasks', { title: 'Barkod okuyucu denemesi', assignee: 'mert', projectId: ids.project, status: 'completed' });
        await call('POST', '/tasks', { title: 'Stok ekranı tasarımı', assignee: 'elif', projectId: ids.project });
      }],
    ['Bitişi başlangıçtan önce olan proje', 'D1 çalıştı', 'PATCH', () => `/projects/${ids.project}`, { dueDate: '2026-12-01' }, 400, '`dueDate` hatası (kural K5)',
      (b) => [fields(b) === 'dueDate', `errors: ${fields(b)}`]],
    ['Olmayan sorumluyla proje', '—', 'POST', '/projects', { name: 'Deneme', client: 'Müşteri', owner: 'hayalet' }, 400, '`owner` hatası (K4)',
      (b) => [fields(b) === 'owner', `errors: ${fields(b)}`]],
    ['Görevi olan projeyi silme', 'D2 çalıştı', 'DELETE', () => `/projects/${ids.project}`, null, 409, 'Silinmez; kaç görev bağlı olduğu yazılır (K7)',
      (b) => [/2 görev var/.test(b.message), `"${b.message}"`]],
  ]],
  ['E. Çalışanlar ve ilişki kuralları', [
    ['Çalışan ekleme', '—', 'POST', '/members', { username: 'Selin', fullName: 'Selin Yıldız', role: 'designer', email: 'Selin@Meridyen.example' }, 201,
      'Kullanıcı adı ve e-posta küçük harfe çevrilir, `active` = true',
      (b) => { ids.member = b.data.id; return [b.data.username === 'selin' && b.data.email === 'selin@meridyen.example' && b.data.active, `username=${b.data.username}, email=${b.data.email}, active=${b.data.active}`]; }],
    ['Aynı kullanıcı adı', 'E1 çalıştı', 'POST', '/members', { username: 'selin', fullName: 'Selin Kaya', role: 'tester', email: 'kaya@meridyen.example' }, 409, 'Çakışma (K6)',
      (b) => [fields(b) === 'username', `errors: ${fields(b)}`]],
    ['Olmayan çalışan ve proje ile görev', '—', 'POST', '/tasks', { title: 'Sahipsiz görev', assignee: 'hayalet', projectId: 999 }, 400, 'İki alan da reddedilir (K1, K3)',
      (b) => [fields(b) === 'assignee, projectId', `errors: ${fields(b)}`]],
    ['Kullanıcı adı değişince görevler taşınır', 'E1 çalıştı; Selin\'e bir görev atandı, ardından `PATCH { "username": "selin.y" }`', 'GET', '/tasks/assignee/selin.y', null, 200, 'Selin\'in görevi yeni kullanıcı adıyla listelenir (K9)',
      (b) => [b.data.length === 1, `${b.data.length} görev: "${b.data[0]?.title}"`],
      async (call) => {
        await call('POST', '/tasks', { title: 'Logo revizyonu', assignee: 'selin', priority: 'high' });
        await call('PATCH', `/members/${ids.member}`, { username: 'selin.y' });
      }],
    ['Görevi olan çalışanı silme', 'E4 çalıştı', 'DELETE', () => `/members/${ids.member}`, null, 409, 'Silinmez, pasif yapma önerilir (K8)',
      (b) => [/pasif yapın/.test(b.message), `"${b.message}"`]],
    ['Pasif çalışana görev atama', '`PATCH /members/:id { "active": false }` ile Selin pasif yapıldı', 'POST', '/tasks', { title: 'Yeni ikon seti', assignee: 'selin.y' }, 400, '"artık aktif değil" (K2)',
      (b) => [/aktif değil/.test(b.errors?.[0]?.message), `"${b.errors?.[0]?.message}"`],
      async (call) => { await call('PATCH', `/members/${ids.member}`, { active: false }); }],
    ['Çalışanın iş yükü', '—', 'GET', '/members/3', null, 200, 'Açık ve tamamlanan görev sayıları hesaplanır',
      (b) => [typeof b.data.openTasks === 'number', `${b.data.fullName}: openTasks=${b.data.openTasks}, completedTasks=${b.data.completedTasks}, highPriorityOpen=${b.data.highPriorityOpen}`]],
  ]],
  ['F. Raporlar', [
    ['Tamamlanan görev sayısı', '—', 'GET', '/reports/completed', null, 200, 'Sayı ve görev listesi', (b) => [typeof b.data.completed === 'number', `completed=${b.data.completed}`]],
    ['Bekleyen görev sayısı', '—', 'GET', '/reports/pending', null, 200, 'Durum kırılımıyla bekleyenler',
      (b) => [b.data.pending === Object.values(b.data.byStatus).reduce((a, c) => a + c, 0), `pending=${b.data.pending}, byStatus=${JSON.stringify(b.data.byStatus)}`]],
    ['Genel özet tutarlılığı', '—', 'GET', '/reports/summary', null, 200, 'tamamlanan + bekleyen = toplam',
      (b) => [b.data.completed + b.data.pending === b.data.total, `${b.data.completed} + ${b.data.pending} = ${b.data.total}, completionRate=%${b.data.completionRate}`]],
    ['Ekip iş yükü sıralaması', '—', 'GET', '/reports/workload', null, 200, 'Aktif çalışanlar en yoğundan en aza; pasifler listede yok',
      (b) => {
        const c = b.data.map((m) => m.openTasks);
        const sorted = c.every((v, i) => i === 0 || c[i - 1] >= v);
        return [sorted && !b.data.some((m) => m.username === 'burak' || m.username === 'selin.y'), b.data.map((m) => `${m.username} ${m.openTasks}`).join(' · ')];
      }],
  ]],
];

(async () => {
  const { call, stop } = await startTemp();
  let md = '';
  let total = 0;
  let passed = 0;
  const summary = [];
  for (const [gname, list] of groups) {
    const letter = gname[0];
    let gpass = 0;
    md += `## ${gname}\n\n| Kod | Senaryo | Ön koşul | İstek | Beklenen | Gerçek sonuç | Durum |\n|---|---|---|---|---|---|---|\n`;
    let i = 0;
    for (const [title, pre, method, urlOf, body, expectCode, expectText, check, setup] of list) {
      if (setup) await setup(call);
      const url = typeof urlOf === 'function' ? urlOf() : urlOf;
      const r = await call(method, url, body ?? undefined);
      let ok = false;
      let actual = '';
      try {
        [ok, actual] = check(r.body);
      } catch (e) {
        actual = `kontrol hatası: ${e.message}`;
      }
      ok = ok && r.status === expectCode;
      total++;
      if (ok) { passed++; gpass++; }
      const req = `\`${method} ${url}\`` + (body ? `<br><sub>${typeof body === 'string' ? body : JSON.stringify(body)}</sub>` : '');
      const cell = (s) => String(s).replace(/\|/g, '\\|');
      md += `| TS-${letter}${++i} | ${title} | ${pre} | ${cell(req)} | **${expectCode}** · ${cell(expectText)} | **${r.status}** · ${cell(actual)} | ${ok ? '✅ Geçti' : '❌ Kaldı'} |\n`;
    }
    summary.push(`| ${gname} | ${list.length} | ${gpass} |`);
    md += '\n';
  }
  stop();

  const now = new Date();
  const date = now.toLocaleString('tr-TR', { timeZone: 'Europe/Istanbul', dateStyle: 'long', timeStyle: 'short' });
  const head = `# TaskFlow · Test Senaryoları

Bu belge yönergedeki *İsteğe Bağlı 04 · Test Dokümantasyonu* maddesini karşılar: Postman ekran görüntülerine ek olarak yazılı test senaryoları.

**Nasıl üretildi?** Tablolardaki ${total} senaryo \`node tools/build-test-doc.js\` komutuyla, örnek verinin geçici bir kopyası üzerinde **gerçekten çalıştırıldı**. "Gerçek sonuç" sütunu sunucunun o anda döndürdüğü değerdir; elle yazılmadı. Senaryolar sırayla çalışır: bazıları bir öncekinin oluşturduğu kaydı kullanır ("Ön koşul" sütunu).

**Son çalıştırma:** ${date} · **Sonuç: ${passed} / ${total} geçti**

| Grup | Senaryo | Geçen |
|---|---|---|
${summary.join('\n')}

Aynı davranışlar iki yerde daha otomatik denetlenir:

- \`npm test\`: \`test/api.test.js\` içindeki 14 uçtan uca test (node:test)
- \`npx newman run postman/TaskFlow.postman_collection.json\`: Postman koleksiyonu, 39 istek ve 89 kontrol

İş kurallarının (K1–K9) açıklaması: [Veri-Modeli.md](Veri-Modeli.md#3-iş-kuralları).

`;
  fs.writeFileSync(path.join(__dirname, '..', 'docs', 'Test-Senaryolari.md'), head + md.trimEnd() + '\n');
  console.log(`docs/Test-Senaryolari.md: ${passed}/${total} geçti`);
  if (passed !== total) process.exitCode = 1;
})();
