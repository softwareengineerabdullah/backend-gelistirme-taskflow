// Validation middleware: title, description, priority, assignee (ve diğer alanlar) doğrulanır.
// Geçersiz veri → 400 Bad Request + alan bazlı açıklayıcı hata listesi.
const ApiError = require('../utils/ApiError');
const { STATUSES, PRIORITIES, CATEGORIES } = require('../utils/constants');

const FIELDS = ['title', 'description', 'status', 'priority', 'assignee', 'category', 'dueDate'];
const DEFAULTS = { description: '', status: 'todo', priority: 'medium', category: 'general', dueDate: null };

const isDate = (v) => /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v)) && new Date(v).toISOString().startsWith(v);

// Her alan için kural: hata mesajı döndürür, sorun yoksa null.
const rules = {
  title: (v) => (typeof v !== 'string' || v.trim().length < 3 || v.trim().length > 100 ? 'title 3-100 karakter arası bir metin olmalı' : null),
  description: (v) => (typeof v !== 'string' || v.length > 500 ? 'description en fazla 500 karakterlik bir metin olmalı' : null),
  status: (v) => (!STATUSES.includes(v) ? `status şunlardan biri olmalı: ${STATUSES.join(', ')}` : null),
  priority: (v) => (!PRIORITIES.includes(v) ? `priority şunlardan biri olmalı: ${PRIORITIES.join(', ')}` : null),
  assignee: (v) => (typeof v !== 'string' || !/^[a-z0-9._-]{2,30}$/.test(v.trim().toLowerCase()) ? 'assignee 2-30 karakterlik bir kullanıcı adı olmalı (harf, rakam, . _ -)' : null),
  category: (v) => (!CATEGORIES.includes(v) ? `category şunlardan biri olmalı: ${CATEGORIES.join(', ')}` : null),
  dueDate: (v) => (v !== null && (typeof v !== 'string' || !isDate(v)) ? 'dueDate YYYY-AA-GG biçiminde geçerli bir tarih olmalı (veya null)' : null),
};

const normalize = (key, v) => (key === 'title' || key === 'description' ? v.trim() : key === 'assignee' ? v.trim().toLowerCase() : v);

/**
 * mode = 'full'    → POST ve PUT: title ve assignee zorunlu, eksik alanlar varsayılanla dolar.
 * mode = 'partial' → PATCH: yalnızca gönderilen alanlar doğrulanır, en az bir alan gerekir.
 */
function validateTask(mode = 'full') {
  return (req, res, next) => {
    const body = req.body;
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      return next(new ApiError(400, 'İstek gövdesi JSON nesnesi olmalı (Content-Type: application/json)'));
    }

    const errors = [];
    const unknown = Object.keys(body).filter((k) => !FIELDS.includes(k));
    unknown.forEach((k) => errors.push({ field: k, message: `${k} alanı tanınmıyor` }));

    if (mode === 'full') {
      ['title', 'assignee'].forEach((k) => {
        if (body[k] === undefined || body[k] === null || body[k] === '') errors.push({ field: k, message: `${k} zorunludur` });
      });
    } else if (!FIELDS.some((k) => body[k] !== undefined)) {
      errors.push({ field: null, message: `Güncellenecek en az bir alan gönderilmeli: ${FIELDS.join(', ')}` });
    }

    const clean = mode === 'full' ? { ...DEFAULTS } : {};
    for (const key of FIELDS) {
      if (body[key] === undefined) continue;
      if (errors.some((e) => e.field === key)) continue;
      const msg = rules[key](body[key]);
      if (msg) errors.push({ field: key, message: msg });
      else clean[key] = body[key] === null ? null : normalize(key, body[key]);
    }

    if (errors.length) return next(new ApiError(400, 'Doğrulama hatası', errors));
    req.validated = clean;
    next();
  };
}

module.exports = validateTask;
