// /tasks rotaları. Sabit yollar (/search, /assignee/:name) /:id'den ÖNCE tanımlanmalı.
const { Router } = require('express');
const c = require('../controllers/taskController');
const validateTask = require('../middlewares/validateTask');
const validateId = require('../middlewares/validateId');

const router = Router();

router.get('/', c.listTasks);
router.get('/search', c.searchTasks);
router.get('/assignee/:name', c.tasksByAssignee);

router.post('/', validateTask('full'), c.createTask);
router.get('/:id', validateId, c.getTask);
router.put('/:id', validateId, validateTask('full'), c.updateTask);
router.patch('/:id', validateId, validateTask('partial'), c.updateTask);
router.delete('/:id', validateId, c.deleteTask);

module.exports = router;
