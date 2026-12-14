# TaskFlow API · Endpoint Dokümantasyonu

Bu belgedeki 36 örneğin hepsi çalışan uygulamaya gönderilmiş gerçek isteklerdir; yanıtlar elle yazılmadı. Belge `node tools/build-api-doc.js` komutuyla, örnek verinin (`src/data/seed.json`) geçici bir kopyası üzerinde yeniden üretilir. İstekler yukarıdan aşağıya sırayla gönderildi; uzun listeler kısaltıldı.

Taban adres: `http://localhost:3000` · Veri modeli: [Veri-Modeli.md](Veri-Modeli.md) · Adım adım entegrasyon: [Kullanim-Kilavuzu.md](Kullanim-Kilavuzu.md)

**Ortak yanıt biçimi.** Başarılı yanıtlar `{ "success": true, "data": … }`, listeler ek olarak `count` ve `meta` (toplam, sayfa, sıralama) döner. Her hata aynı biçimdedir: `{ "success": false, "message": "…", "errors": [ { "field": "…", "message": "…" } ] }`.

| Kod | Anlamı |
|---|---|
| 200 | Başarılı okuma, güncelleme veya silme |
| 201 | Kayıt oluşturuldu (`Location` başlığıyla) |
| 400 | Doğrulama hatası, geçersiz id veya filtre, bozuk JSON, olmayan/pasif çalışan |
| 404 | Kayıt ya da endpoint yok |
| 409 | Çakışma: aynı kullanıcı adı/e-posta, ya da bağlı kaydı olan proje/çalışanı silme |
| 500 | Beklenmeyen sunucu hatası |

**İçindekiler**

