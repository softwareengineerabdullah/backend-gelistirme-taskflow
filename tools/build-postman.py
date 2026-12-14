import json
from urllib.parse import urlsplit

def req(name, method, path, tests, body=None, desc=""):
    u = urlsplit(path)
    url = {"raw": "{{baseUrl}}" + path, "host": ["{{baseUrl}}"], "path": [p for p in u.path.split("/") if p]}
    if u.query:
        url["query"] = [{"key": k, "value": v} for k, _, v in (q.partition("=") for q in u.query.split("&"))]
    r = {"method": method, "header": [], "url": url, "description": desc}
    if body is not None:
        r["header"] = [{"key": "Content-Type", "value": "application/json"}]
        r["body"] = {"mode": "raw", "raw": json.dumps(body, ensure_ascii=False, indent=2), "options": {"raw": {"language": "json"}}}
    return {"name": name, "event": [{"listen": "test", "script": {"type": "text/javascript", "exec": tests}}], "request": r}

def status(code): return f'pm.test("Durum kodu {code}", () => pm.response.to.have.status({code}));'
OK = 'pm.test("success: true", () => pm.expect(pm.response.json().success).to.eql(true));'
FAIL = 'pm.test("success: false + message", () => { const b = pm.response.json(); pm.expect(b.success).to.eql(false); pm.expect(b.message).to.be.a("string"); });'
D = "const d = pm.response.json().data;"

