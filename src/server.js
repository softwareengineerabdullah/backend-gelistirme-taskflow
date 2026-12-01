// Sunucuyu başlatır: npm start
const app = require('./app');

const PORT = Number(process.env.PORT) || 3000;

app.listen(PORT, () => {
  console.log(`\n  TaskFlow API çalışıyor → http://localhost:${PORT}\n`);
});
