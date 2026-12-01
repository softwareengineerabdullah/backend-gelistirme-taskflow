// Tanımlı olmayan her rota için 404
const ApiError = require('../utils/ApiError');

module.exports = (req, res, next) => next(new ApiError(404, `Endpoint bulunamadı: ${req.method} ${req.originalUrl}`));