crud = [
  req("Görev Ekle", "POST", "/tasks", [status(201), OK, D, 'pm.collectionVariables.set("taskId", d.id);',
      'pm.test("Görev alanları ve varsayılanlar", () => { pm.expect(d.title).to.eql("Servis fişine garanti notu ekle"); pm.expect(d.status).to.eql("todo"); pm.expect(d.projectId).to.eql(1); });',
      'pm.test("Location başlığı", () => pm.expect(pm.response.headers.get("Location")).to.eql("/tasks/" + d.id));'],
      {"title": "Servis fişine garanti notu ekle", "description": "Fişin altına 3 aylık işçilik garantisi metni eklenecek.", "priority": "high", "assignee": "elif", "projectId": 1, "category": "design", "dueDate": "2026-12-10"},
      "Yeni görev. Zorunlu: title, assignee (aktif bir ekip üyesi). projectId verilirse proje var olmalı."),
  req("Görevleri Listele", "GET", "/tasks", [status(200), OK, 'pm.test("data dizi + meta", () => { const b = pm.response.json(); pm.expect(b.data).to.be.an("array"); pm.expect(b.meta.total).to.be.above(0); });']),
  req("Görev Detayı", "GET", "/tasks/{{taskId}}", [status(200), OK, D, 'pm.test("Doğru görev", () => pm.expect(d.id).to.eql(Number(pm.collectionVariables.get("taskId"))));']),
  req("Görev Güncelle (PUT)", "PUT", "/tasks/{{taskId}}", [status(200), OK, D, 'pm.test("Bütünüyle değişti", () => { pm.expect(d.assignee).to.eql("zeynep"); pm.expect(d.status).to.eql("in-progress"); pm.expect(d.category).to.eql("development"); });'],
      {"title": "Servis fişine garanti notu ve QR ekle", "description": "Garanti metni + müşteri takip QR kodu.", "status": "in-progress", "priority": "high", "assignee": "zeynep", "projectId": 1, "category": "development", "dueDate": "2026-12-11"}),
  req("Durumu Güncelle (PATCH)", "PATCH", "/tasks/{{taskId}}", [status(200), OK, D, 'pm.test("Yalnızca status değişti", () => { pm.expect(d.status).to.eql("review"); pm.expect(d.assignee).to.eql("zeynep"); });'], {"status": "review"}),
  req("Görev Sil", "DELETE", "/tasks/{{taskId}}", [status(200), OK, 'pm.test("Silindi mesajı", () => pm.expect(pm.response.json().message).to.eql("Görev silindi"));']),
  req("Silinen Görevi Getir → 404", "GET", "/tasks/{{taskId}}", [status(404), FAIL]),
]
errors = [
  req("Eksik/Hatalı Alanlar → 400", "POST", "/tasks", [status(400), FAIL,
      'pm.test("Alan bazlı hatalar", () => { const f = pm.response.json().errors.map(e => e.field); ["title","assignee","priority","dueDate"].forEach(x => pm.expect(f).to.include(x)); });'],
      {"title": "ab", "priority": "acil", "dueDate": "2026-02-30"}),
  req("Olmayan Çalışana Görev → 400", "POST", "/tasks", [status(400), FAIL,
      'pm.test("assignee ve projectId hatası", () => { const f = pm.response.json().errors.map(e => e.field); pm.expect(f).to.include.members(["assignee","projectId"]); });'],
      {"title": "Sahipsiz görev", "assignee": "hayalet", "projectId": 999}),
  req("Geçersiz ID → 400", "GET", "/tasks/abc", [status(400), FAIL]),
  req("Olmayan Görev → 404", "GET", "/tasks/9999", [status(404), FAIL]),
  req("Olmayan Endpoint → 404", "GET", "/olmayan-adres", [status(404), FAIL]),
]
lists = [
  req("Duruma Göre", "GET", "/tasks?status=in-progress", [status(200), 'pm.test("Hepsi in-progress", () => pm.response.json().data.forEach(t => pm.expect(t.status).to.eql("in-progress")));']),
  req("Proje + Önceliğe Göre", "GET", "/tasks?projectId=1&priority=high", [status(200), 'pm.test("Hepsi proje 1 ve high", () => pm.response.json().data.forEach(t => { pm.expect(t.projectId).to.eql(1); pm.expect(t.priority).to.eql("high"); }));']),
  req("Görev Arama", "GET", "/tasks/search?keyword=QR", [status(200), 'pm.test("Sonuçlar QR içeriyor", () => { const d = pm.response.json().data; pm.expect(d.length).to.be.above(0); d.forEach(t => pm.expect((t.title + " " + t.description).toLocaleLowerCase("tr")).to.include("qr")); });']),
  req("Çalışana Göre", "GET", "/tasks/assignee/zeynep", [status(200), 'pm.test("Hepsi zeynep", () => pm.response.json().data.forEach(t => pm.expect(t.assignee).to.eql("zeynep")));']),
  req("Sayfalama", "GET", "/tasks?page=2&limit=5", [status(200), 'pm.test("meta doğru", () => { const m = pm.response.json().meta; pm.expect(m.page).to.eql(2); pm.expect(m.limit).to.eql(5); pm.expect(pm.response.json().data.length).to.be.at.most(5); });']),
  req("Sıralama (yeniden eskiye)", "GET", "/tasks?sort=-createdAt&limit=100", [status(200), 'pm.test("createdAt azalan", () => { const d = pm.response.json().data.map(t => t.createdAt); pm.expect(d).to.eql([...d].sort().reverse()); });']),
]
reports = [
  req("Tamamlanan Görev Sayısı", "GET", "/reports/completed", [status(200), D, 'pm.test("completed sayı", () => pm.expect(d.completed).to.be.a("number"));']),
  req("Bekleyen Görev Sayısı", "GET", "/reports/pending", [status(200), D, 'pm.test("pending + kırılım", () => { pm.expect(d.pending).to.be.a("number"); pm.expect(d.byStatus).to.have.property("review"); });']),
  req("Genel Sistem Özeti", "GET", "/reports/summary", [status(200), D, 'pm.test("Toplam tutarlı", () => pm.expect(d.completed + d.pending).to.eql(d.total));', 'pm.test("Proje ve ekip özeti", () => { pm.expect(d.projects.total).to.be.above(0); pm.expect(d.team.active).to.be.above(0); });']),
  req("Ekip İş Yükü", "GET", "/reports/workload", [status(200), 'pm.test("En yoğundan en aza", () => { const c = pm.response.json().data.map(m => m.openTasks); pm.expect(c).to.eql([...c].sort((a, b) => b - a)); });']),
]
projects = [
  req("Proje Ekle", "POST", "/projects", [status(201), OK, D, 'pm.collectionVariables.set("projectId", d.id);', 'pm.test("Varsayılan durum planning", () => pm.expect(d.status).to.eql("planning"));'],
      {"name": "Selçuk Kırtasiye stok uygulaması", "client": "Selçuk Kırtasiye", "description": "Barkodla stok sayımı ve kritik stok uyarısı.", "owner": "abdullah", "startDate": "2026-12-16", "dueDate": "2027-01-20"}),
  req("Projeleri Listele (ilerlemeyle)", "GET", "/projects", [status(200), OK, 'pm.test("Her projede progress var", () => pm.response.json().data.forEach(p => pm.expect(p.progress).to.be.within(0, 100)));']),
  req("Projeye Görev Ekle", "POST", "/tasks", [status(201), 'pm.collectionVariables.set("projectTaskId", pm.response.json().data.id);'],
      {"title": "Barkod okuyucu denemesi", "assignee": "mert", "projectId": "{{projectId}}", "category": "development"}),
  req("Proje Detayı", "GET", "/projects/{{projectId}}", [status(200), D, 'pm.test("1 görev, %0 ilerleme", () => { pm.expect(d.totalTasks).to.eql(1); pm.expect(d.progress).to.eql(0); });']),
  req("Projenin Görevleri", "GET", "/projects/{{projectId}}/tasks", [status(200), 'pm.test("1 görev", () => pm.expect(pm.response.json().count).to.eql(1));']),
  req("Proje Durumu (PATCH)", "PATCH", "/projects/{{projectId}}", [status(200), D, 'pm.test("active", () => pm.expect(d.status).to.eql("active"));'], {"status": "active"}),
  req("Görevi Olan Projeyi Sil → 409", "DELETE", "/projects/{{projectId}}", [status(409), FAIL]),
  req("Projenin Görevini Sil", "DELETE", "/tasks/{{projectTaskId}}", [status(200)]),
  req("Projeyi Sil", "DELETE", "/projects/{{projectId}}", [status(200), OK]),
]
members = [
  req("Çalışan Ekle", "POST", "/members", [status(201), OK, D, 'pm.collectionVariables.set("memberId", d.id);', 'pm.test("Küçük harfe çevrildi, aktif", () => { pm.expect(d.username).to.eql("selin"); pm.expect(d.active).to.eql(true); });'],
      {"username": "Selin", "fullName": "Selin Yıldız", "role": "designer", "email": "selin@meridyen.example"}),
  req("Aynı Kullanıcı Adı → 409", "POST", "/members", [status(409), FAIL],
      {"username": "selin", "fullName": "Başka Selin", "role": "tester", "email": "baska@meridyen.example"}),
  req("Çalışanları Listele (role=developer)", "GET", "/members?role=developer", [status(200), 'pm.test("Hepsi developer", () => pm.response.json().data.forEach(m => pm.expect(m.role).to.eql("developer")));']),
  req("Çalışanın Görevleri", "GET", "/members/3/tasks", [status(200), 'pm.test("Hepsi zeynep", () => pm.response.json().data.forEach(t => pm.expect(t.assignee).to.eql("zeynep")));']),
  req("Pasif Yap (PATCH)", "PATCH", "/members/{{memberId}}", [status(200), D, 'pm.test("active: false", () => pm.expect(d.active).to.eql(false));'], {"active": False}),
  req("Pasif Çalışana Görev → 400", "POST", "/tasks", [status(400), 'pm.test("aktif değil mesajı", () => pm.expect(pm.response.json().errors[0].message).to.include("aktif değil"));'],
      {"title": "Yeni ikon seti", "assignee": "selin"}),
  req("Görevi Olan Çalışanı Sil → 409", "DELETE", "/members/2", [status(409), FAIL]),
  req("Çalışanı Sil", "DELETE", "/members/{{memberId}}", [status(200), OK]),
]