- [Görevler (/tasks)](#görevler-tasks)
- [Projeler (/projects)](#projeler-projects)
- [Çalışanlar (/members)](#çalışanlar-members)
- [Raporlar (/reports)](#raporlar-reports)
- [Hata yanıtları](#hata-yanıtları)

## Görevler (/tasks)

### 1. Görev ekle

`POST /tasks` → **201**

Zorunlu alanlar `title` ve `assignee`. `assignee` ekipte kayıtlı ve aktif bir çalışan, `projectId` var olan bir proje olmalıdır. Gönderilmeyen alanlar varsayılan değeri alır. Yanıtta `Location` başlığı yeni kaydın adresini verir.

İstek gövdesi:

```json
{
  "title": "Servis fişine garanti notu ekle",
  "description": "Fişin altına 3 aylık işçilik garantisi metni eklenecek.",
  "priority": "high",
  "assignee": "elif",
  "projectId": 1,
  "category": "design",
  "dueDate": "2026-12-10"
}
```

Yanıt:

```json
{
  "success": true,
  "message": "Görev oluşturuldu",
  "data": {
    "id": 17,
    "title": "Servis fişine garanti notu ekle",
    "description": "Fişin altına 3 aylık işçilik garantisi metni eklenecek.",
    "status": "todo",
    "priority": "high",
    "assignee": "elif",
    "projectId": 1,
    "category": "design",
    "dueDate": "2026-12-10",
    "createdAt": "2026-12-02T10:52:11.758Z",
    "updatedAt": "2026-12-02T10:52:11.758Z"
  }
}
```

### 2. Görevleri listele (sayfalı)

`GET /tasks?page=1&limit=2` → **200**

Filtre: `status`, `priority`, `category`, `assignee`, `projectId`. Sayfalama: `page`, `limit` (en fazla 100). Sıralama: `sort` (başına `-` konursa azalan), `order`.

Yanıt:

```json
{
  "success": true,
  "count": 2,
  "meta": {
    "total": 17,
    "page": 1,
    "limit": 2,
    "totalPages": 9,
    "sort": "id",
    "order": "asc"
  },
  "data": [
    {
      "id": 1,
      "title": "Cihaz kabul formunu tasarla",
      "description": "IMEI, arıza, aksesuar ve müşteri onayı alanları; tablet ekranına göre.",
      "status": "completed",
      "priority": "high",
      "assignee": "elif",
      "projectId": 1,
      "category": "design",
      "dueDate": "2026-11-28",
      "createdAt": "2026-11-25T09:30:00.000Z",
      "updatedAt": "2026-12-01T17:45:00.000Z"
    },
    {
      "id": 2,
      "title": "Servis kaydı CRUD akışını kodla",
      "description": "Ekle, listele, durum güncelle, sil; LocalStorage deposu.",
      "status": "in-progress",
      "priority": "high",
      "assignee": "zeynep",
      "projectId": 1,
      "category": "development",
      "dueDate": "2026-12-05",
      "createdAt": "2026-11-26T09:30:00.000Z",
      "updatedAt": "2026-12-01T17:45:00.000Z"
    }
  ]
}
```

### 3. Görev detayı

`GET /tasks/17` → **200**

Yanıt:

```json
{
  "success": true,
  "data": {
    "id": 17,
    "title": "Servis fişine garanti notu ekle",
    "description": "Fişin altına 3 aylık işçilik garantisi metni eklenecek.",
    "status": "todo",
    "priority": "high",
    "assignee": "elif",
    "projectId": 1,
    "category": "design",
    "dueDate": "2026-12-10",
    "createdAt": "2026-12-02T10:52:11.758Z",
    "updatedAt": "2026-12-02T10:52:11.758Z"
  }
}
```

### 4. Görevi bütünüyle güncelle

`PUT /tasks/17` → **200**

PUT kaydın tamamını değiştirir: gövdede olmayan alanlar varsayılana döner.

İstek gövdesi:

```json
{
  "title": "Servis fişine garanti notu ve QR ekle",
  "description": "Garanti metni ve müşteri takip QR kodu.",
  "status": "in-progress",
  "priority": "high",
  "assignee": "zeynep",
  "projectId": 1,
  "category": "development",
  "dueDate": "2026-12-11"
}
```

Yanıt:

```json
{
  "success": true,
  "message": "Görev güncellendi",
  "data": {
    "id": 17,
    "title": "Servis fişine garanti notu ve QR ekle",
    "description": "Garanti metni ve müşteri takip QR kodu.",
    "status": "in-progress",
    "priority": "high",
    "assignee": "zeynep",
    "projectId": 1,
    "category": "development",
    "dueDate": "2026-12-11",
    "createdAt": "2026-12-02T10:52:11.758Z",
    "updatedAt": "2026-12-02T10:52:11.767Z"
  }
}
```

### 5. Kısmi güncelleme

`PATCH /tasks/17` → **200**

PATCH yalnızca gönderilen alanları değiştirir.

İstek gövdesi:

```json
{
  "status": "review"
}
```

Yanıt:

```json
{
  "success": true,
  "message": "Görev güncellendi",
  "data": {
    "id": 17,
    "title": "Servis fişine garanti notu ve QR ekle",
    "description": "Garanti metni ve müşteri takip QR kodu.",
    "status": "review",
    "priority": "high",
    "assignee": "zeynep",
    "projectId": 1,
    "category": "development",
    "dueDate": "2026-12-11",
    "createdAt": "2026-12-02T10:52:11.758Z",
    "updatedAt": "2026-12-02T10:52:11.770Z"
  }
}
```

### 6. Görev sil

`DELETE /tasks/17` → **200**

Yanıt:

```json
{
  "success": true,
  "message": "Görev silindi",
  "data": {
    "id": 17,
    "title": "Servis fişine garanti notu ve QR ekle",
    "description": "Garanti metni ve müşteri takip QR kodu.",
    "status": "review",
    "priority": "high",
    "assignee": "zeynep",
    "projectId": 1,
    "category": "development",
    "dueDate": "2026-12-11",
    "createdAt": "2026-12-02T10:52:11.758Z",
    "updatedAt": "2026-12-02T10:52:11.770Z"
  }
}
```

### 7. Duruma göre filtre

`GET /tasks?status=in-progress` → **200**

Yanıt:

```json
{
  "success": true,
  "count": 2,
  "meta": {
    "total": 2,
    "page": 1,
    "limit": 10,
    "totalPages": 1,
    "sort": "id",
    "order": "asc"
  },
  "data": [
    {
      "id": 2,
      "title": "Servis kaydı CRUD akışını kodla",
      "description": "Ekle, listele, durum güncelle, sil; LocalStorage deposu.",
      "status": "in-progress",
      "priority": "high",
      "assignee": "zeynep",
      "projectId": 1,
      "category": "development",
      "dueDate": "2026-12-05",
      "createdAt": "2026-11-26T09:30:00.000Z",
      "updatedAt": "2026-12-01T17:45:00.000Z"
    },
    {
      "id": 9,
      "title": "Mağaza temasını uygula",
      "description": "Lumen Optik'in renkleri, yazı tipi ve uygulama ikonu.",
      "status": "in-progress",
      "priority": "high",
      "assignee": "mert",
      "projectId": 2,
      "category": "development",
      "dueDate": "2026-12-06",
      "createdAt": "2026-11-29T09:30:00.000Z",
      "updatedAt": "2026-12-01T17:45:00.000Z"
    }
  ]
}
```

### 8. Proje ve önceliğe göre, teslim tarihine göre sıralı

`GET /tasks?projectId=1&priority=high&sort=dueDate` → **200**

Yanıt:

```json
{
  "success": true,
  "count": 3,
  "meta": {
    "total": 3,
    "page": 1,
    "limit": 10,
    "totalPages": 1,
    "sort": "dueDate",
    "order": "asc"
  },
  "data": [
    {
      "id": 1,
      "title": "Cihaz kabul formunu tasarla",
      "description": "IMEI, arıza, aksesuar ve müşteri onayı alanları; tablet ekranına göre.",
      "status": "completed",
      "priority": "high",
      "assignee": "elif",
      "projectId": 1,
      "category": "design",
      "dueDate": "2026-11-28",
      "createdAt": "2026-11-25T09:30:00.000Z",
      "updatedAt": "2026-12-01T17:45:00.000Z"
    },
    {
      "id": 2,
      "title": "Servis kaydı CRUD akışını kodla",
      "description": "Ekle, listele, durum güncelle, sil; LocalStorage deposu.",
      "status": "in-progress",
      "priority": "high",
      "assignee": "zeynep",
      "projectId": 1,
      "category": "development",
      "dueDate": "2026-12-05",
      "createdAt": "2026-11-26T09:30:00.000Z",
      "updatedAt": "2026-12-01T17:45:00.000Z"
    },
    "… (1 kayıt daha)"
  ]
}
```

### 9. Arama

`GET /tasks/search?keyword=QR` → **200**

Başlık ve açıklamada arar. Türkçe büyük/küçük harf duyarsızdır (`İMZA` → `imza`).

Yanıt:

```json
{
  "success": true,
  "keyword": "QR",
  "count": 2,
  "meta": {
    "total": 2,
    "page": 1,
    "limit": 10,
    "totalPages": 1,
    "sort": "id",
    "order": "asc"
  },
  "data": [
    {
      "id": 3,
      "title": "QR'lı müşteri takip sayfası",
      "description": "Müşteri fişteki QR'ı okutunca cihazın durumunu görsün.",
      "status": "todo",
      "priority": "high",
      "assignee": "zeynep",
      "projectId": 1,
      "category": "development",
      "dueDate": "2026-12-09",
      "createdAt": "2026-11-26T09:30:00.000Z",
      "updatedAt": "2026-12-01T17:45:00.000Z"
    },
    {
      "id": 4,
      "title": "Yazdırılabilir servis fişi",
      "description": "A5 fiş: cihaz bilgisi, arıza, tahmini ücret, imza alanı, QR.",
      "status": "todo",
      "priority": "medium",
      "assignee": "elif",
      "projectId": 1,
      "category": "design",
      "dueDate": "2026-12-08",
      "createdAt": "2026-11-27T09:30:00.000Z",
      "updatedAt": "2026-12-01T17:45:00.000Z"
    }
  ]
}
```

### 10. Çalışana göre

`GET /tasks/assignee/mert` → **200**

Yanıt:

```json
{
  "success": true,
  "assignee": "mert",
  "count": 2,
  "meta": {
    "total": 2,
    "page": 1,
    "limit": 10,
    "totalPages": 1,
    "sort": "id",
    "order": "asc"
  },
  "data": [
    {
      "id": 7,
      "title": "Katalog veri şeması",
      "description": "products.json: ürün, kategori, fiyat ve görsel alanları; fromJson/toJson.",
      "status": "completed",
      "priority": "high",
      "assignee": "mert",
      "projectId": 2,
      "category": "development",
      "dueDate": "2026-11-30",
      "createdAt": "2026-11-28T09:30:00.000Z",
      "updatedAt": "2026-12-01T17:45:00.000Z"
    },
    {
      "id": 9,
      "title": "Mağaza temasını uygula",
      "description": "Lumen Optik'in renkleri, yazı tipi ve uygulama ikonu.",
      "status": "in-progress",
      "priority": "high",
      "assignee": "mert",
      "projectId": 2,
      "category": "development",
      "dueDate": "2026-12-06",
      "createdAt": "2026-11-29T09:30:00.000Z",
      "updatedAt": "2026-12-01T17:45:00.000Z"
    }
  ]
}
```

## Projeler (/projects)

### 11. Proje ekle

`POST /projects` → **201**

Zorunlu alanlar `name`, `client`, `owner`. `owner` ekipte kayıtlı olmalı, `dueDate` `startDate`ten önce olamaz.

İstek gövdesi:

```json
{
  "name": "Kırtasiye stok uygulaması",
  "client": "Selçuk Kırtasiye",
  "description": "Barkodla stok sayımı ve kritik stok uyarısı.",
  "owner": "abdullah",
  "startDate": "2026-12-16",
  "dueDate": "2027-01-20"
}
```

Yanıt:

```json
{
  "success": true,
  "message": "Proje oluşturuldu",
  "data": {
    "id": 5,
    "name": "Kırtasiye stok uygulaması",
    "client": "Selçuk Kırtasiye",
    "description": "Barkodla stok sayımı ve kritik stok uyarısı.",
    "status": "planning",
    "owner": "abdullah",
    "startDate": "2026-12-16",
    "dueDate": "2027-01-20",
    "createdAt": "2026-12-02T10:52:11.779Z",
    "updatedAt": "2026-12-02T10:52:11.779Z"
  }
}
```

### 12. Projeleri listele

`GET /projects?status=active` → **200**

Her projeyle birlikte görevlerinden hesaplanan `totalTasks`, `completedTasks`, `progress` (%) ve `overdueTasks` döner. Filtre: `status`, `client`, `q` (metin araması).

Yanıt:

```json
{
  "success": true,
  "count": 2,
  "meta": {
    "total": 2,
    "page": 1,
    "limit": 10,
    "totalPages": 1,
    "sort": "id",
    "order": "asc"
  },
  "data": [
    {
      "id": 1,
      "name": "Teknik servis takip paneli",
      "client": "Anadolu GSM Teknik Servis",
      "description": "Cihaz kabul, onarım durumu takibi, müşteriye QR'lı takip sayfası ve yazdırılabilir servis fişi.",
      "status": "active",
      "owner": "abdullah",
      "startDate": "2026-11-25",
      "dueDate": "2026-12-14",
      "createdAt": "2026-11-25T08:00:00.000Z",
      "updatedAt": "2026-12-01T18:00:00.000Z",
      "totalTasks": 6,
      "completedTasks": 1,
      "progress": 17,
      "overdueTasks": 0
    },
    {
      "id": 2,
      "name": "Optik mağazası katalog uygulaması",
      "client": "Lumen Optik",
      "description": "Gözlük ve lens kataloğu, ürün detayı ve sepet; mağazanın kendi renkleriyle mobil uygulama.",
      "status": "active",
      "owner": "mert",
      "startDate": "2026-11-28",
      "dueDate": "2026-12-12",
      "createdAt": "2026-11-28T08:00:00.000Z",
      "updatedAt": "2026-12-01T18:00:00.000Z",
      "totalTasks": 4,
      "completedTasks": 2,
      "progress": 50,
      "overdueTasks": 0
    }
  ]
}
```

### 13. Proje detayı

`GET /projects/1` → **200**

Yanıt:

```json
{
  "success": true,
  "data": {
    "id": 1,
    "name": "Teknik servis takip paneli",
    "client": "Anadolu GSM Teknik Servis",
    "description": "Cihaz kabul, onarım durumu takibi, müşteriye QR'lı takip sayfası ve yazdırılabilir servis fişi.",
    "status": "active",
    "owner": "abdullah",
    "startDate": "2026-11-25",
    "dueDate": "2026-12-14",
    "createdAt": "2026-11-25T08:00:00.000Z",
    "updatedAt": "2026-12-01T18:00:00.000Z",
    "totalTasks": 6,
    "completedTasks": 1,
    "progress": 17,
    "overdueTasks": 0
  }
}
```

### 14. Projenin görevleri

`GET /projects/2/tasks?sort=-priority` → **200**

Yanıt:

```json
{
  "success": true,
  "project": {
    "id": 2,
    "name": "Optik mağazası katalog uygulaması"
  },
  "count": 4,
  "meta": {
    "total": 4,
    "page": 1,
    "limit": 10,
    "totalPages": 1,
    "sort": "priority",
    "order": "desc"
  },
  "data": [
    {
      "id": 7,
      "title": "Katalog veri şeması",
      "description": "products.json: ürün, kategori, fiyat ve görsel alanları; fromJson/toJson.",
      "status": "completed",
      "priority": "high",
      "assignee": "mert",
      "projectId": 2,
      "category": "development",
      "dueDate": "2026-11-30",
      "createdAt": "2026-11-28T09:30:00.000Z",
      "updatedAt": "2026-12-01T17:45:00.000Z"
    },
    {
      "id": 9,
      "title": "Mağaza temasını uygula",
      "description": "Lumen Optik'in renkleri, yazı tipi ve uygulama ikonu.",
      "status": "in-progress",
      "priority": "high",
      "assignee": "mert",
      "projectId": 2,
      "category": "development",
      "dueDate": "2026-12-06",
      "createdAt": "2026-11-29T09:30:00.000Z",
      "updatedAt": "2026-12-01T17:45:00.000Z"
    },
    "… (2 kayıt daha)"
  ]
}
```

### 15. Proje durumunu güncelle

`PATCH /projects/5` → **200**

İstek gövdesi:

```json
{
  "status": "active"
}
```

Yanıt:

```json
{
  "success": true,
  "message": "Proje güncellendi",
  "data": {
    "id": 5,
    "name": "Kırtasiye stok uygulaması",
    "client": "Selçuk Kırtasiye",
    "description": "Barkodla stok sayımı ve kritik stok uyarısı.",
    "status": "active",
    "owner": "abdullah",
    "startDate": "2026-12-16",
    "dueDate": "2027-01-20",
    "createdAt": "2026-12-02T10:52:11.779Z",
    "updatedAt": "2026-12-02T10:52:11.781Z"
  }
}
```

### 16. Görevi olan projeyi silmeye çalış

`DELETE /projects/1` → **409**

Görevleri olan bir proje silinemez (409). Böylece görevler sahipsiz kalmaz.

Yanıt:

```json
{
  "success": false,
  "message": "\"Teknik servis takip paneli\" projesine bağlı 6 görev var; önce görevleri silin veya başka projeye taşıyın"
}
```

### 17. Proje sil

`DELETE /projects/5` → **200**

Yanıt:

```json
{
  "success": true,
  "message": "Proje silindi",
  "data": {
    "id": 5,
    "name": "Kırtasiye stok uygulaması",
    "client": "Selçuk Kırtasiye",
    "description": "Barkodla stok sayımı ve kritik stok uyarısı.",
    "status": "active",
    "owner": "abdullah",
    "startDate": "2026-12-16",
    "dueDate": "2027-01-20",
    "createdAt": "2026-12-02T10:52:11.779Z",
    "updatedAt": "2026-12-02T10:52:11.781Z"
  }
}
```

## Çalışanlar (/members)

### 18. Çalışan ekle

`POST /members` → **201**

Zorunlu alanlar `username`, `fullName`, `role`, `email`. Kullanıcı adı ve e-posta küçük harfe çevrilir ve ekip içinde benzersiz olmalıdır.

İstek gövdesi:

```json
{
  "username": "Selin",
  "fullName": "Selin Yıldız",
  "role": "designer",
  "email": "selin@meridyen.example"
}
```

Yanıt:

```json
{
  "success": true,
  "message": "Çalışan eklendi",
  "data": {
    "id": 7,
    "username": "selin",
    "fullName": "Selin Yıldız",
    "role": "designer",
    "email": "selin@meridyen.example",
    "active": true,
    "createdAt": "2026-12-02T10:52:11.783Z",
    "updatedAt": "2026-12-02T10:52:11.783Z"
  }
}
```

### 19. Aynı kullanıcı adıyla ekle

`POST /members` → **409**

İstek gövdesi:

```json
{
  "username": "selin",
  "fullName": "Selin Kaya",
  "role": "tester",
  "email": "selin.kaya@meridyen.example"
}
```

Yanıt:

```json
{
  "success": false,
  "message": "Çakışma",
  "errors": [
    {
      "field": "username",
      "message": "\"selin\" kullanıcı adı zaten kullanılıyor"
    }
  ]
}
```

### 20. Çalışanları listele

`GET /members?role=developer` → **200**

Her çalışanla birlikte iş yükü döner: `openTasks`, `completedTasks`, `highPriorityOpen`, `overdueTasks`. Filtre: `role`, `active`.

Yanıt:

```json
{
  "success": true,
  "count": 2,
  "meta": {
    "total": 2,
    "page": 1,
    "limit": 10,
    "totalPages": 1,
    "sort": "id",
    "order": "asc"
  },
  "data": [
    {
      "id": 3,
      "username": "zeynep",
      "fullName": "Zeynep Demir",
      "role": "developer",
      "email": "zeynep@meridyen.example",
      "active": true,
      "createdAt": "2026-09-15T09:00:00.000Z",
      "updatedAt": "2026-09-15T09:00:00.000Z",
      "openTasks": 3,
      "completedTasks": 1,
      "highPriorityOpen": 2,
      "overdueTasks": 0
    },
    {
      "id": 4,
      "username": "mert",
      "fullName": "Mert Kaya",
      "role": "developer",
      "email": "mert@meridyen.example",
      "active": true,
      "createdAt": "2026-10-01T09:00:00.000Z",
      "updatedAt": "2026-10-01T09:00:00.000Z",
      "openTasks": 1,
      "completedTasks": 1,
      "highPriorityOpen": 1,
      "overdueTasks": 0
    }
  ]
}
```

### 21. Çalışanın görevleri

`GET /members/3/tasks` → **200**

Yanıt:

```json
{
  "success": true,
  "member": {
    "id": 3,
    "username": "zeynep",
    "fullName": "Zeynep Demir"
  },
  "count": 4,
  "meta": {
    "total": 4,
    "page": 1,
    "limit": 10,
    "totalPages": 1,
    "sort": "id",
    "order": "asc"
  },
  "data": [
    {
      "id": 2,
      "title": "Servis kaydı CRUD akışını kodla",
      "description": "Ekle, listele, durum güncelle, sil; LocalStorage deposu.",
      "status": "in-progress",
      "priority": "high",
      "assignee": "zeynep",
      "projectId": 1,
      "category": "development",
      "dueDate": "2026-12-05",
      "createdAt": "2026-11-26T09:30:00.000Z",
      "updatedAt": "2026-12-01T17:45:00.000Z"
    },
    {
      "id": 3,
      "title": "QR'lı müşteri takip sayfası",
      "description": "Müşteri fişteki QR'ı okutunca cihazın durumunu görsün.",
      "status": "todo",
      "priority": "high",
      "assignee": "zeynep",
      "projectId": 1,
      "category": "development",
      "dueDate": "2026-12-09",
      "createdAt": "2026-11-26T09:30:00.000Z",
      "updatedAt": "2026-12-01T17:45:00.000Z"
    },
    "… (2 kayıt daha)"
  ]
}
```

### 22. Çalışanı pasif yap

`PATCH /members/7` → **200**

Ayrılan bir çalışan silinmez, pasif yapılır. Pasif çalışana yeni görev atanamaz.

İstek gövdesi:

```json
{
  "active": false
}
```

Yanıt:

```json
{
  "success": true,
  "message": "Çalışan güncellendi",
  "data": {
    "id": 7,
    "username": "selin",
    "fullName": "Selin Yıldız",
    "role": "designer",
    "email": "selin@meridyen.example",
    "active": false,
    "createdAt": "2026-12-02T10:52:11.783Z",
    "updatedAt": "2026-12-02T10:52:11.784Z"
  }
}
```

### 23. Pasif çalışana görev ata

`POST /tasks` → **400**

İstek gövdesi:

```json
{
  "title": "Yeni ikon seti",
  "assignee": "selin"
}
```

Yanıt:

```json
{
  "success": false,
  "message": "Doğrulama hatası",
  "errors": [
    {
      "field": "assignee",
      "message": "Selin Yıldız artık aktif değil; görev atanamaz"
    }
  ]
}
```

### 24. Görevi olan çalışanı silmeye çalış

`DELETE /members/2` → **409**

Yanıt:

```json
{
  "success": false,
  "message": "Elif Arslan üzerinde 4 görev ve 1 proje sorumluluğu var. Silmek yerine PATCH /members/2 { \"active\": false } ile pasif yapın."
}
```

### 25. Çalışan sil

`DELETE /members/7` → **200**

Yanıt:

```json
{
  "success": true,
  "message": "Çalışan silindi",
  "data": {
    "id": 7,
    "username": "selin",
    "fullName": "Selin Yıldız",
    "role": "designer",
    "email": "selin@meridyen.example",
    "active": false,
    "createdAt": "2026-12-02T10:52:11.783Z",
    "updatedAt": "2026-12-02T10:52:11.784Z"
  }
}
```

## Raporlar (/reports)

### 26. Tamamlanan görevler

`GET /reports/completed` → **200**

Yanıt:

```json
{
  "success": true,
  "data": {
    "completed": 7,
    "tasks": [
      {
        "id": 1,
        "title": "Cihaz kabul formunu tasarla",
        "assignee": "elif",
        "projectId": 1
      },
      {
        "id": 7,
        "title": "Katalog veri şeması",
        "assignee": "mert",
        "projectId": 2
      },
      "… (5 kayıt daha)"
    ]
  }
}
```

### 27. Bekleyen görevler

`GET /reports/pending` → **200**

Yanıt:

```json
{
  "success": true,
  "data": {
    "pending": 9,
    "byStatus": {
      "todo": 7,
      "in-progress": 2,
      "review": 0
    },
    "highPriority": 4,
    "overdue": 0
  }
}
```

### 28. Genel sistem özeti

`GET /reports/summary` → **200**

Yanıt:

```json
{
  "success": true,
  "data": {
    "total": 16,
    "completed": 7,
    "pending": 9,
    "completionRate": 44,
    "overdue": [],
    "byStatus": {
      "todo": 7,
      "in-progress": 2,
      "review": 0,
      "completed": 7
    },
    "byPriority": {
      "low": 3,
      "medium": 6,
      "high": 7
    },
    "byCategory": {
      "design": 4,
      "development": 6,
      "testing": 3,
      "content": 2,
      "general": 1
    },
    "byAssignee": {
      "elif": 4,
      "zeynep": 4,
      "deniz": 3,
      "abdullah": 2,
      "mert": 2,
      "burak": 1
    },
    "projects": {
      "total": 4,
      "active": 2,
      "completed": 1,
      "planning": 1
    },
    "team": {
      "total": 6,
      "active": 5
    },
    "generatedAt": "…"
  }
}
```

### 29. Ekip iş yükü

`GET /reports/workload` → **200**

Aktif çalışanlar, açık görev sayısına göre en yoğundan en aza sıralanır. `nextDue`, çalışanın en yakın teslim tarihidir.

Yanıt:

```json
{
  "success": true,
  "count": 5,
  "data": [
    {
      "username": "zeynep",
      "fullName": "Zeynep Demir",
      "role": "developer",
      "openTasks": 3,
      "highPriorityOpen": 2,
      "overdue": 0,
      "nextDue": "2026-12-05"
    },
    {
      "username": "abdullah",
      "fullName": "Abdullah Tolak",
      "role": "manager",
      "openTasks": 2,
      "highPriorityOpen": 1,
      "overdue": 0,
      "nextDue": "2026-12-03"
    },
    "… (3 kayıt daha)"
  ]
}
```

## Hata yanıtları

### 30. Doğrulama hatası

`POST /tasks` → **400**

İstek gövdesi:

```json
{
  "title": "ab",
  "priority": "acil",
  "dueDate": "2026-02-30"
}
```

Yanıt:

```json
{
  "success": false,
  "message": "Doğrulama hatası",
  "errors": [
    {
      "field": "assignee",
      "message": "assignee zorunludur"
    },
    {
      "field": "title",
      "message": "title 3-100 karakter arası bir metin olmalı"
    },
    {
      "field": "priority",
      "message": "priority şunlardan biri olmalı: low, medium, high"
    },
    {
      "field": "dueDate",
      "message": "dueDate YYYY-AA-GG biçiminde geçerli bir tarih olmalı (veya null)"
    }
  ]
}
```

### 31. Olmayan çalışan ve proje

`POST /tasks` → **400**

İstek gövdesi:

```json
{
  "title": "Sahipsiz görev",
  "assignee": "hayalet",
  "projectId": 999
}
```

Yanıt:

```json
{
  "success": false,
  "message": "Doğrulama hatası",
  "errors": [
    {
      "field": "assignee",
      "message": "\"hayalet\" adında bir ekip üyesi yok (bkz. GET /members)"
    },
    {
      "field": "projectId",
      "message": "999 numaralı proje yok (bkz. GET /projects)"
    }
  ]
}
```

### 32. Geçersiz id

`GET /tasks/abc` → **400**

Yanıt:

```json
{
  "success": false,
  "message": "Geçersiz id: \"abc\" (pozitif tam sayı olmalı)"
}
```

### 33. Kayıt yok

`GET /tasks/9999` → **404**

Yanıt:

```json
{
  "success": false,
  "message": "9999 numaralı görev bulunamadı"
}
```

### 34. Geçersiz filtre

`GET /tasks?status=bitti` → **400**

Yanıt:

```json
{
  "success": false,
  "message": "Geçersiz status filtresi: \"bitti\". İzin verilenler: todo, in-progress, review, completed"
}
```

### 35. Bozuk JSON

`POST /tasks` → **400**

İstek gövdesi:

```json
{"title": "eksik tırnak}
```

Yanıt:

```json
{
  "success": false,
  "message": "Gövde geçerli bir JSON değil"
}
```

### 36. Olmayan endpoint

`GET /olmayan-adres` → **404**

Yanıt:

```json
{
  "success": false,
  "message": "Endpoint bulunamadı: GET /olmayan-adres"
}
```
