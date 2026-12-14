const { members, tasks, projects } = require('../data/repositories');
const ApiError = require('../utils/ApiError');
const { ROLES } = require('../utils/constants');
const { checkEnum, paginate, isOverdue } = require('../utils/query');
const { SORTABLE: TASK_SORTABLE } = require('./taskController');

const SORTABLE = ['id', 'username', 'fullName', 'role', 'createdAt'];

function notFound(id) {
  return new ApiError(404, `${id} numaralı çalışan bulunamadı`);
}

function checkUnique(values, selfId) {
  const errors = [];
  if (values.username && members.findOne((m) => m.username === values.username && m.id !== selfId)) {
    errors.push({ field: 'username', message: `"${values.username}" kullanıcı adı zaten kullanılıyor` });
  }
  if (values.email && members.findOne((m) => m.email === values.email && m.id !== selfId)) {
    errors.push({ field: 'email', message: `${values.email} adresi zaten kayıtlı` });
  }
  if (errors.length) throw new ApiError(409, 'Çakışma', errors);
}

function workloadOf(member) {
  const own = tasks.filter((t) => t.assignee === member.username);
  const open = own.filter((t) => t.status !== 'completed');
  return {
    openTasks: open.length,
    completedTasks: own.length - open.length,
    highPriorityOpen: open.filter((t) => t.priority === 'high').length,
    overdueTasks: open.filter(isOverdue).length,
  };
}

function listMembers(req, res) {
  const { role, active } = req.query;
  checkEnum('role', role, ROLES);
  checkEnum('active', active, ['true', 'false']);

  let list = members.findAll();
  if (role) list = list.filter((m) => m.role === role);
  if (active) list = list.filter((m) => String(m.active) === active);

  const { data, meta } = paginate(list, req.query, SORTABLE);
  res.json({ success: true, count: data.length, meta, data: data.map((m) => ({ ...m, ...workloadOf(m) })) });
}

function getMember(req, res) {
  const member = members.findById(req.id);
  if (!member) throw notFound(req.id);
  res.json({ success: true, data: { ...member, ...workloadOf(member) } });
}

function memberTasks(req, res) {
  const member = members.findById(req.id);
  if (!member) throw notFound(req.id);
  const { data, meta } = paginate(tasks.filter((t) => t.assignee === member.username), req.query, TASK_SORTABLE);
  res.json({ success: true, member: { id: member.id, username: member.username, fullName: member.fullName }, count: data.length, meta, data });
}

function createMember(req, res) {
  checkUnique(req.validated);
  const member = members.create(req.validated);
  res.status(201).location(`/members/${member.id}`).json({ success: true, message: 'Çalışan eklendi', data: member });
}

function updateMember(req, res) {
  const current = members.findById(req.id);
  if (!current) throw notFound(req.id);
  checkUnique(req.validated, current.id);

  const renamed = req.validated.username && req.validated.username !== current.username;
  const member = members.update(req.id, req.validated);
  if (renamed) {
    tasks.filter((t) => t.assignee === current.username).forEach((t) => tasks.update(t.id, { assignee: member.username }));
    projects.filter((p) => p.owner === current.username).forEach((p) => projects.update(p.id, { owner: member.username }));
  }
  res.json({ success: true, message: 'Çalışan güncellendi', data: member });
}

function deleteMember(req, res) {
  const member = members.findById(req.id);
  if (!member) throw notFound(req.id);
  const taskCount = tasks.filter((t) => t.assignee === member.username).length;
  const projectCount = projects.filter((p) => p.owner === member.username).length;
  if (taskCount || projectCount) {
    throw new ApiError(
      409,
      `${member.fullName} üzerinde ${taskCount} görev ve ${projectCount} proje sorumluluğu var. Silmek yerine PATCH /members/${member.id} { "active": false } ile pasif yapın.`,
    );
  }
  members.remove(req.id);
  res.json({ success: true, message: 'Çalışan silindi', data: member });
}

module.exports = { listMembers, getMember, memberTasks, createMember, updateMember, deleteMember };
