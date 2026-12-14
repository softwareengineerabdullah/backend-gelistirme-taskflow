const fs = require('node:fs');
const path = require('node:path');
const { DATA_FILE } = require('./store');

fs.copyFileSync(path.join(__dirname, 'seed.json'), DATA_FILE);
console.log(`Veri sıfırlandı → ${path.relative(process.cwd(), DATA_FILE)}`);
