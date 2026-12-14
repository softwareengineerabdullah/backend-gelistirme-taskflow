const { Router } = require('express');
const taskRoutes = require('./taskRoutes');
const projectRoutes = require('./projectRoutes');
const memberRoutes = require('./memberRoutes');
const reportRoutes = require('./reportRoutes');
const pkg = require('../../package.json');

const router = Router();

router.get('/', (req, res) => {
  res.json({
    success: true,
    name: 'TaskFlow API',
    version: pkg.version,
    description: 'Meridyen Yazılım ekibi için Görev ve Proje Yönetim Sistemi',
    endpoints: {
      tasks: ['GET /tasks', 'GET /tasks/:id', 'POST /tasks', 'PUT /tasks/:id', 'PATCH /tasks/:id', 'DELETE /tasks/:id'],
      projects: ['GET /projects', 'GET /projects/:id', 'GET /projects/:id/tasks', 'POST /projects', 'PUT /projects/:id', 'PATCH /projects/:id', 'DELETE /projects/:id'],
      members: ['GET /members', 'GET /members/:id', 'GET /members/:id/tasks', 'POST /members', 'PUT /members/:id', 'PATCH /members/:id', 'DELETE /members/:id'],
      filters: ['GET /tasks?status=in-progress', 'GET /tasks?priority=high&projectId=1', 'GET /tasks/search?keyword=ödeme', 'GET /tasks/assignee/zeynep', 'GET /tasks?page=1&limit=5', 'GET /tasks?sort=-createdAt'],
      reports: ['GET /reports/completed', 'GET /reports/pending', 'GET /reports/summary', 'GET /reports/workload'],
    },
  });
});

router.get('/health', (req, res) => res.json({ success: true, status: 'ok', uptime: Math.round(process.uptime()) }));

router.use('/tasks', taskRoutes);
router.use('/projects', projectRoutes);
router.use('/members', memberRoutes);
router.use('/reports', reportRoutes);

module.exports = router;
