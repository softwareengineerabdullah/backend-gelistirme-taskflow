# TaskFlow API

**Görev ve Proje Yönetim Sistemi API'si**: Node.js ile Backend Programlama bitirme projesi
Software Persona Mesleki Gelişim Programı · Backend Geliştirme Eğitimi · Abdullah Tolak

TaskFlow, hayali e-ticaret şirketi **NovaStore**'un ekibi için geliştirilmiş bir REST API'dir. Görevleri oluşturur, çalışanlara atar, durumlarını ve önceliklerini takip eder, filtreler ve raporlar. Tüm proje Express.js ile yazıldı; veritabanı yerine kalıcı bir JSON dosyası kullanılıyor.

| Belge | Yol |
|---|---|
| Proje Tanıtım Dokümanı | [`docs/Proje-Tanitim-Dokumani.pdf`](docs/Proje-Tanitim-Dokumani.pdf) |
| Kurulum Notu (README, PDF) | [`docs/Kurulum-Notu-README.pdf`](docs/Kurulum-Notu-README.pdf) |
| Postman koleksiyonu | [`postman/TaskFlow.postman_collection.json`](postman/TaskFlow.postman_collection.json) |
| Postman test ekran görüntüleri | [`screenshots/`](screenshots/) |
| API dokümantasyonu | [`docs/API.md`](docs/API.md) |

---

## Kurulum ve çalıştırma

**Gereksinim:** Node.js 18 veya üzeri (Node 24 ile geliştirildi).

```bash
git clone https://github.com/softwareengineerabdullah/backend-gelistirme-taskflow.git
cd backend-gelistirme-taskflow
npm install        # bağımlılıklar (yalnızca express)
npm start          # → http://localhost:3000
```

| Komut | Ne yapar? |
|---|---|
| `npm start` | Sunucuyu başlatır |
| `npm run dev` | Dosya değiştikçe sunucuyu yeniden başlatır (`node --watch`) |
| `npm run seed` | Veriyi başlangıçtaki 8 örnek göreve döndürür |
| `npm test` | 10 otomatik uçtan uca testi çalıştırır (geçici veriyle; asıl veri bozulmaz) |

Port değiştirmek için: `PORT=4000 npm start`

İlk çalıştırmada `src/data/tasks.json` dosyası `seed.json` içindeki örnek görevlerden otomatik oluşur. Bütün değişiklikler bu dosyaya yazılır, böylece sunucu kapanıp açılsa da veriler kaybolmaz.

## Postman ile test

1. Sunucuyu `npm start` ile başlatın.
2. Postman'de **Import** → `postman/TaskFlow.postman_collection.json`.
3. Koleksiyonda **Run collection** → **Run TaskFlow API**.

Koleksiyonda 4 klasörde 20 istek ve 48 otomatik kontrol bulunur. "Görev Ekle" isteği, oluşturduğu görevin id'sini `{{taskId}}` değişkenine kaydeder. Sonraki detay, güncelleme ve silme istekleri bu id'yi kullanır, bu yüzden istekleri sırayla çalıştırın. Ekran görüntüleri [`screenshots/`](screenshots/) klasöründedir.

Postman açmadan komut satırından da çalıştırılabilir: `npx newman run postman/TaskFlow.postman_collection.json`

### Test ekran görüntüleri

**Koleksiyon çalıştırma özeti:** 20 istek, 48 testin 48'i geçti, 0 hata.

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
| 9 | Logger: konsol ve `logs/requests.log` | — | [10-logger-konsol-ve-dosya.png](screenshots/10-logger-konsol-ve-dosya.png) |

<details>
<summary>Görev ekleme (POST) ve doğrulama hatası (400) ekranlarını göster</summary>

![Görev Ekle](screenshots/01-gorev-ekle.png)
![Doğrulama hatası](screenshots/08-dogrulama-hatasi-400.png)
![Logger](screenshots/10-logger-konsol-ve-dosya.png)

</details>

---

## Endpoint'ler

| Method | Endpoint | Açıklama |
|---|---|---|
| `POST` | `/tasks` | Görev ekle |
| `GET` | `/tasks` | Görevleri listele (filtre, sayfalama, sıralama destekler) |
| `GET` | `/tasks/:id` | Görev detayı |
| `PUT` | `/tasks/:id` | Görevi bütünüyle güncelle |
| `PATCH` | `/tasks/:id` | Görevin yalnızca gönderilen alanlarını güncelle |
| `DELETE` | `/tasks/:id` | Görev sil |
| `GET` | `/tasks/search?keyword=stok` | Başlık ve açıklamada ara |
| `GET` | `/tasks/assignee/:name` | Bir çalışanın görevleri |
| `GET` | `/reports/completed` | Tamamlanan görev sayısı |
| `GET` | `/reports/pending` | Bekleyen görev sayısı (durum, yüksek öncelik ve geciken kırılımıyla) |
| `GET` | `/reports/summary` | Genel sistem özeti |
| `GET` | `/` · `/health` | API bilgisi · sağlık kontrolü |

