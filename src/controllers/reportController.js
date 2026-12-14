const { tasks, projects, members } = require('../data/repositories');
const { TASK_STATUSES, PRIORITIES, TASK_CATEGORIES } = require('../utils/constants');
const { isOverdue } = require('../utils/query');

function countBy(list, key, keys) {
  const result = Object.fromEntries((keys || []).map((k) => [k, 0]));
  for (const t of list) result[t[key]] = (result[t[key]] || 0) + 1;
  return result;
}

function completedReport(req, res) {
  const list = tasks.filter((t) => t.status === 'completed');
  res.json({ success: true, data: { completed: list.length, tasks: list.map(({ id, title, assignee, projectId }) => ({ id, title, assignee, projectId })) } });
}

function pendingReport(req, res) {
  const list = tasks.filter((t) => t.status !== 'completed');
  res.json({
    success: true,
    data: {
      pending: list.length,
      byStatus: Object.fromEntries(TASK_STATUSES.filter((s) => s !== 'completed').map((s) => [s, list.filter((t) => t.status === s).length])),
      highPriority: list.filter((t) => t.priority === 'high').length,
      overdue: list.filter(isOverdue).length,
    },
  });
}

function summaryReport(req, res) {
  const list = tasks.findAll();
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
      byStatus: countBy(list, 'status', TASK_STATUSES),
      byPriority: countBy(list, 'priority', PRIORITIES),
      byCategory: countBy(list, 'category', TASK_CATEGORIES),
      byAssignee: countBy(list, 'assignee'),
      projects: { total: projects.findAll().length, ...countBy(projects.findAll(), 'status') },
      team: { total: members.findAll().length, active: members.filter((m) => m.active).length },
      generatedAt: new Date().toISOString(),
    },
  });
}

function workloadReport(req, res) {
  const data = members
    .filter((m) => m.active)
    .map((m) => {
      const open = tasks.filter((t) => t.assignee === m.username && t.status !== 'completed');
      return {
        username: m.username,
        fullName: m.fullName,
        role: m.role,
        openTasks: open.length,
        highPriorityOpen: open.filter((t) => t.priority === 'high').length,
        overdue: open.filter(isOverdue).length,
        nextDue: open.map((t) => t.dueDate).filter(Boolean).sort()[0] || null,
      };
    })
    .sort((a, b) => b.openTasks - a.openTasks || b.highPriorityOpen - a.highPriorityOpen);
  res.json({ success: true, count: data.length, data });
}

module.exports = { completedReport, pendingReport, summaryReport, workloadReport };
