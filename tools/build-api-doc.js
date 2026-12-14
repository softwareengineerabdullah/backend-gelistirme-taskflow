const fs = require('node:fs');
const path = require('node:path');
const { startTemp } = require('./harness');

const steps = [
  ['## Görevler (/tasks)'],
  ['Görev ekle', 'POST', '/tasks', { title: 'Servis fişine garanti notu ekle', description: 'Fişin altına 3 aylık işçilik garantisi metni eklenecek.', priority: 'high', assignee: 'elif', projectId: 1, category: 'design', dueDate: '2026-12-10' },
    'Zorunlu alanlar `title` ve `assignee`. `assignee` ekipte kayıtlı ve aktif bir çalışan, `projectId` var olan bir proje olmalıdır. Gönderilmeyen alanlar varsayılan değeri alır. Yanıtta `Location` başlığı yeni kaydın adresini verir.'],
  ['Görevleri listele (sayfalı)', 'GET', '/tasks?page=1&limit=2', null, 'Filtre: `status`, `priority`, `category`, `assignee`, `projectId`. Sayfalama: `page`, `limit` (en fazla 100). Sıralama: `sort` (başına `-` konursa azalan), `order`.'],
  ['Görev detayı', 'GET', '/tasks/17'],
  ['Görevi bütünüyle güncelle', 'PUT', '/tasks/17', { title: 'Servis fişine garanti notu ve QR ekle', description: 'Garanti metni ve müşteri takip QR kodu.', status: 'in-progress', priority: 'high', assignee: 'zeynep', projectId: 1, category: 'development', dueDate: '2026-12-11' },
    'PUT kaydın tamamını değiştirir: gövdede olmayan alanlar varsayılana döner.'],
  ['Kısmi güncelleme', 'PATCH', '/tasks/17', { status: 'review' }, 'PATCH yalnızca gönderilen alanları değiştirir.'],
  ['Görev sil', 'DELETE', '/tasks/17'],
  ['Duruma göre filtre', 'GET', '/tasks?status=in-progress'],
  ['Proje ve önceliğe göre, teslim tarihine göre sıralı', 'GET', '/tasks?projectId=1&priority=high&sort=dueDate'],
  ['Arama', 'GET', '/tasks/search?keyword=QR', null, 'Başlık ve açıklamada arar. Türkçe büyük/küçük harf duyarsızdır (`İMZA` → `imza`).'],
  ['Çalışana göre', 'GET', '/tasks/assignee/mert'],

  ['## Projeler (/projects)'],
  ['Proje ekle', 'POST', '/projects', { name: 'Kırtasiye stok uygulaması', client: 'Selçuk Kırtasiye', description: 'Barkodla stok sayımı ve kritik stok uyarısı.', owner: 'abdullah', startDate: '2026-12-16', dueDate: '2027-01-20' },
    'Zorunlu alanlar `name`, `client`, `owner`. `owner` ekipte kayıtlı olmalı, `dueDate` `startDate`ten önce olamaz.'],
  ['Projeleri listele', 'GET', '/projects?status=active', null, 'Her projeyle birlikte görevlerinden hesaplanan `totalTasks`, `completedTasks`, `progress` (%) ve `overdueTasks` döner. Filtre: `status`, `client`, `q` (metin araması).'],
  ['Proje detayı', 'GET', '/projects/1'],
  ['Projenin görevleri', 'GET', '/projects/2/tasks?sort=-priority'],
  ['Proje durumunu güncelle', 'PATCH', '/projects/5', { status: 'active' }],
  ['Görevi olan projeyi silmeye çalış', 'DELETE', '/projects/1', null, 'Görevleri olan bir proje silinemez (409). Böylece görevler sahipsiz kalmaz.'],
  ['Proje sil', 'DELETE', '/projects/5'],

  ['## Çalışanlar (/members)'],
  ['Çalışan ekle', 'POST', '/members', { username: 'Selin', fullName: 'Selin Yıldız', role: 'designer', email: 'selin@meridyen.example' },
    'Zorunlu alanlar `username`, `fullName`, `role`, `email`. Kullanıcı adı ve e-posta küçük harfe çevrilir ve ekip içinde benzersiz olmalıdır.'],
  ['Aynı kullanıcı adıyla ekle', 'POST', '/members', { username: 'selin', fullName: 'Selin Kaya', role: 'tester', email: 'selin.kaya@meridyen.example' }],
  ['Çalışanları listele', 'GET', '/members?role=developer', null, 'Her çalışanla birlikte iş yükü döner: `openTasks`, `completedTasks`, `highPriorityOpen`, `overdueTasks`. Filtre: `role`, `active`.'],
  ['Çalışanın görevleri', 'GET', '/members/3/tasks'],
  ['Çalışanı pasif yap', 'PATCH', '/members/7', { active: false }, 'Ayrılan bir çalışan silinmez, pasif yapılır. Pasif çalışana yeni görev atanamaz.'],
  ['Pasif çalışana görev ata', 'POST', '/tasks', { title: 'Yeni ikon seti', assignee: 'selin' }],
  ['Görevi olan çalışanı silmeye çalış', 'DELETE', '/members/2'],
  ['Çalışan sil', 'DELETE', '/members/7'],

  ['## Raporlar (/reports)'],
  ['Tamamlanan görevler', 'GET', '/reports/completed'],
  ['Bekleyen görevler', 'GET', '/reports/pending'],
  ['Genel sistem özeti', 'GET', '/reports/summary'],
  ['Ekip iş yükü', 'GET', '/reports/workload', null, 'Aktif çalışanlar, açık görev sayısına göre en yoğundan en aza sıralanır. `nextDue`, çalışanın en yakın teslim tarihidir.'],

  ['## Hata yanıtları'],
  ['Doğrulama hatası', 'POST', '/tasks', { title: 'ab', priority: 'acil', dueDate: '2026-02-30' }],
  ['Olmayan çalışan ve proje', 'POST', '/tasks', { title: 'Sahipsiz görev', assignee: 'hayalet', projectId: 999 }],
  ['Geçersiz id', 'GET', '/tasks/abc'],
  ['Kayıt yok', 'GET', '/tasks/9999'],
  ['Geçersiz filtre', 'GET', '/tasks?status=bitti'],
  ['Bozuk JSON', 'POST', '/tasks', '{"title": "eksik tırnak}'],
  ['Olmayan endpoint', 'GET', '/olmayan-adres'],
];

