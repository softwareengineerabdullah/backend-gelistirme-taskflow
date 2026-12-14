const r = require('./rules');
const C = require('../utils/constants');

const trim = (v) => v.trim();
const lower = (v) => v.trim().toLowerCase();

const task = {
  label: 'görev',
  required: ['title', 'assignee'],
  defaults: { description: '', status: 'todo', priority: 'medium', projectId: null, category: 'general', dueDate: null },
  fields: {
    title: { rule: r.text('title', 3, 100), normalize: trim },
    description: { rule: r.text('description', 0, 500), normalize: trim },
    status: { rule: r.oneOf('status', C.TASK_STATUSES) },
    priority: { rule: r.oneOf('priority', C.PRIORITIES) },
    assignee: { rule: r.username('assignee'), normalize: lower },
    projectId: { rule: r.positiveIntOrNull('projectId') },
    category: { rule: r.oneOf('category', C.TASK_CATEGORIES) },
    dueDate: { rule: r.dateOrNull('dueDate') },
  },
};

const project = {
  label: 'proje',
  required: ['name', 'client', 'owner'],
  defaults: { description: '', status: 'planning', startDate: null, dueDate: null },
  fields: {
    name: { rule: r.text('name', 3, 100), normalize: trim },
    client: { rule: r.text('client', 2, 80), normalize: trim },
    description: { rule: r.text('description', 0, 500), normalize: trim },
    status: { rule: r.oneOf('status', C.PROJECT_STATUSES) },
    owner: { rule: r.username('owner'), normalize: lower },
    startDate: { rule: r.dateOrNull('startDate') },
    dueDate: { rule: r.dateOrNull('dueDate') },
  },
};

const member = {
  label: 'çalışan',
  required: ['username', 'fullName', 'role', 'email'],
  defaults: { active: true },
  fields: {
    username: { rule: r.username('username'), normalize: lower },
    fullName: { rule: r.text('fullName', 3, 60), normalize: trim },
    role: { rule: r.oneOf('role', C.ROLES) },
    email: { rule: r.email('email'), normalize: lower },
    active: { rule: r.boolean('active') },
  },
};

module.exports = { task, project, member };
