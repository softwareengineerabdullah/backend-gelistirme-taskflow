# TaskFlow · Test Senaryoları

Bu belge yönergedeki *İsteğe Bağlı 04 · Test Dokümantasyonu* maddesini karşılar: Postman ekran görüntülerine ek olarak yazılı test senaryoları.

**Nasıl üretildi?** Tablolardaki 37 senaryo `node tools/build-test-doc.js` komutuyla, örnek verinin geçici bir kopyası üzerinde **gerçekten çalıştırıldı**. "Gerçek sonuç" sütunu sunucunun o anda döndürdüğü değerdir; elle yazılmadı. Senaryolar sırayla çalışır: bazıları bir öncekinin oluşturduğu kaydı kullanır ("Ön koşul" sütunu).

**Son çalıştırma:** 2 Aralık 2026 14:06 · **Sonuç: 37 / 37 geçti**

| Grup | Senaryo | Geçen |
|---|---|---|
| A. Görev CRUD (zorunlu kapsam) | 7 | 7 |
| B. Doğrulama ve hata yönetimi | 7 | 7 |
| C. Filtreleme, arama, sayfalama, sıralama | 7 | 7 |
| D. Projeler | 5 | 5 |
| E. Çalışanlar ve ilişki kuralları | 7 | 7 |
| F. Raporlar | 4 | 4 |

Aynı davranışlar iki yerde daha otomatik denetlenir:

- `npm test`: `test/api.test.js` içindeki 14 uçtan uca test (node:test)
- `npx newman run postman/TaskFlow.postman_collection.json`: Postman koleksiyonu, 39 istek ve 89 kontrol

