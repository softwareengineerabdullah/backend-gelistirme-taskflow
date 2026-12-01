// Görev Yönetim Modülü: CRUD + filtreleme, arama, sayfalama, sıralama
const repo = require('../data/taskRepository');
const ApiError = require('../utils/ApiError');
const { STATUSES, PRIORITIES, CATEGORIES } = require('../utils/constants');

const SORTABLE = ['id', 'title', 'priority', 'dueDate', 'createdAt', 'updatedAt'];
const PRIORITY_RANK = { low: 1, medium: 2, high: 3 };

function checkEnum(name, value, allowed) {
  if (value !== undefined && !allowed.includes(value)) {
    throw new ApiError(400, `Geçersiz ${name} filtresi: "${value}". İzin verilenler: ${allowed.join(', ')}`);
  }
}

function positiveInt(name, value, fallback, max = Infinity) {
  if (value === undefined) return fallback;
  const n = Number(value);
  if (!Number.isInteger(n) || n < 1 || n > max) {
    throw new ApiError(400, `${name} 1${max === Infinity ? ' veya daha büyük' : `-${max} arası`} bir tam sayı olmalı`);
  }
  return n;
}

function compare(a, b, field) {
  if (field === 'priority') return PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority];
  const x = a[field];
  const y = b[field];
  if (x === y) return 0;
  if (x === null || x === undefined) return 1; // boş değerler sona
  if (y === null || y === undefined) return -1;
  return typeof x === 'number' ? x - y : String(x).localeCompare(String(y), 'tr');
}

// Ortak: liste + sayfalama/sıralama meta bilgisi
function paginate(list, query) {
  let sortField = query.sort || 'id';
  let order = query.order;
  if (sortField.startsWith('-')) {
    sortField = sortField.slice(1);
    order = order || 'desc';
  }
  order = order || 'asc';
  if (!SORTABLE.includes(sortField)) throw new ApiError(400, `sort şunlardan biri olmalı: ${SORTABLE.join(', ')}`);
  if (!['asc', 'desc'].includes(order)) throw new ApiError(400, 'order "asc" veya "desc" olmalı');

  const page = positiveInt('page', query.page, 1);
  const limit = positiveInt('limit', query.limit, 10, 100);

  const sorted = [...list].sort((a, b) => compare(a, b, sortField) * (order === 'desc' ? -1 : 1));
  const total = sorted.length;
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const data = sorted.slice((page - 1) * limit, page * limit);

  return { data, meta: { total, page, limit, totalPages, sort: sortField, order } };
}

// GET /tasks?status=&priority=&category=&assignee=&page=&limit=&sort=&order=
function listTasks(req, res) {
  const { status, priority, category, assignee } = req.query;
  checkEnum('status', status, STATUSES);
  checkEnum('priority', priority, PRIORITIES);
  checkEnum('category', category, CATEGORIES);

  let list = repo.findAll();
  if (status) list = list.filter((t) => t.status === status);
  if (priority) list = list.filter((t) => t.priority === priority);
  if (category) list = list.filter((t) => t.category === category);
  if (assignee) list = list.filter((t) => t.assignee === assignee.toLowerCase());

  const { data, meta } = paginate(list, req.query);
  res.json({ success: true, count: data.length, meta, data });
}

// GET /tasks/search?keyword=backend → başlık ve açıklamada arar (Türkçe büyük/küçük harf duyarsız)
function searchTasks(req, res) {
  const keyword = (req.query.keyword || '').trim();
  if (keyword.length < 2) throw new ApiError(400, 'keyword en az 2 karakter olmalı (ör. /tasks/search?keyword=stok)');

  const needle = keyword.toLocaleLowerCase('tr');
  const list = repo.findAll().filter((t) => `${t.title} ${t.description}`.toLocaleLowerCase('tr').includes(needle));
  const { data, meta } = paginate(list, req.query);
  res.json({ success: true, keyword, count: data.length, meta, data });
}

// GET /tasks/assignee/:name → bir çalışanın görevleri
function tasksByAssignee(req, res) {
  const name = req.params.name.toLowerCase();
  const list = repo.findAll().filter((t) => t.assignee === name);
  const { data, meta } = paginate(list, req.query);
  res.json({ success: true, assignee: name, count: data.length, meta, data });
}

// GET /tasks/:id
function getTask(req, res) {
  const task = repo.findById(req.taskId);
  if (!task) throw new ApiError(404, `${req.taskId} numaralı görev bulunamadı`);
  res.json({ success: true, data: task });
}

// POST /tasks
function createTask(req, res) {
  const task = repo.create(req.validated);
  res.status(201).location(`/tasks/${task.id}`).json({ success: true, message: 'Görev oluşturuldu', data: task });
}

// PUT /tasks/:id → görevi bütünüyle günceller (gönderilmeyen alanlar varsayılana döner)
// PATCH /tasks/:id → yalnızca gönderilen alanları günceller
function updateTask(req, res) {
  const task = repo.update(req.taskId, req.validated);
  if (!task) throw new ApiError(404, `${req.taskId} numaralı görev bulunamadı`);
  res.json({ success: true, message: 'Görev güncellendi', data: task });
}

// DELETE /tasks/:id
function deleteTask(req, res) {
  const task = repo.remove(req.taskId);
  if (!task) throw new ApiError(404, `${req.taskId} numaralı görev bulunamadı`);
  res.json({ success: true, message: 'Görev silindi', data: task });
}

module.exports = { listTasks, searchTasks, tasksByAssignee, getTask, createTask, updateTask, deleteTask };
