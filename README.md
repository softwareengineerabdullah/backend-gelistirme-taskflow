# TaskFlow API

**Görev ve Proje Yönetim Sistemi API'si**: Node.js ile Backend Programlama bitirme projesi
Software Persona Mesleki Gelişim Programı · Backend Geliştirme Eğitimi · Abdullah Tolak

Yönergedeki senaryo: *"Bir yazılım şirketi, ekip içerisindeki görevleri, projeleri ve çalışanların sorumluluklarını takip etmek istemektedir."* TaskFlow bu senaryoyu bire bir uygular. Örnek şirket hayali **Meridyen Yazılım**: 6 kişilik ekip, müşterilere yapılan 4 proje, 16 görev.

API görevleri oluşturur, çalışanlara atar, durumlarını ve önceliklerini takip eder, projelere bağlar, filtreler ve raporlar. Tamamı Express.js ile yazıldı; veritabanı yerine kalıcı bir JSON dosyası kullanılıyor.

| Belge | Yol |
|---|---|
| Proje Tanıtım Dokümanı | [`docs/Proje-Tanitim-Dokumani.pdf`](docs/Proje-Tanitim-Dokumani.pdf) |
| Kurulum Notu (README, PDF) | [`docs/Kurulum-Notu-README.pdf`](docs/Kurulum-Notu-README.pdf) |
| Postman koleksiyonu | [`postman/TaskFlow.postman_collection.json`](postman/TaskFlow.postman_collection.json) |
| Postman test ekran görüntüleri | [`screenshots/`](screenshots/) |
| Veri modeli tasarımı | [`docs/Veri-Modeli.md`](docs/Veri-Modeli.md) |
| API dokümantasyonu (36 gerçek istek/yanıt) | [`docs/API.md`](docs/API.md) |
| Test senaryoları (37 senaryo, yazılı) | [`docs/Test-Senaryolari.md`](docs/Test-Senaryolari.md) |
| Kullanım kılavuzu (entegrasyon rehberi) | [`docs/Kullanim-Kilavuzu.md`](docs/Kullanim-Kilavuzu.md) |

---

## Kurulum ve çalıştırma

**Gereksinim:** Node.js 18 veya üzeri (Node 24 ile geliştirildi).

```bash
git clone https://github.com/softwareengineerabdullah/backend-gelistirme-taskflow.git
cd backend-gelistirme-taskflow
npm install
npm start
```

`npm install` yalnızca Express'i kurar. Sunucu `http://localhost:3000` adresinde açılır.

| Komut | Ne yapar? |
|---|---|
| `npm start` | Sunucuyu başlatır |
| `npm run dev` | Dosya değiştikçe sunucuyu yeniden başlatır (`node --watch`) |
| `npm run seed` | Veriyi örnek veriye (6 çalışan, 4 proje, 16 görev) döndürür |
| `npm test` | 14 otomatik uçtan uca testi çalıştırır (geçici veriyle; asıl veri bozulmaz) |

Port değiştirmek için: `PORT=4000 npm start`

İlk çalıştırmada `src/data/db.json` dosyası `seed.json` içindeki örnek veriden otomatik oluşur. Bütün değişiklikler bu dosyaya yazılır, böylece sunucu kapanıp açılsa da veriler kaybolmaz.

## Postman ile test

1. Sunucuyu `npm start` ile başlatın.
2. Postman'de **Import** → `postman/TaskFlow.postman_collection.json`.
3. Koleksiyonda **Run collection** → **Run TaskFlow API**.

Koleksiyonda 6 klasörde 39 istek ve 89 otomatik kontrol var. "Görev Ekle" isteği oluşturduğu görevin id'sini `{{taskId}}` değişkenine kaydeder; sonraki detay, güncelleme ve silme istekleri bu id'yi kullanır. Bu yüzden istekleri sırayla çalıştırın. Koleksiyon kendi oluşturduğu kayıtları sonunda siler, yani arka arkaya çalıştırılabilir.

Postman açmadan komut satırından: `npx newman run postman/TaskFlow.postman_collection.json`

### Test ekran görüntüleri

**Koleksiyon çalıştırma özeti:** 39 istek, 89 kontrolün 89'u geçti.

![Collection Runner özeti](screenshots/09-collection-run-ozeti.png)

