// Merkezi hata yakalayıcı: tüm hatalar aynı JSON biçiminde döner.
// { success: false, message, errors? }
function errorHandler(err, req, res, next) {
  // Bozuk JSON gövdesi (express.json ayrıştıramadı)
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ success: false, message: 'Gövde geçerli bir JSON değil' });
  }

  const status = err.statusCode || 500;
  if (status >= 500) console.error(err);

  const body = { success: false, message: status >= 500 ? 'Sunucu hatası' : err.message };
  if (err.errors) body.errors = err.errors;
  res.status(status).json(body);
}

module.exports = errorHandler;
