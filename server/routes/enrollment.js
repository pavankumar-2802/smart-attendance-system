import { Router } from 'express';
import { queryAll, queryOne, run } from '../database.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

router.post('/face', requireAuth, (req, res) => {
  try {
    const { descriptors } = req.body;
    const userId = req.session.userId;
    if (!descriptors || !Array.isArray(descriptors) || descriptors.length === 0)
      return res.status(400).json({ error: 'At least one descriptor required' });
    run('DELETE FROM face_descriptors WHERE user_id = ?', [userId]);
    for (const d of descriptors) run('INSERT INTO face_descriptors (user_id, descriptor) VALUES (?,?)', [userId, JSON.stringify(d)]);
    res.json({ message: 'Face enrolled', count: descriptors.length });
  } catch (err) { console.error(err); res.status(500).json({ error: 'Enrollment failed' }); }
});

router.get('/status', requireAuth, (req, res) => {
  try {
    const rows = queryAll('SELECT id FROM face_descriptors WHERE user_id = ?', [req.session.userId]);
    res.json({ enrolled: rows.length > 0, count: rows.length });
  } catch (err) { res.status(500).json({ error: 'Failed' }); }
});

router.delete('/face', requireAuth, (req, res) => {
  try { run('DELETE FROM face_descriptors WHERE user_id = ?', [req.session.userId]); res.json({ message: 'Deleted' }); }
  catch (err) { res.status(500).json({ error: 'Failed' }); }
});

router.get('/all-descriptors', requireAuth, (req, res) => {
  try {
    const all = queryAll('SELECT fd.*, u.name, u.email FROM face_descriptors fd JOIN users u ON fd.user_id = u.id');
    const grouped = {};
    for (const row of all) {
      if (!grouped[row.user_id]) grouped[row.user_id] = { userId: row.user_id, name: row.name, email: row.email, descriptors: [] };
      grouped[row.user_id].descriptors.push(JSON.parse(row.descriptor));
    }
    res.json(Object.values(grouped));
  } catch (err) { console.error(err); res.status(500).json({ error: 'Failed' }); }
});

export default router;
