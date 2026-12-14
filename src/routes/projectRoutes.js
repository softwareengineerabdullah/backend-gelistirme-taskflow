const { Router } = require('express');
const c = require('../controllers/projectController');
const validate = require('../middlewares/validate');
const validateId = require('../middlewares/validateId');
const { project } = require('../validation/schemas');

const router = Router();

router.get('/', c.listProjects);
router.post('/', validate(project, 'full'), c.createProject);
router.get('/:id', validateId, c.getProject);
router.get('/:id/tasks', validateId, c.projectTasks);
router.put('/:id', validateId, validate(project, 'full'), c.updateProject);
router.patch('/:id', validateId, validate(project, 'partial'), c.updateProject);
router.delete('/:id', validateId, c.deleteProject);

module.exports = router;
