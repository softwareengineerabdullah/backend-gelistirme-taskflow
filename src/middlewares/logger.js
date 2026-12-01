// Logger middleware: her isteğin method, endpoint, zaman damgası, durum kodu ve süresini
// hem konsola (renkli) hem logs/requests.log dosyasına yazar.
const fs = require('node:fs');
const path = require('node:path');

const LOG_DIR = process.env.LOG_DIR || path.join(__dirname, '..', '..', 'logs');
const LOG_FILE = path.join(LOG_DIR, 'requests.log');
const SILENT = process.env.LOG_SILENT === '1';

fs.mkdirSync(LOG_DIR, { recursive: true });

const color = (code) => (code >= 500 ? 31 : code >= 400 ? 33 : code >= 300 ? 36 : 32); // kırmızı/sarı/camgöbeği/yeşil

function logger(req, res, next) {
  const start = process.hrtime.bigint();
  const timestamp = new Date().toISOString();

  // Yanıt gönderildiğinde çalışır; böylece durum kodu ve süre de bilinir.
  res.on('finish', () => {
    const ms = Number(process.hrtime.bigint() - start) / 1e6;
    const line = `[${timestamp}] ${req.method} ${req.originalUrl} ${res.statusCode} ${ms.toFixed(1)}ms`;

    fs.appendFile(LOG_FILE, line + '\n', (err) => {
      if (err) console.error('[logger] log dosyasına yazılamadı:', err.message);
    });
    if (!SILENT) {
      console.log(`\x1b[90m[${timestamp}]\x1b[0m \x1b[1m${req.method}\x1b[0m ${req.originalUrl} \x1b[${color(res.statusCode)}m${res.statusCode}\x1b[0m ${ms.toFixed(1)}ms`);
    }
  });

  next();
}

module.exports = logger;
