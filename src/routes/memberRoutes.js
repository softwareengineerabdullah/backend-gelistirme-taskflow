const { Router } = require('express');
const c = require('../controllers/memberController');
const validate = require('../middlewares/validate');
const validateId = require('../middlewares/validateId');
const { member } = require('../validation/schemas');

const router = Router();

router.get('/', c.listMembers);
router.post('/', validate(member, 'full'), c.createMember);
router.get('/:id', validateId, c.getMember);
router.get('/:id/tasks', validateId, c.memberTasks);
router.put('/:id', validateId, validate(member, 'full'), c.updateMember);
router.patch('/:id', validateId, validate(member, 'partial'), c.updateMember);
router.delete('/:id', validateId, c.deleteMember);

module.exports = router;
