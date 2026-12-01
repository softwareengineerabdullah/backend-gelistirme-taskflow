# TaskFlow API — Endpoint Dokümantasyonu

Aşağıdaki örneklerin hepsi çalışan sunucuya gönderilmiş gerçek isteklerdir. Başlangıç verisi `seed.json` (8 görev) ve sıra yukarıdan aşağıya. Uzun listeler kısaltılmıştır.

Taban adres: `http://localhost:3000`

## 1. Görev ekle

`POST /tasks` → **201**

İstek gövdesi:

```json
{
  "title": "Yılbaşı kampanya ürünlerini hazırla",
  "description": "Kampanyaya girecek 20 ürün seçilecek.",
  "priority": "high",
  "assignee": "zeynep",
  "category": "stock",
  "dueDate": "2026-12-20"
}
```

Yanıt:

```json
{
  "success": true,
  "message": "Görev oluşturuldu",
  "data": {
    "id": 9,
    "description": "Kampanyaya girecek 20 ürün seçilecek.",
    "status": "todo",
    "priority": "high",
    "category": "stock",
    "dueDate": "2026-12-20",
    "title": "Yılbaşı kampanya ürünlerini hazırla",
    "assignee": "zeynep",
    "createdAt": "2026-12-01T13:35:38.320Z",
    "updatedAt": "2026-12-01T13:35:38.320Z"
  }
}
```

## 2. Görevleri listele (sayfalı)

`GET /tasks?page=1&limit=2` → **200**

Yanıt:

```json
{
  "success": true,
  "count": 2,
  "meta": {
    "total": 9,
    "page": 1,
    "limit": 2,
    "totalPages": 5,
    "sort": "id",
    "order": "asc"
  },
  "data": [
    {
      "id": 1,
      "title": "Kablosuz kulaklık stoğunu yenile",
      "description": "Stok 8 adede düştü. Tedarikçiden 50 adet sipariş geçilecek.",
      "status": "in-progress",
      "priority": "high",
      "assignee": "ayse",
      "category": "stock",
      "dueDate": "2026-12-05",
      "createdAt": "2026-12-01T09:10:00.000Z",
      "updatedAt": "2026-12-02T08:30:00.000Z"
    },
    {
      "id": 2,
      "title": "Sipariş #1042'yi paketle",
      "description": "Konya teslimatlı, 2 ürün. Kargo etiketi yazdırılacak.",
      "status": "completed",
      "priority": "high",
      "assignee": "mehmet",
      "category": "order",
      "dueDate": "2026-12-02",
      "createdAt": "2026-12-01T09:25:00.000Z",
      "updatedAt": "2026-12-02T11:00:00.000Z"
    }
  ]
}
```

## 3. Görev detayı

`GET /tasks/9` → **200**

Yanıt:

```json
{
  "success": true,
  "data": {
    "id": 9,
    "description": "Kampanyaya girecek 20 ürün seçilecek.",
    "status": "todo",
    "priority": "high",
    "category": "stock",
    "dueDate": "2026-12-20",
    "title": "Yılbaşı kampanya ürünlerini hazırla",
    "assignee": "zeynep",
    "createdAt": "2026-12-01T13:35:38.320Z",
    "updatedAt": "2026-12-01T13:35:38.320Z"
  }
}
```

## 4. Görevi bütünüyle güncelle

`PUT /tasks/9` → **200**

İstek gövdesi:

```json
{
  "title": "Yılbaşı kampanya ürünlerini hazırla",
  "status": "in-progress",
  "priority": "high",
  "assignee": "ayse",
  "category": "stock",
  "dueDate": "2026-12-18"
}
```

Yanıt:

```json
{
  "success": true,
  "message": "Görev güncellendi",
  "data": {
    "id": 9,
    "description": "",
    "status": "in-progress",
    "priority": "high",
    "category": "stock",
    "dueDate": "2026-12-18",
    "title": "Yılbaşı kampanya ürünlerini hazırla",
    "assignee": "ayse",
    "createdAt": "2026-12-01T13:35:38.320Z",
    "updatedAt": "2026-12-01T13:35:38.326Z"
  }
}
```

## 5. Kısmi güncelleme

`PATCH /tasks/9` → **200**

İstek gövdesi:

```json
{
  "status": "completed"
}
```

Yanıt:

```json
{
  "success": true,
  "message": "Görev güncellendi",
  "data": {
    "id": 9,
    "description": "",
    "status": "completed",
    "priority": "high",
    "category": "stock",
    "dueDate": "2026-12-18",
    "title": "Yılbaşı kampanya ürünlerini hazırla",
    "assignee": "ayse",
    "createdAt": "2026-12-01T13:35:38.320Z",
    "updatedAt": "2026-12-01T13:35:38.327Z"
  }
}
```

## 6. Görev sil

`DELETE /tasks/9` → **200**

Yanıt:

```json
{
  "success": true,
  "message": "Görev silindi",
  "data": {
    "id": 9,
    "description": "",
    "status": "completed",
    "priority": "high",
    "category": "stock",
    "dueDate": "2026-12-18",
    "title": "Yılbaşı kampanya ürünlerini hazırla",
    "assignee": "ayse",
    "createdAt": "2026-12-01T13:35:38.320Z",
    "updatedAt": "2026-12-01T13:35:38.327Z"
  }
}
```

## 7. Duruma göre filtre

