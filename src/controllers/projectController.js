const { projects, tasks, members } = require('../data/repositories');
const ApiError = require('../utils/ApiError');
const { PROJECT_STATUSES } = require('../utils/constants');
const { checkEnum, paginate, trLower, isOverdue } = require('../utils/query');
const { SORTABLE: TASK_SORTABLE } = require('./taskController');

const SORTABLE = ['id', 'name', 'client', 'status', 'startDate', 'dueDate', 'createdAt', 'updatedAt'];

function notFound(id) {
  return new ApiError(404, `${id} numaralı proje bulunamadı`);
}

function checkRelations(values) {
  const errors = [];
  if (values.owner !== undefined && !members.findOne((m) => m.username === values.owner)) {
    errors.push({ field: 'owner', message: `"${values.owner}" adında bir ekip üyesi yok (bkz. GET /members)` });
  }
  if (values.startDate && values.dueDate && values.dueDate < values.startDate) {
    errors.push({ field: 'dueDate', message: 'dueDate, startDate tarihinden önce olamaz' });
  }
  if (errors.length) throw new ApiError(400, 'Doğrulama hatası', errors);
}

function progressOf(project) {
  const list = tasks.filter((t) => t.projectId === project.id);
  const done = list.filter((t) => t.status === 'completed').length;
  return {
    totalTasks: list.length,
    completedTasks: done,
    progress: list.length ? Math.round((done / list.length) * 100) : 0,
    overdueTasks: list.filter(isOverdue).length,
  };
}

function listProjects(req, res) {
  const { status, client, q } = req.query;
  checkEnum('status', status, PROJECT_STATUSES);

  let list = projects.findAll();
  if (status) list = list.filter((p) => p.status === status);
  if (client) list = list.filter((p) => trLower(p.client).includes(trLower(client)));
  if (q) list = list.filter((p) => trLower(`${p.name} ${p.client} ${p.description}`).includes(trLower(q)));

  const { data, meta } = paginate(list, req.query, SORTABLE);
  res.json({ success: true, count: data.length, meta, data: data.map((p) => ({ ...p, ...progressOf(p) })) });
}

function getProject(req, res) {
  const project = projects.findById(req.id);
  if (!project) throw notFound(req.id);
  res.json({ success: true, data: { ...project, ...progressOf(project) } });
}

function projectTasks(req, res) {
  const project = projects.findById(req.id);
  if (!project) throw notFound(req.id);
  const { data, meta } = paginate(tasks.filter((t) => t.projectId === project.id), req.query, TASK_SORTABLE);
  res.json({ success: true, project: { id: project.id, name: project.name }, count: data.length, meta, data });
}

function createProject(req, res) {
  checkRelations(req.validated);
  const project = projects.create(req.validated);
  res.status(201).location(`/projects/${project.id}`).json({ success: true, message: 'Proje oluşturuldu', data: project });
}

function updateProject(req, res) {
  const current = projects.findById(req.id);
  if (!current) throw notFound(req.id);
  checkRelations({ ...current, ...req.validated });
  const project = projects.update(req.id, req.validated);
  res.json({ success: true, message: 'Proje güncellendi', data: project });
}

function deleteProject(req, res) {
  const project = projects.findById(req.id);
  if (!project) throw notFound(req.id);
  const linked = tasks.filter((t) => t.projectId === project.id).length;
  if (linked) {
    throw new ApiError(409, `"${project.name}" projesine bağlı ${linked} görev var; önce görevleri silin veya başka projeye taşıyın`);
  }
  projects.remove(req.id);
  res.json({ success: true, message: 'Proje silindi', data: project });
}

module.exports = { listProjects, getProject, projectTasks, createProject, updateProject, deleteProject };
