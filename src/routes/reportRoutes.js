const { Router } = require('express');
const c = require('../controllers/reportController');

const router = Router();

router.get('/completed', c.completedReport);
router.get('/pending', c.pendingReport);
router.get('/summary', c.summaryReport);

module.exports = router;