col = {
  "info": {"name": "TaskFlow API", "description": "Meridyen Yazılım için Görev ve Proje Yönetim Sistemi. Klasörleri sırayla çalıştırın: istekler oluşturdukları kaydın id'sini değişkene yazar ve sonunda kendi açtıkları kayıtları siler.",
           "schema": "https://schema.getpostman.com/json/collection/v2.1.0/collection.json"},
  "variable": [{"key": "baseUrl", "value": "http://localhost:3000"}, {"key": "taskId", "value": ""}, {"key": "projectId", "value": ""}, {"key": "projectTaskId", "value": ""}, {"key": "memberId", "value": ""}],
  "item": [
    {"name": "1 · Görev CRUD (Zorunlu)", "item": crud},
    {"name": "2 · Hata Senaryoları (Validation)", "item": errors},
    {"name": "3 · Filtreleme, Arama, Sayfalama", "item": lists},
    {"name": "4 · Raporlar", "item": reports},
    {"name": "5 · Projeler", "item": projects},
    {"name": "6 · Ekip (Çalışanlar)", "item": members},
  ],
}
txt = json.dumps(col, ensure_ascii=False, indent=2).replace('\\"{{projectId}}\\"', '{{projectId}}')
open("postman/TaskFlow.postman_collection.json", "w").write(txt + "\n")
n = sum(len(f["item"]) for f in col["item"])
t = sum(sum(sum(1 for line in i["event"][0]["script"]["exec"] if line.startswith("pm.test")) for i in f["item"]) for f in col["item"])
print(f"{n} istek, {t} test")
