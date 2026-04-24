import { Router } from 'express';
import { queryAll, queryOne, run } from '../database.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import bcrypt from 'bcryptjs';
import { extractDescriptorFromBuffer } from '../services/face-service.js';

const router = Router();

router.get('/dashboard', requireRole('admin', 'faculty'), (req, res) => {
  try {
    const stats = queryOne("SELECT COUNT(*) as total, SUM(CASE WHEN status='present' THEN 1 ELSE 0 END) as present, SUM(CASE WHEN status='proxy_detected' THEN 1 ELSE 0 END) as proxy, SUM(CASE WHEN status='out_of_range' THEN 1 ELSE 0 END) as out_of_range FROM attendance_records WHERE DATE(timestamp) = DATE('now')");
    const userCount = queryOne('SELECT COUNT(*) as count FROM users');
    const roleCounts = queryAll('SELECT role, COUNT(*) as count FROM users GROUP BY role');
    const trend = queryAll("SELECT DATE(timestamp) as date, COUNT(*) as total, SUM(CASE WHEN status='present' THEN 1 ELSE 0 END) as present FROM attendance_records WHERE timestamp >= DATE('now','-30 days') GROUP BY DATE(timestamp) ORDER BY date ASC");
    const deptStats = queryAll("SELECT u.department, COUNT(DISTINCT u.id) as total_users, COUNT(DISTINCT CASE WHEN ar.status='present' AND DATE(ar.timestamp)=DATE('now') THEN ar.user_id END) as present_today FROM users u LEFT JOIN attendance_records ar ON u.id = ar.user_id WHERE u.department != '' GROUP BY u.department");
    const alertCount = queryOne('SELECT COUNT(*) as count FROM proxy_alerts WHERE resolved = 0');
    res.json({ stats, userCount, roleCounts, trend, deptStats, alertCount });
  } catch (err) { console.error(err); res.status(500).json({ error: 'Failed' }); }
});

router.get('/users', requireRole('admin', 'faculty'), (req, res) => {
  try { 
    res.json(queryAll(`
      SELECT u.id, u.name, u.email, u.role, u.department, u.created_at,
             (SELECT COUNT(*) FROM face_descriptors WHERE user_id = u.id) as desc_count
      FROM users u 
      ORDER BY u.created_at DESC
    `)); 
  }
  catch (err) { res.status(500).json({ error: 'Failed' }); }
});

router.post('/users/:id/enroll-photo', requireRole('admin'), async (req, res) => {
  try {
    const userId = parseInt(req.params.id);
    const { image } = req.body; // base64
    if (!image) return res.status(400).json({ error: 'No image provided' });

    const buffer = Buffer.from(image.replace(/^data:image\/\w+;base64,/, ""), 'base64');
    const descriptor = await extractDescriptorFromBuffer(buffer);

    if (!descriptor) return res.status(422).json({ error: 'No face detected in photo' });

    // Save to DB (overwrite existing if any)
    run('DELETE FROM face_descriptors WHERE user_id = ?', [userId]);
    run('INSERT INTO face_descriptors (user_id, descriptor) VALUES (?,?)', [userId, JSON.stringify(descriptor)]);

    res.json({ message: 'Face enrolled successfully from photo' });
  } catch (err) {
    console.error('Enroll photo error:', err);
    res.status(500).json({ error: 'Failed to process image' });
  }
});

router.put('/users/:id/role', requireRole('admin'), (req, res) => {
  try {
    const { role } = req.body;
    if (!['admin', 'faculty', 'student'].includes(role)) return res.status(400).json({ error: 'Invalid role' });
    run('UPDATE users SET role = ? WHERE id = ?', [role, parseInt(req.params.id)]);
    res.json({ message: 'Role updated' });
  } catch (err) { res.status(500).json({ error: 'Failed' }); }
});