function shorten(j) {
  if (Array.isArray(j.data) && j.data.length > 2) {
    const n = j.data.length;
    j.data = [...j.data.slice(0, 2), `… (${n - 2} kayıt daha)`];
  }
  if (j.data && Array.isArray(j.data.tasks) && j.data.tasks.length > 2) {
    const n = j.data.tasks.length;
    j.data.tasks = [...j.data.tasks.slice(0, 2), `… (${n - 2} kayıt daha)`];
  }
  if (j.data && j.data.overdue && Array.isArray(j.data.overdue) && j.data.overdue.length > 2) j.data.overdue = j.data.overdue.slice(0, 2);
  if (j.data && j.data.generatedAt) j.data.generatedAt = '…';
  return j;
}

(async () => {
  const { call, stop } = await startTemp();
  const toc = [];
  let body = '';
  let n = 0;
  for (const [name, method, url, payload, note] of steps) {
    if (!method) {
      body += `${name}\n\n`;
      toc.push(`- [${name.slice(3)}](#${name.slice(3).toLocaleLowerCase('tr').replace(/[^\p{L}\p{N} -]/gu, '').trim().replace(/ /g, '-')})`);
      continue;
    }
    const r = await call(method, url, payload ?? undefined);
    body += `### ${++n}. ${name}\n\n\`${method} ${url}\` → **${r.status}**\n\n`;
    if (note) body += `${note}\n\n`;
    if (r.raw) body += 'İstek gövdesi:\n\n```json\n' + r.raw + '\n```\n\n';
    body += 'Yanıt:\n\n```json\n' + JSON.stringify(shorten(r.body), null, 2) + '\n```\n\n';
  }
  stop();

  const head = `# TaskFlow API · Endpoint Dokümantasyonu

Bu belgedeki ${n} örneğin hepsi çalışan uygulamaya gönderilmiş gerçek isteklerdir; yanıtlar elle yazılmadı. Belge \`node tools/build-api-doc.js\` komutuyla, örnek verinin (\`src/data/seed.json\`) geçici bir kopyası üzerinde yeniden üretilir. İstekler yukarıdan aşağıya sırayla gönderildi; uzun listeler kısaltıldı.

Taban adres: \`http://localhost:3000\` · Veri modeli: [Veri-Modeli.md](Veri-Modeli.md) · Adım adım entegrasyon: [Kullanim-Kilavuzu.md](Kullanim-Kilavuzu.md)

**Ortak yanıt biçimi.** Başarılı yanıtlar \`{ "success": true, "data": … }\`, listeler ek olarak \`count\` ve \`meta\` (toplam, sayfa, sıralama) döner. Her hata aynı biçimdedir: \`{ "success": false, "message": "…", "errors": [ { "field": "…", "message": "…" } ] }\`.

| Kod | Anlamı |
|---|---|
| 200 | Başarılı okuma, güncelleme veya silme |
| 201 | Kayıt oluşturuldu (\`Location\` başlığıyla) |
| 400 | Doğrulama hatası, geçersiz id veya filtre, bozuk JSON, olmayan/pasif çalışan |
| 404 | Kayıt ya da endpoint yok |
| 409 | Çakışma: aynı kullanıcı adı/e-posta, ya da bağlı kaydı olan proje/çalışanı silme |
| 500 | Beklenmeyen sunucu hatası |

**İçindekiler**

${toc.join('\n')}

`;
  fs.writeFileSync(path.join(__dirname, '..', 'docs', 'API.md'), head + body.trimEnd() + '\n');
  console.log(`docs/API.md yazıldı: ${n} istek`);
})();
