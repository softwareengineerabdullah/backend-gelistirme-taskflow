# TaskFlow · Veri Modeli Tasarımı

Yönergedeki senaryo: *"Bir yazılım şirketi, ekip içerisindeki görevleri, projeleri ve çalışanların sorumluluklarını takip etmek istemektedir."* Bu cümleden üç varlık çıkar: **Çalışan** (`members`), **Proje** (`projects`) ve **Görev** (`tasks`). Bu belge, kod yazılmadan önce verilen veri modeli kararlarını ve gerekçelerini anlatır.

Örnek şirket hayali **Meridyen Yazılım**'dır: 6 kişilik ekip (biri ayrılmış, pasif), müşterilere yapılan 4 proje ve bu projelere dağılmış 16 görev. Örnek veri `src/data/seed.json` dosyasındadır.

## 1. İlişki şeması

```mermaid
erDiagram
    MEMBERS ||--o{ PROJECTS : "sorumlusu (owner)"
    MEMBERS ||--o{ TASKS : "atanan (assignee)"
    PROJECTS |o--o{ TASKS : "içerir (projectId)"

    MEMBERS {
        int id PK
        string username UK "küçük harf, 2-30"
        string fullName
        string role "manager | designer | developer | tester | marketing"
        string email UK
        boolean active
    }
    PROJECTS {
        int id PK
        string name
        string client
        string description
        string status "planning | active | on-hold | completed"
        string owner FK "members.username"
        date startDate
        date dueDate
    }
    TASKS {
        int id PK
        string title
        string description
        string status "todo | in-progress | review | completed"
        string priority "low | medium | high"
        string assignee FK "members.username"
        int projectId FK "projects.id, boş olabilir"
        string category "design | development | testing | content | general"
        date dueDate
    }
```

- Bir çalışanın birden çok görevi ve birden çok projesi olabilir.
- Bir projede birden çok görev olabilir.
- Bir görev en fazla bir projeye bağlıdır. Projesiz görev olabilir (ör. ekip içi genel iş).
- Her kayıtta `createdAt` ve `updatedAt` (ISO 8601) alanları vardır. Bunları sunucu yazar; istemci gönderemez.

## 2. Alanlar ve kurallar

### Görev (`tasks`)

| Alan | Tip | Zorunlu | Varsayılan | Kural |
|---|---|---|---|---|
| `id` | sayı | otomatik | | En büyük id + 1 |
| `title` | metin | **evet** | | 3–100 karakter, baş/son boşluk kırpılır |
| `description` | metin | | `""` | En fazla 500 karakter |
| `status` | metin | | `todo` | `todo` · `in-progress` · `review` · `completed` |
| `priority` | metin | | `medium` | `low` · `medium` · `high` |
| `assignee` | metin | **evet** | | Ekipte kayıtlı ve **aktif** bir çalışanın kullanıcı adı |
| `projectId` | sayı / `null` | | `null` | Verilirse var olan bir proje olmalı |
| `category` | metin | | `general` | `design` · `development` · `testing` · `content` · `general` |
| `dueDate` | tarih / `null` | | `null` | `YYYY-AA-GG`, takvimde var olan bir gün (`2026-02-30` reddedilir) |

### Proje (`projects`)

| Alan | Tip | Zorunlu | Varsayılan | Kural |
|---|---|---|---|---|
| `id` | sayı | otomatik | | |
| `name` | metin | **evet** | | 3–100 karakter |
| `client` | metin | **evet** | | 2–80 karakter |
| `description` | metin | | `""` | En fazla 500 karakter |
| `status` | metin | | `planning` | `planning` · `active` · `on-hold` · `completed` |
| `owner` | metin | **evet** | | Ekipte kayıtlı bir çalışanın kullanıcı adı |
| `startDate` | tarih / `null` | | `null` | `YYYY-AA-GG` |
| `dueDate` | tarih / `null` | | `null` | `YYYY-AA-GG`, `startDate`ten önce olamaz |

Projeler okunurken şu alanlar görevlerden **hesaplanarak** eklenir: `totalTasks`, `completedTasks`, `progress` (yüzde) ve `overdueTasks`. Bu değerler veri dosyasında tutulmaz.

### Çalışan (`members`)

| Alan | Tip | Zorunlu | Varsayılan | Kural |
|---|---|---|---|---|
| `id` | sayı | otomatik | | |
| `username` | metin | **evet** | | 2–30 karakter, harf/rakam/`.`/`_`/`-`, küçük harfe çevrilir, **benzersiz** |
| `fullName` | metin | **evet** | | 3–60 karakter |
| `role` | metin | **evet** | | `manager` · `designer` · `developer` · `tester` · `marketing` |
| `email` | metin | **evet** | | Geçerli e-posta, küçük harfe çevrilir, **benzersiz** |
| `active` | mantıksal | | `true` | `true` / `false` |

