const fs = require('node:fs');
const path = require('node:path');

const DATA_FILE = process.env.DATA_FILE || path.join(__dirname, 'db.json');
const SEED_FILE = path.join(__dirname, 'seed.json');
const COLLECTIONS = ['members', 'projects', 'tasks'];

let db = null;

function load() {
  if (db) return db;
  if (!fs.existsSync(DATA_FILE)) fs.copyFileSync(SEED_FILE, DATA_FILE);
  try {
    db = JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
    for (const name of COLLECTIONS) {
      if (!Array.isArray(db[name])) throw new Error(`"${name}" koleksiyonu bir dizi değil`);
    }
  } catch (err) {
    console.warn(`[store] ${DATA_FILE} okunamadı, boş veriyle başlanıyor: ${err.message}`);
    db = Object.fromEntries(COLLECTIONS.map((name) => [name, []]));
  }
  return db;
}

function persist() {
  const tmp = `${DATA_FILE}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(db, null, 2));
  fs.renameSync(tmp, DATA_FILE);
}

function collection(name) {
  return load()[name];
}

module.exports = { collection, persist, DATA_FILE };
