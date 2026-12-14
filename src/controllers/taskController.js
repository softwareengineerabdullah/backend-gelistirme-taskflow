const { tasks, members, projects } = require('../data/repositories');
const ApiError = require('../utils/ApiError');
const { TASK_STATUSES, PRIORITIES, TASK_CATEGORIES } = require('../utils/constants');
const { checkEnum, positiveInt, paginate, trLower } = require('../utils/query');

const SORTABLE = ['id', 'title', 'priority', 'status', 'dueDate', 'createdAt', 'updatedAt'];

function checkRelations(values) {
  const errors = [];
  if (values.assignee !== undefined) {
    const member = members.findOne((m) => m.username === values.assignee);
    if (!member) errors.push({ field: 'assignee', message: `"${values.assignee}" adında bir ekip üyesi yok (bkz. GET /members)` });
    else if (!member.active) errors.push({ field: 'assignee', message: `${member.fullName} artık aktif değil; görev atanamaz` });
  }
  if (values.projectId !== undefined && values.projectId !== null && !projects.findById(values.projectId)) {
    errors.push({ field: 'projectId', message: `${values.projectId} numaralı proje yok (bkz. GET /projects)` });
  }
  if (errors.length) throw new ApiError(400, 'Doğrulama hatası', errors);
}

function notFound(id) {
  return new ApiError(404, `${id} numaralı görev bulunamadı`);
}

function listTasks(req, res) {
  const { status, priority, category, assignee, projectId } = req.query;
  checkEnum('status', status, TASK_STATUSES);
  checkEnum('priority', priority, PRIORITIES);
  checkEnum('category', category, TASK_CATEGORIES);
  const pid = projectId === undefined ? undefined : positiveInt('projectId', projectId);

  let list = tasks.findAll();
  if (status) list = list.filter((t) => t.status === status);
  if (priority) list = list.filter((t) => t.priority === priority);
  if (category) list = list.filter((t) => t.category === category);
  if (assignee) list = list.filter((t) => t.assignee === assignee.toLowerCase());
  if (pid) list = list.filter((t) => t.projectId === pid);

  const { data, meta } = paginate(list, req.query, SORTABLE);
  res.json({ success: true, count: data.length, meta, data });
}

function searchTasks(req, res) {
  const keyword = (req.query.keyword || '').trim();
  if (keyword.length < 2) throw new ApiError(400, 'keyword en az 2 karakter olmalı (ör. /tasks/search?keyword=ödeme)');

  const needle = trLower(keyword);
  const list = tasks.filter((t) => trLower(`${t.title} ${t.description}`).includes(needle));
  const { data, meta } = paginate(list, req.query, SORTABLE);
  res.json({ success: true, keyword, count: data.length, meta, data });
}

function tasksByAssignee(req, res) {
  const name = req.params.name.toLowerCase();
  const list = tasks.filter((t) => t.assignee === name);
  const { data, meta } = paginate(list, req.query, SORTABLE);
  res.json({ success: true, assignee: name, count: data.length, meta, data });
}

function getTask(req, res) {
  const task = tasks.findById(req.id);
  if (!task) throw notFound(req.id);
  res.json({ success: true, data: task });
}

function createTask(req, res) {
  checkRelations(req.validated);
  const task = tasks.create(req.validated);
  res.status(201).location(`/tasks/${task.id}`).json({ success: true, message: 'Görev oluşturuldu', data: task });
}

function updateTask(req, res) {
  if (!tasks.findById(req.id)) throw notFound(req.id);
  checkRelations(req.validated);
  const task = tasks.update(req.id, req.validated);
  res.json({ success: true, message: 'Görev güncellendi', data: task });
}

function deleteTask(req, res) {
  const task = tasks.remove(req.id);
  if (!task) throw notFound(req.id);
  res.json({ success: true, message: 'Görev silindi', data: task });
}

module.exports = { listTasks, searchTasks, tasksByAssignee, getTask, createTask, updateTask, deleteTask, SORTABLE };