Çalışanlar okunurken iş yükü eklenir: `openTasks`, `completedTasks`, `highPriorityOpen`, `overdueTasks`.

## 3. İş kuralları

Yönergedeki "çalışanların sorumluluklarını takip etme" ihtiyacı, verinin tutarlı kalmasını gerektirir. Bu yüzden ilişkiler kodda korunur:

| # | Kural | İhlal edilirse |
|---|---|---|
| K1 | Görev yalnızca ekipte kayıtlı bir çalışana atanabilir. | 400, `field: assignee` |
| K2 | Pasif (ayrılmış) çalışana yeni görev atanamaz. | 400, "artık aktif değil" |
| K3 | Görevin `projectId` değeri var olan bir projeyi göstermeli. | 400, `field: projectId` |
| K4 | Projenin sorumlusu ekipte kayıtlı olmalı. | 400, `field: owner` |
| K5 | Proje bitiş tarihi başlangıçtan önce olamaz. | 400, `field: dueDate` |
| K6 | Kullanıcı adı ve e-posta ekip içinde benzersizdir. | 409 Çakışma |
| K7 | Görevi olan proje silinemez; görevler sahipsiz kalmasın. | 409, kaç görev olduğu yazar |
| K8 | Görevi veya projesi olan çalışan silinemez. Önerilen yol `PATCH { "active": false }`. Geçmiş kayıtlar böylece korunur. | 409, çözüm önerisiyle |
| K9 | Çalışanın kullanıcı adı değişirse görevlerindeki `assignee` ve projelerindeki `owner` da güncellenir. | (otomatik) |

## 4. Tasarım kararları

| Karar | Seçenekler | Seçilen ve neden |
|---|---|---|
| Veri nerede tutulacak? | Bellek · JSON dosyası · Veritabanı | **Tek JSON dosyası** (`src/data/db.json`). Eğitim kapsamı "JSON işlemleri". Sunucu kapanıp açılınca veri kaybolmaz, kurulum gerektirmez. Dosyaya önce geçici bir kopya yazılıp sonra adı değiştirildiği için yarıda kalan bir yazma asıl dosyayı bozmaz. |
| Görevi çalışana neyle bağlamalı? | `memberId` (sayı) · `username` (metin) | **`username`.** Yönergedeki örnek uç `GET /tasks/assignee/musa` bir isim kullanıyor. Okunabilir, Postman'de elle yazması kolay. Bedeli: kullanıcı adı değişirse bağlı kayıtlar güncellenmeli (K9). |
| Bağlı kaydı olan proje/çalışan silinince ne olsun? | Zincirleme silme · Boşa çıkarma · Reddetme | **Reddetme (409).** Zincirleme silme yanlışlıkla iş geçmişini yok eder. Reddetmek kullanıcıya ne yapması gerektiğini söyler. |
| Ayrılan çalışan | Silme · Pasif yapma | **Pasif yapma.** Tamamlanmış görevler kimin yaptığı bilgisini korur. |
| İlerleme yüzdesi | Alanda saklamak · Okurken hesaplamak | **Okurken hesaplamak.** Saklanan değer görevler değiştikçe eskir. |
| Doğrulama | Her kaynağa ayrı kod · Ortak motor + şema | **Ortak motor** (`middlewares/validate.js`) ve kaynak başına şema (`validation/schemas.js`). Üç kaynak aynı kurallarla ve aynı hata biçimiyle doğrulanır. |

## 5. Veri dosyasının yapısı

```jsonc
{
  "members":  [ { "id": 3, "username": "zeynep", "fullName": "Zeynep Demir", "role": "developer", "email": "zeynep@meridyen.example", "active": true, "createdAt": "…", "updatedAt": "…" } ],
  "projects": [ { "id": 1, "name": "Teknik servis takip paneli", "client": "Anadolu GSM Teknik Servis", "status": "active", "owner": "abdullah", "startDate": "2026-11-25", "dueDate": "2026-12-14", … } ],
  "tasks":    [ { "id": 2, "title": "Servis kaydı CRUD akışını kodla", "status": "in-progress", "priority": "high", "assignee": "zeynep", "projectId": 1, "category": "development", "dueDate": "2026-12-05", … } ]
}
```

`npm run seed` bu dosyayı örnek veriye döndürür.
