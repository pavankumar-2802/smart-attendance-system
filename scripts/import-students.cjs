/**
 * Import Student Dataset into SmartAttend
 * 
 * Reads student folders from C:\Users\ASUS\Desktop\students
 * Processes face images → extracts 128D descriptors → stores in DB
 */
'use strict';

const path = require('path');
const fs = require('fs');
const bcrypt = require('bcryptjs');
const canvas = require('canvas');
const { Canvas, Image, ImageData, createCanvas, loadImage } = canvas;
const faceapi = require('@vladmandic/face-api');

// Patch face-api for Node.js canvas environment
faceapi.env.monkeyPatch({
  Canvas, Image, ImageData,
  createCanvasElement: () => createCanvas(1, 1),
  createImageElement: () => new Image(),
});

// Inline DB helpers (CJS can't import ESM database.js)
const initSqlJs = require('sql.js');
const DB_PATH = path.join(__dirname, '..', 'data', 'attendance.db');
const dataDir = path.join(__dirname, '..', 'data');
let db;

async function initDB() {
  const SQL = await initSqlJs();
  if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir, { recursive: true });
  db = fs.existsSync(DB_PATH) ? new SQL.Database(fs.readFileSync(DB_PATH)) : new SQL.Database();
  db.run(`
    CREATE TABLE IF NOT EXISTS users (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, email TEXT UNIQUE NOT NULL, password_hash TEXT NOT NULL, role TEXT NOT NULL DEFAULT 'student', department TEXT DEFAULT '', created_at DATETIME DEFAULT CURRENT_TIMESTAMP);
    CREATE TABLE IF NOT EXISTS face_descriptors (id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER NOT NULL, descriptor TEXT NOT NULL, created_at DATETIME DEFAULT CURRENT_TIMESTAMP);
  `);
}
function saveDB() { fs.writeFileSync(DB_PATH, Buffer.from(db.export())); }
function queryOne(sql, p = []) { const s = db.prepare(sql); if (p.length) s.bind(p); const r = s.step() ? s.getAsObject() : null; s.free(); return r; }
function run(sql, p = []) {
  db.run(sql, p);
  saveDB();
  const res = db.exec("SELECT last_insert_rowid()");
  const id = res[0].values[0][0];
  console.log(`  DEBUG: SQL: ${sql.substring(0,20)}... ID: ${id}`);
  return { lastInsertRowid: id };
}

const DATASET_PATH = 'C:\\Users\\ASUS\\Desktop\\students';
const MODEL_CDN = 'https://cdn.jsdelivr.net/npm/@vladmandic/face-api@1/model';

async function downloadModels() {
  const dir = path.join(__dirname, '..', 'model_cache');
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  const files = [
    'ssd_mobilenetv1_model-weights_manifest.json',
    'ssd_mobilenetv1_model.bin',
    'face_landmark_68_model-weights_manifest.json',
    'face_landmark_68_model.bin',
    'face_recognition_model-weights_manifest.json',
    'face_recognition_model.bin',
  ];
  for (const f of files) {
    const destPath = path.join(dir, f);
    if (fs.existsSync(destPath) && fs.statSync(destPath).size > 100) continue;
    process.stdout.write(`  ↓ ${f}...`);
    try {
      const res = await fetch(`${MODEL_CDN}/${f}`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      fs.writeFileSync(destPath, Buffer.from(await res.arrayBuffer()));
      console.log(' ✓');
    } catch (e) { console.log(` ✗ ${e.message}`); }
  }
  return dir;
}

function parseFolderName(name) {
  const parts = name.split('_');
  return { studentId: parts[0], name: parts.length > 1 ? parts.slice(1).join(' ') : parts[0] };
}

async function extractDescriptor(imgPath) {
  try {
    const img = await loadImage(imgPath);
    const c = createCanvas(img.width, img.height);
    c.getContext('2d').drawImage(img, 0, 0);
    const det = await faceapi.detectSingleFace(c, new faceapi.SsdMobilenetv1Options({ minConfidence: 0.3 }))
      .withFaceLandmarks().withFaceDescriptor();
    return det ? Array.from(det.descriptor) : null;
  } catch { return null; }
}

async function main() {
  console.log('╔══════════════════════════════════════════════╗');
  console.log('║  SmartAttend — Student Dataset Importer      ║');
  console.log('╚══════════════════════════════════════════════╝\n');

  console.log('📥 Downloading models...');
  const modelDir = await downloadModels();
  console.log('\n📦 Loading face-api models...');
  await faceapi.nets.ssdMobilenetv1.loadFromDisk(modelDir);
  await faceapi.nets.faceLandmark68Net.loadFromDisk(modelDir);
  await faceapi.nets.faceRecognitionNet.loadFromDisk(modelDir);
  console.log('✅ Models loaded!\n');

  console.log('🗄️  Initializing database...');
  await initDB();

  const folders = fs.readdirSync(DATASET_PATH, { withFileTypes: true }).filter(d => d.isDirectory()).map(d => d.name);
  console.log(`📂 Found ${folders.length} student folders\n`);

  const pw = bcrypt.hashSync('student123', 10);
  let imported = 0, skipped = 0, failed = 0;

  for (let i = 0; i < folders.length; i++) {
    const { studentId, name } = parseFolderName(folders[i]);
    const email = `${studentId.toLowerCase()}@smartattend.com`;
    process.stdout.write(`[${i + 1}/${folders.length}] 👤 ${studentId} — ${name}...`);

    let userId;
    const existing = queryOne('SELECT id FROM users WHERE email = ?', [email]);
    if (existing) {
      userId = existing.id;
      db.run('DELETE FROM face_descriptors WHERE user_id = ?', [userId]);
    } else {
      db.run('INSERT INTO users (name, email, password_hash, role, department) VALUES (?,?,?,?,?)', [name, email, pw, 'student', 'Computer Science']);
      const newUser = queryOne('SELECT id FROM users WHERE email = ?', [email]);
      userId = newUser.id;
      console.log(`    CREATED user ${name} with ID ${userId}`);
    }

    const images = fs.readdirSync(path.join(DATASET_PATH, folders[i]))
      .filter(f => /\.(jpg|jpeg|png|bmp|webp|tiff|jfif)$/i.test(f))
      .map(f => path.join(DATASET_PATH, folders[i], f));

    if (!images.length) { console.log(' ⚠️  No images'); skipped++; continue; }

    let added = 0;
    for (const img of images) {
      const desc = await extractDescriptor(img);
      if (desc) {
        console.log(`    INSERT desc for user ${userId}`);
        db.run('INSERT INTO face_descriptors (user_id, descriptor) VALUES (?,?)', [userId, JSON.stringify(desc)]);
        added++;
      }
    }
    console.log(added > 0 ? ` ✅ ${added}/${images.length} faces` : ' ❌ No faces');
    if (added > 0) imported++; else failed++;
  }

  saveDB();
  console.log('\n════════════════════════════════════════════');
  console.log(`✅ Imported: ${imported}  ⚠️ Skipped: ${skipped}  ❌ Failed: ${failed}`);
  console.log(`📊 Users: ${queryOne('SELECT COUNT(*) as c FROM users').c}  🧬 Descriptors: ${queryOne('SELECT COUNT(*) as c FROM face_descriptors').c}`);
  console.log('════════════════════════════════════════════');
  console.log('\n🔑 Password: student123 | 📧 Login: <id>@smartattend.com');
  console.log('   Example: 231fa18009@smartattend.com / student123\n');
  process.exit(0);
}

main().catch(err => { console.error('Fatal:', err); process.exit(1); });