**Liste parametreleri:** `status`, `priority`, `category`, `assignee`, `page` (varsayılan 1), `limit` (varsayılan 10, en fazla 100), `sort` (`id`, `title`, `priority`, `dueDate`, `createdAt`, `updatedAt`; başına `-` konursa azalan sıralar), `order` (`asc`/`desc`).

```
GET /tasks?status=completed
GET /tasks?priority=high&sort=dueDate
GET /tasks?page=2&limit=3
GET /tasks?sort=-createdAt
```

### Görev modeli

| Alan | Tip | Kural |
|---|---|---|
| `id` | sayı | Otomatik verilir |
| `title` | metin | **Zorunlu**, 3–100 karakter |
| `description` | metin | En fazla 500 karakter |
| `status` | metin | `todo` · `in-progress` · `completed` (varsayılan `todo`) |
| `priority` | metin | `low` · `medium` · `high` (varsayılan `medium`) |
| `assignee` | metin | **Zorunlu**, kullanıcı adı (ör. `ayse`), küçük harfe çevrilir |
| `category` | metin | `stock` · `order` · `general` (varsayılan `general`) |
| `dueDate` | tarih | `YYYY-AA-GG` veya `null` |
| `createdAt` / `updatedAt` | ISO tarih | Otomatik |

### Yanıt biçimi

```jsonc
// Başarılı
{ "success": true, "message": "Görev oluşturuldu", "data": { "id": 9, "title": "...", ... } }

// Liste
{ "success": true, "count": 3, "meta": { "total": 8, "page": 1, "limit": 3, "totalPages": 3, "sort": "id", "order": "asc" }, "data": [ ... ] }

// Hata (her hata aynı biçimde döner)
{ "success": false, "message": "Doğrulama hatası",
  "errors": [ { "field": "title", "message": "title 3-100 karakter arası bir metin olmalı" } ] }
```

| Kod | Ne zaman? |
|---|---|
| `200` | Başarılı okuma, güncelleme veya silme |
| `201` | Görev oluşturuldu (`Location: /tasks/:id` başlığıyla) |
| `400` | Doğrulama hatası, geçersiz id veya filtre, bozuk JSON |
| `404` | Görev ya da endpoint bulunamadı |
| `500` | Beklenmeyen sunucu hatası |

---

## Proje yapısı

```
backend-gelistirme-taskflow/
├── src/
│   ├── server.js                 # sunucuyu başlatır
│   ├── app.js                    # Express uygulaması ve middleware sırası
│   ├── routes/                   # Routing katmanı
│   │   ├── index.js              #   /, /health, alt rotaların bağlanması
│   │   ├── taskRoutes.js         #   /tasks
│   │   └── reportRoutes.js       #   /reports
│   ├── controllers/              # İş mantığı
│   │   ├── taskController.js     #   CRUD, filtre, arama, sayfalama, sıralama
│   │   └── reportController.js   #   raporlama servisleri
│   ├── middlewares/
│   │   ├── logger.js             #   istek loglama (konsol + logs/requests.log)
│   │   ├── validateTask.js       #   gövde doğrulama → 400
│   │   ├── validateId.js         #   :id doğrulama → 400
│   │   ├── notFound.js           #   tanımsız rota → 404
│   │   └── errorHandler.js       #   merkezi hata yanıtı
│   ├── data/
│   │   ├── taskRepository.js     #   veri erişim katmanı (JSON dosyası)
│   │   ├── seed.json             #   8 örnek NovaStore görevi
│   │   └── seed.js               #   npm run seed
│   └── utils/                    # sabitler ve ApiError sınıfı
├── test/api.test.js              # node:test ile 10 uçtan uca test
├── postman/                      # Postman koleksiyonu
├── screenshots/                  # Postman test ekran görüntüleri
├── docs/                         # tanıtım dokümanı ve API dokümantasyonu
└── logs/                         # requests.log (çalışınca oluşur)
```

**İstek akışı:** `logger` → `express.json` → CORS → `routes` → (`validateId` / `validateTask`) → `controller` → `repository` → JSON yanıt. Bir hata oluşursa `errorHandler` devreye girer, eşleşen rota yoksa `notFound`.

## Logger

Her istek yanıtlandığında bir satır yazılır. Bu satır hem renkli olarak konsola hem de `logs/requests.log` dosyasına gider:

```
[2026-12-01T13:42:10.512Z] POST /tasks 201 3.4ms
[2026-12-01T13:42:10.530Z] GET /tasks/abc 400 0.6ms
```

Logger yanıtın bitiş anını (`res.on('finish')`) dinler. Bu sayede zaman damgasının yanında durum kodunu ve isteğin kaç milisaniye sürdüğünü de kaydedebilir.

## Teknolojiler

Node.js · Express 5 · `node:test` (test) · Postman / Newman. Express dışında hiçbir çalışma zamanı bağımlılığı yoktur.
