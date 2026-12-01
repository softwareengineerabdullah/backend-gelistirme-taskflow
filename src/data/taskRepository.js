// Veri erişim katmanı: görevleri bir JSON dosyasında saklar.
// Controller'lar dosya sistemini bilmez, yalnızca bu modülü kullanır.
const fs = require('node:fs');
const path = require('node:path');

const DATA_FILE = process.env.TASKS_FILE || path.join(__dirname, 'tasks.json');
const SEED_FILE = path.join(__dirname, 'seed.json');

let tasks = null; // bellekteki kopya (ilk okumada doldurulur)

function load() {
  if (tasks) return tasks;
  // İlk çalıştırmada veri dosyası yoksa örnek veriden oluşturulur.
  if (!fs.existsSync(DATA_FILE)) fs.copyFileSync(SEED_FILE, DATA_FILE);
  try {
    tasks = JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
    if (!Array.isArray(tasks)) throw new Error('Veri dosyası bir dizi değil');
  } catch (err) {
    console.warn(`[repo] ${DATA_FILE} okunamadı, boş liste ile başlanıyor: ${err.message}`);
    tasks = [];
  }
  return tasks;
}

// Önce geçici dosyaya yazıp sonra adını değiştirir; yazma yarıda kesilirse asıl dosya bozulmaz.
function persist() {
  const tmp = `${DATA_FILE}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(tasks, null, 2));
  fs.renameSync(tmp, DATA_FILE);
}

function nextId() {
  return load().reduce((max, t) => Math.max(max, t.id), 0) + 1;
}

function findAll() {
  return [...load()];
}

function findById(id) {
  return load().find((t) => t.id === id) || null;
}

function create(fields) {
  const now = new Date().toISOString();
  // Alanlar her zaman aynı sırada tutulur; JSON çıktısı okunaklı kalır.
  const { title, description, status, priority, assignee, category, dueDate } = fields;
  const task = { id: nextId(), title, description, status, priority, assignee, category, dueDate, createdAt: now, updatedAt: now };
  load().push(task);
  persist();
  return task;
}

function update(id, fields) {
  const task = findById(id);
  if (!task) return null;
  Object.assign(task, fields, { id: task.id, createdAt: task.createdAt, updatedAt: new Date().toISOString() });
  persist();
  return task;
}

function remove(id) {
  const list = load();
  const index = list.findIndex((t) => t.id === id);
  if (index === -1) return null;
  const [deleted] = list.splice(index, 1);
  persist();
  return deleted;
}

module.exports = { findAll, findById, create, update, remove };