router.post('/users', requireRole('admin', 'faculty'), (req, res) => {
  try {
    const { name, email, password, role, department } = req.body;
    if (!name || !email || !password || !role) return res.status(400).json({ error: 'Missing required fields' });
    
    const existing = queryOne('SELECT id FROM users WHERE email = ?', [email]);
    if (existing) return res.status(409).json({ error: 'Email already exists' });

    const hash = bcrypt.hashSync(password, 10);
    const result = run('INSERT INTO users (name, email, password_hash, role, department) VALUES (?,?,?,?,?)', [name, email, hash, role, department || '']);
    res.status(201).json({ id: result.lastInsertRowid, message: 'User created' });
  } catch (err) { console.error(err); res.status(500).json({ error: 'Failed to create user' }); }
});

router.delete('/users/:id', requireRole('admin', 'faculty'), (req, res) => {
  try {
    const id = parseInt(req.params.id);
    if (id === req.session.userId) return res.status(400).json({ error: 'Cannot delete yourself' });
    
    run('DELETE FROM users WHERE id = ?', [id]);
    run('DELETE FROM face_descriptors WHERE user_id = ?', [id]);
    run('DELETE FROM attendance_records WHERE user_id = ?', [id]);
    run('DELETE FROM proxy_alerts WHERE user_id = ?', [id]);
    
    res.json({ message: 'User and all related records deleted' });
  } catch (err) { console.error(err); res.status(500).json({ error: 'Failed to delete user' }); }
});

router.get('/geo-zones', requireAuth, (req, res) => {
  try { res.json(queryAll('SELECT * FROM geo_zones ORDER BY created_at DESC')); }
  catch (err) { res.status(500).json({ error: 'Failed' }); }
});

router.post('/geo-zones', requireRole('admin'), (req, res) => {
  try {
    const { name, latitude, longitude, radius_meters = 200 } = req.body;
    if (!name || latitude == null || longitude == null) return res.status(400).json({ error: 'Name, lat, lng required' });
    const result = run('INSERT INTO geo_zones (name, latitude, longitude, radius_meters, created_by) VALUES (?,?,?,?,?)', [name, latitude, longitude, radius_meters, req.session.userId]);
    res.status(201).json({ id: result.lastInsertRowid, message: 'Zone created' });
  } catch (err) { res.status(500).json({ error: 'Failed' }); }
});

router.put('/geo-zones/:id', requireRole('admin'), (req, res) => {
  try {
    const { name, latitude, longitude, radius_meters, active } = req.body;
    run('UPDATE geo_zones SET name=?, latitude=?, longitude=?, radius_meters=?, active=? WHERE id=?', [name, latitude, longitude, radius_meters, active ? 1 : 0, parseInt(req.params.id)]);
    res.json({ message: 'Zone updated' });
  } catch (err) { res.status(500).json({ error: 'Failed' }); }
});

router.delete('/geo-zones/:id', requireRole('admin'), (req, res) => {
  try { run('DELETE FROM geo_zones WHERE id = ?', [parseInt(req.params.id)]); res.json({ message: 'Deleted' }); }
  catch (err) { res.status(500).json({ error: 'Failed' }); }
});

router.get('/proxy-alerts', requireRole('admin', 'faculty'), (req, res) => {
  try {
    const limit = Math.min(parseInt(req.query.limit) || 50, 200);
    const offset = parseInt(req.query.offset) || 0;
    const alerts = queryAll('SELECT pa.*, u.name, u.email FROM proxy_alerts pa LEFT JOIN users u ON pa.user_id = u.id ORDER BY pa.timestamp DESC LIMIT ? OFFSET ?', [limit, offset]);
    const unresolved = queryOne('SELECT COUNT(*) as count FROM proxy_alerts WHERE resolved = 0');
    res.json({ alerts, unresolved });
  } catch (err) { res.status(500).json({ error: 'Failed' }); }
});

router.put('/proxy-alerts/:id/resolve', requireRole('admin'), (req, res) => {
  try { run('UPDATE proxy_alerts SET resolved = 1 WHERE id = ?', [parseInt(req.params.id)]); res.json({ message: 'Resolved' }); }
  catch (err) { res.status(500).json({ error: 'Failed' }); }
});

export default router;
