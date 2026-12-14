const ApiError = require('./ApiError');

const PRIORITY_RANK = { low: 1, medium: 2, high: 3 };

function checkEnum(name, value, allowed) {
  if (value !== undefined && !allowed.includes(value)) {
    throw new ApiError(400, `Geçersiz ${name} filtresi: "${value}". İzin verilenler: ${allowed.join(', ')}`);
  }
}

function positiveInt(name, value, fallback, max = Infinity) {
  if (value === undefined) return fallback;
  const n = Number(value);
  if (!Number.isInteger(n) || n < 1 || n > max) {
    throw new ApiError(400, `${name} 1${max === Infinity ? ' veya daha büyük' : `-${max} arası`} bir tam sayı olmalı`);
  }
  return n;
}

function compare(a, b, field) {
  if (field === 'priority') return PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority];
  const x = a[field];
  const y = b[field];
  if (x === y) return 0;
  if (x === null || x === undefined) return 1;
  if (y === null || y === undefined) return -1;
  return typeof x === 'number' ? x - y : String(x).localeCompare(String(y), 'tr');
}

function paginate(list, query, sortable) {
  let sortField = query.sort || 'id';
  let order = query.order;
  if (sortField.startsWith('-')) {
    sortField = sortField.slice(1);
    order = order || 'desc';
  }
  order = order || 'asc';
  if (!sortable.includes(sortField)) throw new ApiError(400, `sort şunlardan biri olmalı: ${sortable.join(', ')}`);
  if (!['asc', 'desc'].includes(order)) throw new ApiError(400, 'order "asc" veya "desc" olmalı');

  const page = positiveInt('page', query.page, 1);
  const limit = positiveInt('limit', query.limit, 10, 100);

  const sorted = [...list].sort((a, b) => compare(a, b, sortField) * (order === 'desc' ? -1 : 1));
  const total = sorted.length;
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const data = sorted.slice((page - 1) * limit, page * limit);

  return { data, meta: { total, page, limit, totalPages, sort: sortField, order } };
}

const trLower = (s) => String(s ?? '').toLocaleLowerCase('tr');

const today = () => new Date().toISOString().slice(0, 10);
const isOverdue = (t) => t.status !== 'completed' && Boolean(t.dueDate) && t.dueDate < today();

module.exports = { checkEnum, positiveInt, paginate, trLower, today, isOverdue };
