# TaskFlow · Kullanım Kılavuzu

Bu kılavuz, TaskFlow API'yi bir uygulamaya (web paneli, mobil uygulama, betik) bağlamak isteyen geliştirici içindir. Yönergedeki *İsteğe Bağlı 04 · Kullanım Kılavuzu* maddesini karşılar.

Gerçek bir iş akışını baştan sona izler: yeni bir çalışan ekibe katılır, bir müşteri projesi açılır, işler atanır, ilerler ve raporlanır. Her adımda hem `curl` komutu hem de JavaScript (`fetch`) karşılığı vardır.

> Endpoint'lerin tam listesi ve gerçek yanıt örnekleri için: [API.md](API.md) · Alanlar ve kurallar için: [Veri-Modeli.md](Veri-Modeli.md)

---

## Adım 0 · Sunucuyu çalıştırın

```bash
git clone https://github.com/softwareengineerabdullah/backend-gelistirme-taskflow.git
cd backend-gelistirme-taskflow
npm install
npm start
```

Sunucu `http://localhost:3000` adresinde açılır.

Bağlantıyı doğrulayın:

```bash
curl http://localhost:3000/health
```

Beklenen yanıt: `{"success":true,"status":"ok","uptime":3}`

API, tarayıcıdan çağrılabilmesi için her kaynağa CORS izni verir. Bir web arayüzü başka bir porttan (ör. `localhost:5173`) doğrudan istek atabilir.

## Adım 1 · İstek yardımcısını yazın

Bütün yanıtlar aynı biçimdedir: başarıda `success: true`, hatada `success: false` ile `message` ve (varsa) alan bazlı `errors`. Bu yüzden istemcide tek bir yardımcı fonksiyon yeterlidir:

```js
const API = 'http://localhost:3000';

async function api(method, path, body) {
  const res = await fetch(API + path, {
    method,
    headers: body ? { 'Content-Type': 'application/json' } : {},
    body: body ? JSON.stringify(body) : undefined,
  });
  const json = await res.json();
  if (!json.success) {
    const err = new Error(json.message);
    err.status = res.status;
    err.errors = json.errors || [];
    throw err;
  }
  return json;
}
```

## Adım 2 · Ekibi tanıyın, yeni çalışanı ekleyin

Görevler kullanıcı adıyla atanır. Önce ekipte kim var, bakın:

```bash
curl "http://localhost:3000/members?active=true"
```

Yeni bir tasarımcı ekleyin. Kullanıcı adı ve e-posta küçük harfe çevrilir ve benzersiz olmalıdır:

```bash
curl -X POST http://localhost:3000/members \
  -H "Content-Type: application/json" \
  -d '{"username":"selin","fullName":"Selin Yıldız","role":"designer","email":"selin@meridyen.example"}'
```

```js
const { data: selin } = await api('POST', '/members', {
  username: 'selin', fullName: 'Selin Yıldız', role: 'designer', email: 'selin@meridyen.example',
});
```

`role` değerleri: `manager`, `designer`, `developer`, `tester`, `marketing`.

## Adım 3 · Müşteri projesini açın

```bash
curl -X POST http://localhost:3000/projects \
  -H "Content-Type: application/json" \
  -d '{"name":"Kırtasiye stok uygulaması","client":"Selçuk Kırtasiye","owner":"abdullah","startDate":"2026-12-16","dueDate":"2027-01-20"}'
```

```js
const { data: project } = await api('POST', '/projects', {
  name: 'Kırtasiye stok uygulaması', client: 'Selçuk Kırtasiye', owner: 'abdullah',
  startDate: '2026-12-16', dueDate: '2027-01-20',
});
```

Dönen `project.id`, görevleri bu projeye bağlamak için kullanılır.

Yeni proje `planning` durumunda başlar. İşe başlanınca:

```js
await api('PATCH', `/projects/${project.id}`, { status: 'active' });
```

## Adım 4 · Görevleri oluşturup atayın

```bash
curl -X POST http://localhost:3000/tasks \
  -H "Content-Type: application/json" \
  -d '{"title":"Stok ekranı tasarımı","assignee":"selin","projectId":5,"priority":"high","category":"design","dueDate":"2026-12-20"}'
```

```js
const { data: task } = await api('POST', '/tasks', {
  title: 'Stok ekranı tasarımı', assignee: 'selin', projectId: project.id,
  priority: 'high', category: 'design', dueDate: '2026-12-20',
});
```

Zorunlu alanlar yalnızca `title` ve `assignee`. Diğerleri varsayılan değer alır (`status: todo`, `priority: medium`, `category: general`).

## Adım 5 · Görevin durumunu ilerletin

Durum akışı: `todo` → `in-progress` → `review` → `completed`. Yalnızca değişen alanı göndermek için **PATCH** kullanın:

```js
await api('PATCH', `/tasks/${task.id}`, { status: 'in-progress' });
await api('PATCH', `/tasks/${task.id}`, { status: 'review' });
await api('PATCH', `/tasks/${task.id}`, { status: 'completed' });
```

> **PUT ile PATCH farkı:** PUT kaydın tamamını değiştirir; gövdede göndermediğiniz alanlar varsayılana döner (ör. `projectId` boşalır). Bir formun tamamını kaydederken PUT, tek bir alanı değiştirirken PATCH kullanın.

