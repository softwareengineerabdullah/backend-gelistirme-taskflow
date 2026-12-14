const validate = require('./validate');
const { task } = require('../validation/schemas');

module.exports = (mode = 'full') => validate(task, mode);
