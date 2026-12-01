// Raporlama servisleri: görevler üzerinde sayma ve özetleme
const repo = require('../data/taskRepository');
const { STATUSES, PRIORITIES, CATEGORIES } = require('../utils/constants');

const today = () => new Date().toISOString().slice(0, 10);
const isOverdue = (t) => t.status !== 'completed' && t.dueDate && t.dueDate < today();

function countBy(list, key, keys) {
  const result = Object.fromEntries((keys || []).map((k) => [k, 0]));
  for (const t of list) result[t[key]] = (result[t[key]] || 0) + 1;
  return result;
}

// GET /reports/completed
function completedReport(req, res) {
  const list = repo.findAll().filter((t) => t.status === 'completed');
  res.json({ success: true, data: { completed: list.length, tasks: list.map(({ id, title, assignee }) => ({ id, title, assignee })) } });
}

// GET /reports/pending → tamamlanmamış (todo + in-progress) görevler
function pendingReport(req, res) {
  const list = repo.findAll().filter((t) => t.status !== 'completed');
  res.json({
    success: true,
    data: {
      pending: list.length,
      byStatus: { todo: list.filter((t) => t.status === 'todo').length, 'in-progress': list.filter((t) => t.status === 'in-progress').length },
      highPriority: list.filter((t) => t.priority === 'high').length,
      overdue: list.filter(isOverdue).length,
    },
  });
}

// GET /reports/summary → genel sistem özeti
function summaryReport(req, res) {
  const list = repo.findAll();
  const completed = list.filter((t) => t.status === 'completed').length;
  const pending = list.filter((t) => t.status !== 'completed');

  res.json({
    success: true,
    data: {
      total: list.length,
      completed,
      pending: pending.length,
      completionRate: list.length ? Math.round((completed / list.length) * 100) : 0,
      overdue: pending.filter(isOverdue).map(({ id, title, assignee, dueDate }) => ({ id, title, assignee, dueDate })),
      byStatus: countBy(list, 'status', STATUSES),
      byPriority: countBy(list, 'priority', PRIORITIES),
      byCategory: countBy(list, 'category', CATEGORIES),
      byAssignee: countBy(list, 'assignee'),
      generatedAt: new Date().toISOString(),
    },
  });
}

module.exports = { completedReport, pendingReport, summaryReport };