## Adım 6 · İlerlemeyi ve iş yükünü okuyun

Projenin ilerlemesi (`totalTasks`, `completedTasks`, `progress`, `overdueTasks`), teslim tarihine göre görevleri ve bir çalışanın üzerindeki işler:

```js
const { data: p } = await api('GET', `/projects/${project.id}`);
console.log(`${p.name}: %${p.progress}`);

const { data: tasks } = await api('GET', `/projects/${project.id}/tasks?sort=dueDate`);

const { data: selinTasks } = await api('GET', '/tasks/assignee/selin');
```

Liste uçlarında kullanabileceğiniz parametreler:

| Parametre | Örnek | Not |
|---|---|---|
| Filtre | `?status=in-progress&priority=high&projectId=1` | Birlikte kullanılabilir |
| Arama | `/tasks/search?keyword=QR` | Başlık ve açıklamada; Türkçe harf duyarsız |
| Sayfalama | `?page=2&limit=5` | `limit` en fazla 100; yanıtta `meta.totalPages` |
| Sıralama | `?sort=-createdAt` · `?sort=dueDate&order=desc` | Başına `-` konursa azalan |

## Adım 7 · Raporları alın

| Uç | Ne verir? | Nerede işe yarar? |
|---|---|---|
| `GET /reports/summary` | Toplam, tamamlanan, bekleyen, tamamlanma oranı, gecikenler, durum/öncelik/kategori/kişi kırılımları, proje ve ekip sayıları | Yönetici panosunun üst kısmı |
| `GET /reports/workload` | Aktif çalışanlar, en yoğundan en aza: açık görev, yüksek öncelikli, geciken, en yakın teslim | Yeni işi kime vereceğine karar verirken |
| `GET /reports/pending` | Bekleyen görevler, durum kırılımıyla | Günlük toplantı |
| `GET /reports/completed` | Tamamlanan görevler | Haftalık özet |

```js
const { data: s } = await api('GET', '/reports/summary');
console.log(`Tamamlanma: %${s.completionRate} · Geciken: ${s.overdue.length}`);
```

## Adım 8 · Bir çalışan ayrıldığında

Görevi veya projesi olan bir çalışan **silinemez** (409). Silmek iş geçmişini bozar. Bunun yerine pasif yapın:

```js
await api('PATCH', `/members/${selin.id}`, { active: false });
```

Pasif çalışana yeni görev atanamaz, iş yükü raporunda görünmez, ama tamamladığı görevler onun adıyla kalır. Açık görevlerini başkasına devretmek için:

```js
const { data: open } = await api('GET', '/tasks?assignee=selin&status=todo&limit=100');
for (const t of open) await api('PATCH', `/tasks/${t.id}`, { assignee: 'elif' });
```

## Hataları yakalamak

```js
try {
  await api('POST', '/tasks', { title: 'ab', assignee: 'hayalet' });
} catch (e) {
  console.log(e.status);
  console.log(e.errors);
}
```

Çıktı: `400` ve `[{ field: 'title', message: 'title 3-100 karakter arası bir metin olmalı' }]`.

Denetim iki aşamalıdır. Önce alanların **biçimi** denetlenir (uzunluk, izin verilen değerler, tarih). Biçim doğruysa **ilişkiler** denetlenir (çalışan ekipte var mı, aktif mi, proje var mı). Yukarıdaki örnekte başlık kısa olduğu için `hayalet` kullanıcısı henüz sorgulanmaz. Başlık düzeltilince ikinci istekte `assignee` hatası döner.

| Durum | Ne zaman? | Ne yapmalı? |
|---|---|---|
| 400 | Eksik/hatalı alan, geçersiz id veya filtre, bozuk JSON, olmayan ya da pasif çalışan | `errors[].field` ile ilgili form alanını işaretleyin |
| 404 | Kayıt ya da adres yok | Listeyi yenileyin; kayıt başka biri tarafından silinmiş olabilir |
| 409 | Aynı kullanıcı adı/e-posta, ya da bağlı kaydı olan proje/çalışanı silme | `message` ne yapılması gerektiğini söyler |
| 500 | Beklenmeyen sunucu hatası | Sunucu konsolundaki ve `logs/requests.log` dosyasındaki kaydı inceleyin |

## Sık karşılaşılan durumlar

| Belirti | Neden | Çözüm |
|---|---|---|
| `"İstek gövdesi JSON nesnesi olmalı"` | `Content-Type: application/json` başlığı eksik | Başlığı ekleyin |
| `"renk alanı tanınmıyor"` | Modelde olmayan bir alan gönderildi | Alan adlarını [Veri-Modeli.md](Veri-Modeli.md) ile karşılaştırın |
| `dueDate` reddediliyor | Tarih `GG.AA.YYYY` biçiminde ya da takvimde yok | `YYYY-AA-GG` kullanın (`2026-12-20`) |
| PUT sonrası `projectId` boşaldı | PUT kaydın tamamını değiştirir | Tek alan için PATCH kullanın |
| Örnek veriye dönmek istiyorum | | `npm run seed` |
| `EADDRINUSE: 3000` | Port dolu | `PORT=4000 npm start` |
