// :id parametresinin pozitif tam sayı olduğunu kontrol eder.
const ApiError = require('../utils/ApiError');

function validateId(req, res, next) {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id < 1) {
    return next(new ApiError(400, `Geçersiz görev id'si: "${req.params.id}" (pozitif tam sayı olmalı)`));
  }
  req.taskId = id;
  next();
}

module.exports = validateId;
