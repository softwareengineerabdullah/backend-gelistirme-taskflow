// Express uygulaması: middleware sırası burada belirlenir.
const express = require('express');
const logger = require('./middlewares/logger');
const routes = require('./routes');
const notFound = require('./middlewares/notFound');
const errorHandler = require('./middlewares/errorHandler');

const app = express();

app.disable('x-powered-by');
app.use(logger); // 1) her isteği kaydet
app.use(express.json({ limit: '100kb' })); // 2) JSON gövdesini ayrıştır

// 3) Tarayıcıdan çalışan bir arayüzün (ör. web paneli) API'yi çağırabilmesi için basit CORS
app.use((req, res, next) => {
  res.set('Access-Control-Allow-Origin', '*');
  res.set('Access-Control-Allow-Methods', 'GET,POST,PUT,PATCH,DELETE,OPTIONS');
  res.set('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') return res.sendStatus(204);
  next();
});

app.use('/', routes); // 4) rotalar
app.use(notFound); // 5) eşleşmeyen rota → 404
app.use(errorHandler); // 6) tüm hatalar tek biçimde

module.exports = app;
