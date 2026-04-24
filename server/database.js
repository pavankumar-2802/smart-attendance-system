import initSqlJs from 'sql.js';
import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs';
import bcrypt from 'bcryptjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DB_PATH = path.join(__dirname, '..', 'data', 'attendance.db');
const dataDir = path.join(__dirname, '..', 'data');
if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir, { recursive: true });

let db;

export async function initDB() {
  const SQL = await initSqlJs();
  if (fs.existsSync(DB_PATH)) {
    const buf = fs.readFileSync(DB_PATH);
    db = new SQL.Database(buf);
  } else {
    db = new SQL.Database();
  }

  db.run(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, email TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL, role TEXT NOT NULL DEFAULT 'student',
      department TEXT DEFAULT '', created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
    CREATE TABLE IF NOT EXISTS face_descriptors (
      id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER NOT NULL, descriptor TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
    CREATE TABLE IF NOT EXISTS geo_zones (
      id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, latitude REAL NOT NULL,
      longitude REAL NOT NULL, radius_meters REAL NOT NULL DEFAULT 200,
      created_by INTEGER, active INTEGER DEFAULT 1, created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
    CREATE TABLE IF NOT EXISTS attendance_records (
      id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER NOT NULL, geo_zone_id INTEGER,
      timestamp DATETIME DEFAULT CURRENT_TIMESTAMP, face_confidence REAL DEFAULT 0,
      geo_distance REAL DEFAULT 0, status TEXT NOT NULL DEFAULT 'present',
      ip_address TEXT DEFAULT '', user_agent TEXT DEFAULT '',
      subject TEXT DEFAULT '', section TEXT DEFAULT '', period TEXT DEFAULT ''
    );
    CREATE TABLE IF NOT EXISTS proxy_alerts (
      id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER, alert_type TEXT NOT NULL,
      description TEXT NOT NULL, resolved INTEGER DEFAULT 0,
      timestamp DATETIME DEFAULT CURRENT_TIMESTAMP
    );
    CREATE TABLE IF NOT EXISTS rooms (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      qr_secret TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
    CREATE TABLE IF NOT EXISTS active_sessions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      faculty_id INTEGER NOT NULL,
      subject TEXT NOT NULL,
      section TEXT NOT NULL,
      period TEXT NOT NULL,
      latitude REAL NOT NULL,
      longitude REAL NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
  `);

  try { db.run("ALTER TABLE attendance_records ADD COLUMN subject TEXT DEFAULT ''"); } catch (e) {}
  try { db.run("ALTER TABLE attendance_records ADD COLUMN section TEXT DEFAULT ''"); } catch (e) {}
  try { db.run("ALTER TABLE attendance_records ADD COLUMN period TEXT DEFAULT ''"); } catch (e) {}
  try { db.run("ALTER TABLE attendance_records ADD COLUMN room_id INTEGER"); } catch (e) {}

  // Seed admin
  const admin = queryOne('SELECT id FROM users WHERE role = ?', ['admin']);
  if (!admin) {
    const hash = bcrypt.hashSync('admin123', 10);
    run('INSERT INTO users (name, email, password_hash, role, department) VALUES (?,?,?,?,?)',
      ['Admin', 'admin@smartattend.com', hash, 'admin', 'Administration']);
    console.log('✅ Default admin: admin@smartattend.com / admin123');
  }

  // Seed zone
  const zone = queryOne('SELECT id FROM geo_zones LIMIT 1', []);
  if (!zone) {
    const adm = queryOne('SELECT id FROM users WHERE role = ?', ['admin']);
    run('INSERT INTO geo_zones (name, latitude, longitude, radius_meters, created_by) VALUES (?,?,?,?,?)',
      ['Main Campus', 28.6139, 77.2090, 500, adm?.id || 1]);
    console.log('✅ Default geo-zone: Main Campus');
  }

  // Seed rooms
  const roomCount = queryOne('SELECT COUNT(*) as cnt FROM rooms', []);
  if (!roomCount || roomCount.cnt === 0) {
    run("INSERT INTO rooms (name, qr_secret) VALUES ('Room 101', 'secret-101')");
    run("INSERT INTO rooms (name, qr_secret) VALUES ('Room 102', 'secret-102')");
    run("INSERT INTO rooms (name, qr_secret) VALUES ('Room 103', 'secret-103')");
    run("INSERT INTO rooms (name, qr_secret) VALUES ('Room 104', 'secret-104')");
    run("INSERT INTO rooms (name, qr_secret) VALUES ('Room 105', 'secret-105')");
    console.log('✅ Seeded 5 classrooms with QR secrets');
  }

  save();
  return db;
}

function save() {
  const data = db.export();
  const buffer = Buffer.from(data);
  fs.writeFileSync(DB_PATH, buffer);
}

export function run(sql, params = []) {
  db.run(sql, params);
  const lastInsertRowid = db.exec("SELECT last_insert_rowid()")[0]?.values[0][0];
  save();
  return { lastInsertRowid };
}

export function queryAll(sql, params = []) {
  const stmt = db.prepare(sql);
  if (params.length) stmt.bind(params);
  const results = [];
  while (stmt.step()) results.push(stmt.getAsObject());
  stmt.free();
  return results;
}

export function queryOne(sql, params = []) {
  const rows = queryAll(sql, params);
  return rows[0] || null;
}

export function getDB() { return db; }
