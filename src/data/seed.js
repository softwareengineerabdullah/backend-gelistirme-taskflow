// Veriyi başlangıç durumuna döndürür: npm run seed
const fs = require('node:fs');
const path = require('node:path');

const seedFile = path.join(__dirname, 'seed.json');
const dataFile = process.env.TASKS_FILE || path.join(__dirname, 'tasks.json');

fs.copyFileSync(seedFile, dataFile);
console.log(`Veri sıfırlandı → ${path.relative(process.cwd(), dataFile)}`);
