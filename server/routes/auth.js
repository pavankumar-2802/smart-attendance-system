import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { queryOne, queryAll, run } from '../database.js';

const router = Router();

router.post('/register', (req, res) => {
  try {
    const { name, email, password, role = 'student', department = '' } = req.body;
    if (!name || !email || !password) return res.status(400).json({ error: 'Name, email, and password are required' });
    const existing = queryOne('SELECT id FROM users WHERE email = ?', [email]);
    if (existing) return res.status(409).json({ error: 'Email already registered' });
    const validRoles = ['student', 'faculty'];
    const userRole = validRoles.includes(role) ? role : 'student';
    const hash = bcrypt.hashSync(password, 10);
    const result = run('INSERT INTO users (name, email, password_hash, role, department) VALUES (?,?,?,?,?)', [name, email, hash, userRole, department]);
    req.session.userId = result.lastInsertRowid;
    req.session.role = userRole;
    req.session.name = name;
    req.session.save((err) => {
      if (err) throw err;
      res.status(201).json({ id: result.lastInsertRowid, name, email, role: userRole, department });
    });
  } catch (err) { console.error('Register:', err); res.status(500).json({ error: 'Registration failed' }); }
});

router.post('/login', (req, res) => {
  try {
    const { email, password, subject, section, period, latitude, longitude } = req.body;
    if (!email || !password) return res.status(400).json({ error: 'Email and password are required' });
    const user = queryOne('SELECT * FROM users WHERE email = ?', [email]);
    if (!user || !bcrypt.compareSync(password, user.password_hash)) return res.status(401).json({ error: 'Invalid credentials' });
    
    req.session.userId = user.id;
    req.session.role = user.role;
    req.session.name = user.name;
    req.session.subject = subject || '';
    req.session.section = section || '';
    req.session.period = period || '';
    
    if (user.role === 'faculty' && latitude !== undefined && longitude !== undefined) {
      run('INSERT INTO active_sessions (faculty_id, subject, section, period, latitude, longitude) VALUES (?,?,?,?,?,?)', [user.id, subject || '', section || '', period || '', latitude, longitude]);
    }

    req.session.save((err) => {
      if (err) throw err;
      res.json({ id: user.id, name: user.name, email: user.email, role: user.role, department: user.department, subject, section, period, session_active: !!(latitude && longitude) });
    });
  } catch (err) { console.error('Login:', err); res.status(500).json({ error: 'Login failed' }); }
});

router.post('/logout', (req, res) => { req.session.destroy(() => res.json({ message: 'Logged out' })); });

router.get('/me', (req, res) => {
  if (!req.session?.userId) return res.status(401).json({ error: 'Not authenticated' });
  const user = queryOne('SELECT id, name, email, role, department, created_at FROM users WHERE id = ?', [req.session.userId]);
  if (!user) return res.status(404).json({ error: 'User not found' });
  user.subject = req.session.subject || '';
  user.section = req.session.section || '';
  user.period = req.session.period || '';
  res.json(user);
});

export default router;