| # | İstek | Sonuç | Görüntü |
|---|---|---|---|
| 1 | `POST /tasks`: görev ekle | `201 Created` | [01-gorev-ekle.png](screenshots/01-gorev-ekle.png) |
| 2 | `GET /tasks`: listele | `200 OK` | [02-gorevleri-listele.png](screenshots/02-gorevleri-listele.png) |
| 3 | `GET /tasks/:id`: detay | `200 OK` | [03-gorev-detayi.png](screenshots/03-gorev-detayi.png) |
| 4 | `PUT /tasks/:id`: güncelle | `200 OK` | [04-gorev-guncelle-put.png](screenshots/04-gorev-guncelle-put.png) |
| 5 | `PATCH /tasks/:id`: durum güncelle | `200 OK` | [05-durum-guncelle-patch.png](screenshots/05-durum-guncelle-patch.png) |
| 6 | `DELETE /tasks/:id`: sil | `200 OK` | [06-gorev-sil.png](screenshots/06-gorev-sil.png) |
| 7 | Silinen görevi getir | `404 Not Found` | [07-silinen-gorev-404.png](screenshots/07-silinen-gorev-404.png) |
| 8 | Hatalı gövdeyle ekleme (validation) | `400 Bad Request` | [08-dogrulama-hatasi-400.png](screenshots/08-dogrulama-hatasi-400.png) |
| 9 | Logger: konsol ve `logs/requests.log` | | [10-logger-konsol-ve-dosya.png](screenshots/10-logger-konsol-ve-dosya.png) |
| 10 | `GET /projects`: projeler ve ilerleme yüzdesi | `200 OK` | [11-projeler-ilerleme.png](screenshots/11-projeler-ilerleme.png) |
| 11 | Görevi olan çalışanı silme (iş kuralı) | `409 Conflict` | [12-iliski-kurali-409.png](screenshots/12-iliski-kurali-409.png) |

---

## Endpoint'ler

### Görevler

| Method | Endpoint | Açıklama |
|---|---|---|
| `POST` | `/tasks` | Görev ekle |
| `GET` | `/tasks` | Görevleri listele (filtre, sayfalama, sıralama) |
| `GET` | `/tasks/:id` | Görev detayı |
| `PUT` | `/tasks/:id` | Görevi bütünüyle güncelle |
| `PATCH` | `/tasks/:id` | Yalnızca gönderilen alanları güncelle |
| `DELETE` | `/tasks/:id` | Görev sil |
| `GET` | `/tasks/search?keyword=QR` | Başlık ve açıklamada ara |
| `GET` | `/tasks/assignee/:name` | Bir çalışanın görevleri |

### Projeler ve çalışanlar

| Method | Endpoint | Açıklama |
|---|---|---|
| `GET` `POST` | `/projects` | Listele (ilerleme yüzdesiyle) · ekle |
| `GET` `PUT` `PATCH` `DELETE` | `/projects/:id` | Detay · güncelle · sil (görevi olan proje silinemez → `409`) |
| `GET` | `/projects/:id/tasks` | Projenin görevleri |
| `GET` `POST` | `/members` | Listele (iş yüküyle) · ekle |
| `GET` `PUT` `PATCH` `DELETE` | `/members/:id` | Detay · güncelle · sil (görevi olan çalışan silinemez → `409`) |
| `GET` | `/members/:id/tasks` | Çalışanın görevleri |

### Raporlar ve sistem

| Method | Endpoint | Açıklama |
|---|---|---|
| `GET` | `/reports/completed` | Tamamlanan görevler |
| `GET` | `/reports/pending` | Bekleyen görevler (durum, yüksek öncelik ve geciken kırılımıyla) |
| `GET` | `/reports/summary` | Genel sistem özeti (görev, proje, ekip) |
| `GET` | `/reports/workload` | Ekip iş yükü, en yoğundan en aza |
| `GET` | `/` · `/health` | API bilgisi · sağlık kontrolü |

**Liste parametreleri:** `status`, `priority`, `category`, `assignee`, `projectId`, `page` (varsayılan 1), `limit` (varsayılan 10, en fazla 100), `sort` (başına `-` konursa azalan), `order` (`asc`/`desc`).

```
GET /tasks?status=in-progress
GET /tasks?projectId=1&priority=high&sort=dueDate
GET /tasks?page=2&limit=5
GET /tasks?sort=-createdAt
```

### Görev modeli

| Alan | Tip | Kural |
|---|---|---|
| `title` | metin | **Zorunlu**, 3–100 karakter |
| `description` | metin | En fazla 500 karakter |
| `status` | metin | `todo` · `in-progress` · `review` · `completed` (varsayılan `todo`) |
| `priority` | metin | `low` · `medium` · `high` (varsayılan `medium`) |
| `assignee` | metin | **Zorunlu**, ekipte kayıtlı ve aktif bir çalışanın kullanıcı adı |
| `projectId` | sayı | Var olan bir proje ya da `null` |
| `category` | metin | `design` · `development` · `testing` · `content` · `general` |
| `dueDate` | tarih | `YYYY-AA-GG` veya `null` |

Proje ve çalışan modelleri, ilişki şeması ve dokuz iş kuralı: [`docs/Veri-Modeli.md`](docs/Veri-Modeli.md).

### Yanıt biçimi

Başarılı:

```json
{ "success": true, "message": "Görev oluşturuldu", "data": { "id": 17, "title": "...", ... } }
```

