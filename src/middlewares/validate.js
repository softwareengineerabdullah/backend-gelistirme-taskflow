const ApiError = require('../utils/ApiError');

function validate(schema, mode = 'full') {
  const names = Object.keys(schema.fields);

  return (req, res, next) => {
    const body = req.body;
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      return next(new ApiError(400, 'İstek gövdesi JSON nesnesi olmalı (Content-Type: application/json)'));
    }

    const errors = [];
    Object.keys(body)
      .filter((k) => !names.includes(k))
      .forEach((k) => errors.push({ field: k, message: `${k} alanı tanınmıyor` }));

    if (mode === 'full') {
      schema.required.forEach((k) => {
        if (body[k] === undefined || body[k] === null || body[k] === '') errors.push({ field: k, message: `${k} zorunludur` });
      });
    } else if (!names.some((k) => body[k] !== undefined)) {
      errors.push({ field: null, message: `Güncellenecek en az bir alan gönderilmeli: ${names.join(', ')}` });
    }

    const clean = mode === 'full' ? { ...schema.defaults } : {};
    for (const key of names) {
      if (body[key] === undefined || errors.some((e) => e.field === key)) continue;
      const { rule, normalize } = schema.fields[key];
      const msg = rule(body[key]);
      if (msg) errors.push({ field: key, message: msg });
      else clean[key] = body[key] === null || !normalize ? body[key] : normalize(body[key]);
    }

    if (errors.length) return next(new ApiError(400, 'Doğrulama hatası', errors));
    req.validated = clean;
    next();
  };
}

module.exports = validate;
