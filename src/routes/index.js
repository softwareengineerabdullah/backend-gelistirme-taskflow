// Tüm rotaların toplandığı yer
const { Router } = require('express');
const taskRoutes = require('./taskRoutes');
const reportRoutes = require('./reportRoutes');
const pkg = require('../../package.json');

const router = Router();

// GET / → API hakkında kısa bilgi ve endpoint listesi
router.get('/', (req, res) => {
  res.json({
    success: true,
    name: 'TaskFlow API',
    version: pkg.version,
    description: 'NovaStore ekibi için Görev ve Proje Yönetim Sistemi',
    endpoints: {
      tasks: ['GET /tasks', 'GET /tasks/:id', 'POST /tasks', 'PUT /tasks/:id', 'PATCH /tasks/:id', 'DELETE /tasks/:id'],
      filters: ['GET /tasks?status=completed', 'GET /tasks?priority=high', 'GET /tasks/search?keyword=stok', 'GET /tasks/assignee/ayse', 'GET /tasks?page=1&limit=5', 'GET /tasks?sort=-createdAt'],
      reports: ['GET /reports/completed', 'GET /reports/pending', 'GET /reports/summary'],
    },
  });
});

router.get('/health', (req, res) => res.json({ success: true, status: 'ok', uptime: Math.round(process.uptime()) }));

router.use('/tasks', taskRoutes);
router.use('/reports', reportRoutes);

module.exports = router;