Liste:

```json
{ "success": true, "count": 5, "meta": { "total": 16, "page": 2, "limit": 5, "totalPages": 4, "sort": "id", "order": "asc" }, "data": [ ... ] }
```

Hata (her hata aynı biçimde döner):

```json
{ "success": false, "message": "Doğrulama hatası",
  "errors": [ { "field": "assignee", "message": "\"hayalet\" adında bir ekip üyesi yok (bkz. GET /members)" } ] }
```

| Kod | Ne zaman? |
|---|---|
| `200` | Başarılı okuma, güncelleme veya silme |
| `201` | Kayıt oluşturuldu (`Location` başlığıyla) |
| `400` | Doğrulama hatası, geçersiz id veya filtre, bozuk JSON, olmayan/pasif çalışan |
| `404` | Kayıt ya da endpoint bulunamadı |
| `409` | Aynı kullanıcı adı/e-posta, ya da bağlı kaydı olan proje/çalışanı silme |
| `500` | Beklenmeyen sunucu hatası |

---

## Proje yapısı

```
backend-gelistirme-taskflow/
├── src/
│   ├── server.js                 — sunucuyu başlatır
│   ├── app.js                    — Express uygulaması ve middleware sırası
│   ├── routes/                   — Routing katmanı
│   │   ├── index.js              —   /, /health, alt rotaların bağlanması
│   │   ├── taskRoutes.js         —   /tasks
│   │   ├── projectRoutes.js      —   /projects
│   │   ├── memberRoutes.js       —   /members
│   │   └── reportRoutes.js       —   /reports
│   ├── controllers/              — İş mantığı ve iş kuralları
│   │   ├── taskController.js
│   │   ├── projectController.js  —   ilerleme yüzdesi, silme koruması
│   │   ├── memberController.js   —   iş yükü, benzersizlik, pasif yapma
│   │   └── reportController.js
│   ├── middlewares/
│   │   ├── logger.js             —   istek loglama (konsol + logs/requests.log)
│   │   ├── validate.js           —   şemaya göre gövde doğrulama → 400
│   │   ├── validateTask.js       —   görev doğrulaması (validate + görev şeması)
│   │   ├── validateId.js         —   :id doğrulama → 400
│   │   ├── notFound.js           —   tanımsız rota → 404
│   │   └── errorHandler.js       —   merkezi hata yanıtı
│   ├── validation/               — alan kuralları ve kaynak şemaları
│   ├── data/
│   │   ├── store.js              —   JSON dosyasını okur/yazar (güvenli yazma)
│   │   ├── repositories.js       —   her kaynak için CRUD
│   │   ├── seed.json             —   örnek veri
│   │   └── seed.js               —   npm run seed
│   └── utils/                    — sabitler, sorgu yardımcıları, ApiError
├── test/api.test.js              — node:test ile 14 uçtan uca test
├── tools/                        — belgeleri ve Postman koleksiyonunu üreten betikler
├── postman/                      — Postman koleksiyonu
├── screenshots/                  — Postman test ekran görüntüleri
├── docs/                         — tanıtım, veri modeli, API, test senaryoları, kılavuz
└── logs/                         — requests.log (çalışınca oluşur)
```

**İstek akışı:** `logger` → `express.json` → CORS → `routes` → (`validateId` / `validate`) → `controller` → `repository` → `store` → JSON yanıt. Bir hata oluşursa `errorHandler` devreye girer, eşleşen rota yoksa `notFound`.

## Logger

Her istek yanıtlandığında bir satır yazılır. Bu satır hem renkli olarak konsola hem de `logs/requests.log` dosyasına gider:

```
[2026-12-02T13:42:10.512Z] POST /tasks 201 3.4ms
[2026-12-02T13:42:10.530Z] DELETE /members/2 409 0.6ms
```

Logger yanıtın bitiş anını (`res.on('finish')`) dinler. Bu sayede zaman damgasının yanında durum kodunu ve isteğin kaç milisaniye sürdüğünü de kaydedebilir.

## Belgeleri yeniden üretmek

`docs/API.md` ve `docs/Test-Senaryolari.md` elle yazılmadı. Uygulama, örnek verinin geçici bir kopyasıyla başlatılır, istekler gerçekten gönderilir ve yanıtlar belgeye yazılır:

```bash
node tools/build-api-doc.js
node tools/build-test-doc.js
python3 tools/build-postman.py
```

Sırasıyla `docs/API.md`, `docs/Test-Senaryolari.md` ve `postman/TaskFlow.postman_collection.json` dosyalarını üretir. Test senaryolarından biri başarısız olursa ikinci betik 1 çıkış koduyla biter.

## Teknolojiler

Node.js · Express 5 · `node:test` · Postman / Newman. Express dışında hiçbir çalışma zamanı bağımlılığı yoktur.