`GET /tasks?status=completed` → **200**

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
      "title": "Sipariş #1042'yi paketle",
      "description": "Konya teslimatlı, 2 ürün. Kargo etiketi yazdırılacak.",
      "status": "completed",
      "priority": "high",
      "assignee": "mehmet",
      "category": "order",
      "dueDate": "2026-12-02",
      "createdAt": "2026-12-01T09:25:00.000Z",
      "updatedAt": "2026-12-02T11:00:00.000Z"
    },
    {
      "id": 6,
      "title": "Aylık satış raporunu hazırla",
      "description": "Kasım ayı ciro ve kategori dağılımı yönetime sunulacak.",
      "status": "completed",
      "priority": "medium",
      "assignee": "emre",
      "category": "general",
      "dueDate": "2026-12-01",
      "createdAt": "2026-11-28T08:00:00.000Z",
      "updatedAt": "2026-12-01T16:20:00.000Z"
    }
  ]
}
```

## 8. Önceliğe göre filtre + sıralama

`GET /tasks?priority=high&sort=dueDate` → **200**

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
      "id": 2,
      "title": "Sipariş #1042'yi paketle",
      "description": "Konya teslimatlı, 2 ürün. Kargo etiketi yazdırılacak.",
      "status": "completed",
      "priority": "high",
      "assignee": "mehmet",
      "category": "order",
      "dueDate": "2026-12-02",
      "createdAt": "2026-12-01T09:25:00.000Z",
      "updatedAt": "2026-12-02T11:00:00.000Z"
    },
    {
      "id": 7,
      "title": "Kargo firmasıyla gecikme toplantısı",
      "description": "Son hafta 6 sipariş geç teslim edildi. Neden ve çözüm konuşulacak.",
      "status": "todo",
      "priority": "high",
      "assignee": "emre",
      "category": "order",
      "dueDate": "2026-12-03",
      "createdAt": "2026-12-02T07:50:00.000Z",
      "updatedAt": "2026-12-02T07:50:00.000Z"
    },
    "… (1 kayıt daha)"
  ]
}
```

## 9. Arama

`GET /tasks/search?keyword=stok` → **200**

Yanıt:

```json
{
  "success": true,
  "keyword": "stok",
  "count": 1,
  "meta": {
    "total": 1,
    "page": 1,
    "limit": 10,
    "totalPages": 1,
    "sort": "id",
    "order": "asc"
  },
  "data": [
    {
      "id": 1,
      "title": "Kablosuz kulaklık stoğunu yenile",
      "description": "Stok 8 adede düştü. Tedarikçiden 50 adet sipariş geçilecek.",
      "status": "in-progress",
      "priority": "high",
      "assignee": "ayse",
      "category": "stock",
      "dueDate": "2026-12-05",
      "createdAt": "2026-12-01T09:10:00.000Z",
      "updatedAt": "2026-12-02T08:30:00.000Z"
    }
  ]
}
```

## 10. Çalışana göre

`GET /tasks/assignee/mehmet` → **200**

Yanıt:

```json
{
  "success": true,
  "assignee": "mehmet",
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
      "title": "Sipariş #1042'yi paketle",
      "description": "Konya teslimatlı, 2 ürün. Kargo etiketi yazdırılacak.",
      "status": "completed",
      "priority": "high",
      "assignee": "mehmet",
      "category": "order",
      "dueDate": "2026-12-02",
      "createdAt": "2026-12-01T09:25:00.000Z",
      "updatedAt": "2026-12-02T11:00:00.000Z"
    },
    {
      "id": 4,
      "title": "İade talebi #318'i incele",
      "description": "Müşteri bedenin küçük geldiğini bildirdi. Değişim mi iade mi, karar verilecek.",
      "status": "todo",
      "priority": "medium",
      "assignee": "mehmet",
      "category": "order",
      "dueDate": "2026-12-04",
      "createdAt": "2026-12-01T11:40:00.000Z",
      "updatedAt": "2026-12-01T11:40:00.000Z"
    }
  ]
}
```

## 11. Tamamlanan görevler raporu

`GET /reports/completed` → **200**

Yanıt:

```json
{
  "success": true,
  "data": {
    "completed": 2,
    "tasks": [
      {
        "id": 2,
        "title": "Sipariş #1042'yi paketle",
        "assignee": "mehmet"
      },
      {
        "id": 6,
        "title": "Aylık satış raporunu hazırla",
        "assignee": "emre"
      }
    ]
  }
}
```

## 12. Bekleyen görevler raporu

`GET /reports/pending` → **200**

Yanıt:

```json
{
  "success": true,
  "data": {
    "pending": 6,
    "byStatus": {
      "todo": 4,
      "in-progress": 2
    },
    "highPriority": 2,
    "overdue": 0
  }
}
```

## 13. Genel sistem özeti

`GET /reports/summary` → **200**

Yanıt:

```json
{
  "success": true,
  "data": {
    "total": 8,
    "completed": 2,
    "pending": 6,
    "completionRate": 25,
    "overdue": [],
    "byStatus": {
      "todo": 4,
      "in-progress": 2,
      "completed": 2
    },
    "byPriority": {
      "low": 2,
      "medium": 3,
      "high": 3
    },
    "byCategory": {
      "stock": 3,
      "order": 3,
      "general": 2
    },
    "byAssignee": {
      "ayse": 2,
      "mehmet": 2,
      "zeynep": 2,
      "emre": 2
    },
    "generatedAt": "…"
  }
}
```

## 14. Hata: doğrulama (400)

`POST /tasks` → **400**

İstek gövdesi:

```json
{
  "title": "ab",
  "priority": "acil"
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
    }
  ]
}
```

## 15. Hata: geçersiz id (400)

`GET /tasks/abc` → **400**

Yanıt:

```json
{
  "success": false,
  "message": "Geçersiz görev id'si: \"abc\" (pozitif tam sayı olmalı)"
}
```

## 16. Hata: görev yok (404)

`GET /tasks/9999` → **404**

Yanıt:

```json
{
  "success": false,
  "message": "9999 numaralı görev bulunamadı"
}
```

## 17. Hata: bozuk JSON (400)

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