İş kurallarının (K1–K9) açıklaması: [Veri-Modeli.md](Veri-Modeli.md#3-iş-kuralları).

## A. Görev CRUD (zorunlu kapsam)

| Kod | Senaryo | Ön koşul | İstek | Beklenen | Gerçek sonuç | Durum |
|---|---|---|---|---|---|---|
| TS-A1 | Yeni görev ekleme | Örnek veri yüklü | `POST /tasks`<br><sub>{"title":"Servis fişine garanti notu ekle","assignee":"Elif","priority":"high","projectId":1}</sub> | **201** · Görev oluşur, id verilir, `status` varsayılan `todo`, kullanıcı adı küçük harfe çevrilir | **201** · id=17, status=todo, assignee=elif | ✅ Geçti |
| TS-A2 | Görevleri listeleme | — | `GET /tasks?limit=100` | **200** · Tüm görevler ve `meta.total` döner | **200** · 17 görev (16 örnek + 1 yeni) | ✅ Geçti |
| TS-A3 | Görev detayı | A1 çalıştı | `GET /tasks/17` | **200** · A1'de eklenen görev döner | **200** · id=17, title="Servis fişine garanti notu ekle" | ✅ Geçti |
| TS-A4 | Görevi bütünüyle güncelleme (PUT) | A1 çalıştı | `PUT /tasks/17`<br><sub>{"title":"Garanti notu ve QR","assignee":"zeynep","status":"in-progress"}</sub> | **200** · Gönderilen alanlar yazılır, gönderilmeyenler varsayılana döner (`priority` → `medium`, `projectId` → `null`), `createdAt` değişmez | **200** · priority=medium, projectId=null, assignee=zeynep, createdAt aynı | ✅ Geçti |
| TS-A5 | Durum güncelleme (PATCH) | A4 çalıştı | `PATCH /tasks/17`<br><sub>{"status":"completed"}</sub> | **200** · Yalnızca `status` değişir, başlık aynı kalır | **200** · status=completed, title="Garanti notu ve QR" | ✅ Geçti |
| TS-A6 | Görev silme | A1 çalıştı | `DELETE /tasks/17` | **200** · "Görev silindi" mesajı ve silinen kayıt döner | **200** · "Görev silindi" | ✅ Geçti |
| TS-A7 | Silinen görevi getirme | A6 çalıştı | `GET /tasks/17` | **404** · Görev artık yoktur | **404** · "17 numaralı görev bulunamadı" | ✅ Geçti |

## B. Doğrulama ve hata yönetimi

| Kod | Senaryo | Ön koşul | İstek | Beklenen | Gerçek sonuç | Durum |
|---|---|---|---|---|---|---|
| TS-B1 | Eksik ve hatalı alanlar | — | `POST /tasks`<br><sub>{"title":"ab","priority":"acil","dueDate":"2026-02-30","renk":"mavi"}</sub> | **400** · Her sorunlu alan ayrı listelenir: `assignee` (eksik), `dueDate` (takvimde yok), `priority`, `renk` (tanınmıyor), `title` (kısa) | **400** · errors: assignee, dueDate, priority, renk, title | ✅ Geçti |
| TS-B2 | Boş PATCH gövdesi | — | `PATCH /tasks/1`<br><sub>{}</sub> | **400** · En az bir alan gönderilmesi istenir | **400** · "Güncellenecek en az bir alan gönderilmeli: ti…" | ✅ Geçti |
| TS-B3 | Bozuk JSON | — | `POST /tasks`<br><sub>{"title": "eksik tırnak}</sub> | **400** · Sunucu çökmez, anlaşılır mesaj döner | **400** · "Gövde geçerli bir JSON değil" | ✅ Geçti |
| TS-B4 | Geçersiz id | — | `GET /tasks/abc` | **400** · id'nin pozitif tam sayı olması gerektiği söylenir | **400** · "Geçersiz id: "abc" (pozitif tam sayı olmalı)" | ✅ Geçti |
| TS-B5 | Olmayan görev | — | `GET /tasks/9999` | **404** · Kayıt bulunamadı | **404** · "9999 numaralı görev bulunamadı" | ✅ Geçti |
| TS-B6 | Geçersiz filtre değeri | — | `GET /tasks?status=bitti` | **400** · İzin verilen değerler listelenir | **400** · "Geçersiz status filtresi: "bitti". İzin verilenler: todo, in-progress, review, completed" | ✅ Geçti |
| TS-B7 | Olmayan endpoint | — | `GET /olmayan-adres` | **404** · Endpoint bulunamadı | **404** · "Endpoint bulunamadı: GET /olmayan-adres" | ✅ Geçti |

## C. Filtreleme, arama, sayfalama, sıralama

| Kod | Senaryo | Ön koşul | İstek | Beklenen | Gerçek sonuç | Durum |
|---|---|---|---|---|---|---|
| TS-C1 | Duruma göre filtre | — | `GET /tasks?status=in-progress&limit=100` | **200** · Yalnızca `in-progress` görevler | **200** · 2 görev, hepsi in-progress | ✅ Geçti |
| TS-C2 | Proje ve öncelik birlikte | — | `GET /tasks?projectId=1&priority=high&limit=100` | **200** · Proje 1'in yüksek öncelikli görevleri | **200** · 3 görev: #1, #2, #3 | ✅ Geçti |
| TS-C3 | Türkçe karakterli arama | — | `GET /tasks/search?keyword=İMZA` | **200** · "imza" geçen görev bulunur (İ → i) | **200** · #4 "Yazdırılabilir servis fişi" | ✅ Geçti |
| TS-C4 | Çalışana göre | — | `GET /tasks/assignee/zeynep?limit=100` | **200** · Yalnızca zeynep'in görevleri | **200** · 4 görev | ✅ Geçti |
| TS-C5 | Sayfalama | — | `GET /tasks?page=2&limit=5` | **200** · 2. sayfada 5 kayıt, `totalPages` = 4 | **200** · 5 kayıt, ilk id=6, totalPages=4 | ✅ Geçti |
| TS-C6 | Önceliğe göre azalan sıralama | — | `GET /tasks?sort=-priority&limit=100` | **200** · Önce `high`, en sonda `low` | **200** · ilk=high, son=low | ✅ Geçti |
| TS-C7 | Geçersiz sayfa boyutu | — | `GET /tasks?limit=500` | **400** · `limit` 1–100 arası olmalı | **400** · "limit 1-100 arası bir tam sayı olmalı" | ✅ Geçti |

## D. Projeler

| Kod | Senaryo | Ön koşul | İstek | Beklenen | Gerçek sonuç | Durum |
|---|---|---|---|---|---|---|
| TS-D1 | Proje ekleme | — | `POST /projects`<br><sub>{"name":"Kırtasiye stok uygulaması","client":"Selçuk Kırtasiye","owner":"abdullah","startDate":"2026-12-16","dueDate":"2027-01-20"}</sub> | **201** · Proje oluşur, durum varsayılan `planning` | **201** · id=5, status=planning | ✅ Geçti |
| TS-D2 | Projeye iki görev bağlama, birini tamamlama | D1 çalıştı; ardından projeye iki görev eklendi (biri `completed`) | `GET /projects/5` | **200** · İlerleme %50 olarak hesaplanır | **200** · totalTasks=2, completedTasks=1, progress=%50 | ✅ Geçti |
| TS-D3 | Bitişi başlangıçtan önce olan proje | D1 çalıştı | `PATCH /projects/5`<br><sub>{"dueDate":"2026-12-01"}</sub> | **400** · `dueDate` hatası (kural K5) | **400** · errors: dueDate | ✅ Geçti |
| TS-D4 | Olmayan sorumluyla proje | — | `POST /projects`<br><sub>{"name":"Deneme","client":"Müşteri","owner":"hayalet"}</sub> | **400** · `owner` hatası (K4) | **400** · errors: owner | ✅ Geçti |
| TS-D5 | Görevi olan projeyi silme | D2 çalıştı | `DELETE /projects/5` | **409** · Silinmez; kaç görev bağlı olduğu yazılır (K7) | **409** · ""Kırtasiye stok uygulaması" projesine bağlı 2 görev var; önce görevleri silin veya başka projeye taşıyın" | ✅ Geçti |

## E. Çalışanlar ve ilişki kuralları

| Kod | Senaryo | Ön koşul | İstek | Beklenen | Gerçek sonuç | Durum |
|---|---|---|---|---|---|---|
| TS-E1 | Çalışan ekleme | — | `POST /members`<br><sub>{"username":"Selin","fullName":"Selin Yıldız","role":"designer","email":"Selin@Meridyen.example"}</sub> | **201** · Kullanıcı adı ve e-posta küçük harfe çevrilir, `active` = true | **201** · username=selin, email=selin@meridyen.example, active=true | ✅ Geçti |
| TS-E2 | Aynı kullanıcı adı | E1 çalıştı | `POST /members`<br><sub>{"username":"selin","fullName":"Selin Kaya","role":"tester","email":"kaya@meridyen.example"}</sub> | **409** · Çakışma (K6) | **409** · errors: username | ✅ Geçti |
| TS-E3 | Olmayan çalışan ve proje ile görev | — | `POST /tasks`<br><sub>{"title":"Sahipsiz görev","assignee":"hayalet","projectId":999}</sub> | **400** · İki alan da reddedilir (K1, K3) | **400** · errors: assignee, projectId | ✅ Geçti |
| TS-E4 | Kullanıcı adı değişince görevler taşınır | E1 çalıştı; Selin'e bir görev atandı, ardından `PATCH { "username": "selin.y" }` | `GET /tasks/assignee/selin.y` | **200** · Selin'in görevi yeni kullanıcı adıyla listelenir (K9) | **200** · 1 görev: "Logo revizyonu" | ✅ Geçti |
| TS-E5 | Görevi olan çalışanı silme | E4 çalıştı | `DELETE /members/7` | **409** · Silinmez, pasif yapma önerilir (K8) | **409** · "Selin Yıldız üzerinde 1 görev ve 0 proje sorumluluğu var. Silmek yerine PATCH /members/7 { "active": false } ile pasif yapın." | ✅ Geçti |
| TS-E6 | Pasif çalışana görev atama | `PATCH /members/:id { "active": false }` ile Selin pasif yapıldı | `POST /tasks`<br><sub>{"title":"Yeni ikon seti","assignee":"selin.y"}</sub> | **400** · "artık aktif değil" (K2) | **400** · "Selin Yıldız artık aktif değil; görev atanamaz" | ✅ Geçti |
| TS-E7 | Çalışanın iş yükü | — | `GET /members/3` | **200** · Açık ve tamamlanan görev sayıları hesaplanır | **200** · Zeynep Demir: openTasks=3, completedTasks=1, highPriorityOpen=2 | ✅ Geçti |

## F. Raporlar

| Kod | Senaryo | Ön koşul | İstek | Beklenen | Gerçek sonuç | Durum |
|---|---|---|---|---|---|---|
| TS-F1 | Tamamlanan görev sayısı | — | `GET /reports/completed` | **200** · Sayı ve görev listesi | **200** · completed=8 | ✅ Geçti |
| TS-F2 | Bekleyen görev sayısı | — | `GET /reports/pending` | **200** · Durum kırılımıyla bekleyenler | **200** · pending=11, byStatus={"todo":9,"in-progress":2,"review":0} | ✅ Geçti |
| TS-F3 | Genel özet tutarlılığı | — | `GET /reports/summary` | **200** · tamamlanan + bekleyen = toplam | **200** · 8 + 11 = 19, completionRate=%42 | ✅ Geçti |
| TS-F4 | Ekip iş yükü sıralaması | — | `GET /reports/workload` | **200** · Aktif çalışanlar en yoğundan en aza; pasifler listede yok | **200** · zeynep 3 · abdullah 2 · elif 2 · deniz 2 · mert 1 | ✅ Geçti |
