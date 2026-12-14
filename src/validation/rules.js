const isDate = (v) => /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v)) && new Date(v).toISOString().startsWith(v);

const text = (name, min, max) => (v) =>
  typeof v !== 'string' || v.trim().length < min || v.trim().length > max
    ? min > 0 ? `${name} ${min}-${max} karakter arası bir metin olmalı` : `${name} en fazla ${max} karakterlik bir metin olmalı`
    : null;

const oneOf = (name, allowed) => (v) => (!allowed.includes(v) ? `${name} şunlardan biri olmalı: ${allowed.join(', ')}` : null);

const username = (name) => (v) =>
  typeof v !== 'string' || !/^[a-z0-9._-]{2,30}$/.test(v.trim().toLowerCase())
    ? `${name} 2-30 karakterlik bir kullanıcı adı olmalı (harf, rakam, . _ -)`
    : null;

const dateOrNull = (name) => (v) => (v !== null && (typeof v !== 'string' || !isDate(v)) ? `${name} YYYY-AA-GG biçiminde geçerli bir tarih olmalı (veya null)` : null);

const positiveIntOrNull = (name) => (v) => (v !== null && (!Number.isInteger(v) || v < 1) ? `${name} pozitif bir tam sayı olmalı (veya null)` : null);

const email = (name) => (v) => (typeof v !== 'string' || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()) ? `${name} geçerli bir e-posta adresi olmalı` : null);

const boolean = (name) => (v) => (typeof v !== 'boolean' ? `${name} true veya false olmalı` : null);

module.exports = { text, oneOf, username, dateOrNull, positiveIntOrNull, email, boolean };
