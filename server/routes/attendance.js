import { Router } from 'express';
import { queryAll, queryOne, run } from '../database.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

function haversineDistance(lat1, lon1, lat2, lon2) {
  const R = 6371000;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a = Math.sin(dLat / 2) ** 2 + Math.cos((lat1 * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function euclideanDistance(d1, d2) {
  if (d1.length !== d2.length) return Infinity;
  let s = 0; for (let i = 0; i < d1.length; i++) s += (d1[i] - d2[i]) ** 2;
  return Math.sqrt(s);
}

router.post('/mark', requireAuth, (req, res) => {
  try {
    const { faceDescriptor, latitude, longitude, subject, section, period, qrPayload } = req.body;
    const userId = req.session.userId;
    const ip = req.ip || '';
    const ua = req.headers['user-agent'] || '';

    if (!subject || !section || !period) {
      return res.status(400).json({ error: 'Subject, Section, and Period are required' });
    }

    let roomId = null;
    let roomName = null;
    
    if (qrPayload) {
      let qStr = typeof qrPayload === 'object' ? JSON.stringify(qrPayload) : qrPayload;
      try {
        const qrData = JSON.parse(qStr);
        if (qrData.timestamp && (Date.now() - qrData.timestamp > 60000)) {
           return res.status(400).json({ error: 'QR Code expired. Please scan the current code.' });
        }
        const room = queryOne("SELECT * FROM rooms WHERE id = ? OR name = ?", [qrData.roomId, qrData.roomId]);
        if (!room) return res.status(400).json({ error: 'Invalid Room in QR Code' });
        roomId = room.id; roomName = room.name;
      } catch (e) {
        const room = queryOne("SELECT * FROM rooms WHERE name = ?", [qStr]);
        if (!room) return res.status(400).json({ error: 'Invalid Classroom QR Code' });
        roomId = room.id; roomName = room.name;
      }
    } else {
      return res.status(400).json({ error: 'Classroom QR Code scan is required' });
    }

    // Time validation logic (using IST)
    const now = new Date();
    const istTime = new Date(now.toLocaleString("en-US", {timeZone: "Asia/Kolkata"}));
    const currentMins = istTime.getHours() * 60 + istTime.getMinutes();
    const match = period.match(/\((\d{2}):(\d{2}) - (\d{2}):(\d{2})\)/);
    let timeValid = true;
    let timeError = "";
    if (match) {
      const startMins = parseInt(match[1]) * 60 + parseInt(match[2]);
      const endMins = parseInt(match[3]) * 60 + parseInt(match[4]);
      if (currentMins < startMins || currentMins > endMins) {
         timeValid = false;
         timeError = `Outside allowed time frame (${match[1]}:${match[2]} - ${match[3]}:${match[4]})`;
      }
    }

    const dup = queryOne("SELECT COUNT(*) as count FROM attendance_records WHERE user_id = ? AND DATE(timestamp) = DATE('now') AND period = ? AND status = 'present'", [userId, period]);
    if (dup && dup.count > 0) return res.status(409).json({ error: 'Attendance already marked for this period today', status: 'duplicate' });

    // Fetch active session for the selected class today
    const session = queryOne(`
      SELECT * FROM active_sessions 
      WHERE subject = ? AND section = ? AND period = ? AND DATE(created_at) = DATE('now') 
      ORDER BY created_at DESC LIMIT 1
    `, [subject, section, period]);

    if (!session) {
      return res.status(400).json({ error: 'Faculty has not started the session for this class yet.' });
    }

    const minDistance = haversineDistance(latitude, longitude, session.latitude, session.longitude);
    const ALLOWED_RADIUS = 50; // meters
    const geoValid = minDistance <= ALLOWED_RADIUS;
    const closestZone = { id: null, name: 'Teacher Proximity' };

    let bestConfidence = 0;
    const THRESHOLD = 0.6;

    if (faceDescriptor && Array.isArray(faceDescriptor)) {
      const all = queryAll('SELECT fd.*, u.name, u.email FROM face_descriptors fd JOIN users u ON fd.user_id = u.id');
      
      let bestDist = Infinity, faceMatch = null;

      for (const row of all) {
        const stored = JSON.parse(row.descriptor);
        const d = euclideanDistance(faceDescriptor, stored);
        
        if (d < bestDist) {
          bestDist = d;
          faceMatch = row;
        }
      }

      if (faceMatch && bestDist < THRESHOLD) {
        const identifiedUserId = faceMatch.user_id;
        bestConfidence = Math.max(0, (1.1 - bestDist) / 1.1);
        
        const dup2 = queryOne("SELECT COUNT(*) as count FROM attendance_records WHERE user_id = ? AND DATE(timestamp) = DATE('now') AND period = ? AND status = 'present'", [identifiedUserId, period]);
        if (dup2 && dup2.count > 0) return res.status(409).json({ error: `Attendance for "${faceMatch.name}" already marked for this period today`, status: 'duplicate' });

        let status = 'present';
        if (!geoValid || !timeValid) {
          status = 'proxy_detected';
          const violationType = !geoValid && !timeValid ? 'Geo & Time Violation' : (!geoValid ? 'Geo Violation' : 'Time Violation');
          const description = !geoValid ? `Attempted from ${minDistance.toFixed(0)}m away` : `Attempted at ${now.toLocaleTimeString()} for ${period}`;
          run('INSERT INTO proxy_alerts (user_id, alert_type, description) VALUES (?,?,?)', [identifiedUserId, violationType, description]);
        }
        
        const timestamp = new Date().toISOString();
        run('INSERT INTO attendance_records (user_id, geo_zone_id, timestamp, face_confidence, geo_distance, status, ip_address, user_agent, subject, section, period, room_id) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)', [identifiedUserId, closestZone?.id || null, timestamp, bestConfidence, minDistance, status, ip, ua, subject, section, period, roomId]);
        
        return res.json({ 
          message: status === 'present' ? `Attendance marked for "${faceMatch.name}" in ${subject} (${roomName})!` : `Attendance flagged as PROXY for "${faceMatch.name}" due to ${!geoValid ? 'Geo' : 'Time'} violation.`, 
          status, 
          confidence: bestConfidence, 
          distance: minDistance, 
          zone: closestZone?.name || 'Unknown',
          user: faceMatch.name,
          room: roomName
        });
    } else {
      // Fallback for cases without face recognition (e.g. if disabled or admin manual mark)
      let status = 'present';
      if (!geoValid || !timeValid) {
        status = 'proxy_detected';
        const violationType = !geoValid && !timeValid ? 'Geo & Time Violation' : (!geoValid ? 'Geo Violation' : 'Time Violation');
        const description = !geoValid ? `Attempted from ${minDistance.toFixed(0)}m away` : `Attempted at ${now.toLocaleTimeString()} for ${period}`;
        run('INSERT INTO proxy_alerts (user_id, alert_type, description) VALUES (?,?,?)', [userId, violationType, description]);
      }
      const timestamp = new Date().toISOString();
      run('INSERT INTO attendance_records (user_id, geo_zone_id, timestamp, face_confidence, geo_distance, status, ip_address, user_agent, subject, section, period, room_id) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)', [userId, closestZone?.id || null, timestamp, 0, minDistance, status, ip, ua, subject, section, period, roomId]);
      return res.json({ message: status === 'present' ? `Attendance marked for ${subject} (${roomName})!` : `Recorded as PROXY due to ${!geoValid ? 'Geo' : 'Time'} violation.`, status, confidence: 0, distance: minDistance, zone: closestZone?.name || 'Unknown', room: roomName });
      }
    }
  } catch (err) { console.error('Mark:', err); res.status(500).json({ error: 'Failed' }); }
});

router.get('/today', requireAuth, (req, res) => {
  try {
    if (['admin', 'faculty'].includes(req.session.role)) {
      let ext = "", params = [];
      if (req.session.role === 'faculty') {
        ext = " AND ar.subject = ? AND ar.section = ? AND ar.period = ?";
        params = [req.session.subject || '', req.session.section || '', req.session.period || ''];
      }
      
      const records = queryAll(`SELECT ar.*, u.name, u.email, u.department, gz.name as zone_name FROM attendance_records ar JOIN users u ON ar.user_id = u.id LEFT JOIN geo_zones gz ON ar.geo_zone_id = gz.id WHERE DATE(ar.timestamp) = DATE('now') ${ext} ORDER BY ar.timestamp DESC`, params);
      
      let statExt = "", statParams = [];
      if (req.session.role === 'faculty') {
        statExt = " AND subject = ? AND section = ? AND period = ?";
        statParams = params;
      }
      const stats = queryOne(`SELECT COUNT(*) as total, SUM(CASE WHEN status='present' THEN 1 ELSE 0 END) as present, SUM(CASE WHEN status='proxy_detected' THEN 1 ELSE 0 END) as proxy, SUM(CASE WHEN status='out_of_range' THEN 1 ELSE 0 END) as out_of_range FROM attendance_records WHERE DATE(timestamp) = DATE('now') ${statExt}`, statParams);
      
      res.json({ records, stats });
    } else {
      const records = queryAll("SELECT ar.*, gz.name as zone_name FROM attendance_records ar LEFT JOIN geo_zones gz ON ar.geo_zone_id = gz.id WHERE ar.user_id = ? AND DATE(ar.timestamp) = DATE('now') ORDER BY ar.timestamp DESC", [req.session.userId]);
      res.json({ records, stats: null });
    }
  } catch (err) { res.status(500).json({ error: 'Failed' }); }
});

router.get('/history', requireAuth, (req, res) => {
  try {
    const limit = Math.min(parseInt(req.query.limit) || 50, 200);
    const offset = parseInt(req.query.offset) || 0;
    
    if (['admin', 'faculty'].includes(req.session.role)) {
      let ext = "", params = [];
      if (req.session.role === 'faculty') {
        ext = " WHERE ar.subject = ? AND ar.section = ? AND ar.period = ?";
        params = [req.session.subject || '', req.session.section || '', req.session.period || ''];
      }
      const records = queryAll(`SELECT ar.*, u.name, u.email, u.department, gz.name as zone_name FROM attendance_records ar JOIN users u ON ar.user_id = u.id LEFT JOIN geo_zones gz ON ar.geo_zone_id = gz.id ${ext} ORDER BY ar.timestamp DESC LIMIT ? OFFSET ?`, [...params, limit, offset]);
      res.json({ records, limit, offset });
    } else {
      const records = queryAll('SELECT ar.*, gz.name as zone_name FROM attendance_records ar LEFT JOIN geo_zones gz ON ar.geo_zone_id = gz.id WHERE ar.user_id = ? ORDER BY ar.timestamp DESC LIMIT ? OFFSET ?', [req.session.userId, limit, offset]);
      res.json({ records, limit, offset });
    }
  } catch (err) { res.status(500).json({ error: 'Failed' }); }
});

router.get('/stats', requireAuth, (req, res) => {
  try {
    let statExt = "", param = [];
    if (req.session.role === 'faculty') {
      statExt = " AND subject = ? AND section = ? AND period = ?";
      param = [req.session.subject || '', req.session.section || '', req.session.period || ''];
    }
    const stats = queryOne(`SELECT COUNT(*) as total, SUM(CASE WHEN status='present' THEN 1 ELSE 0 END) as present FROM attendance_records WHERE DATE(timestamp) = DATE('now') ${statExt}`, param);
    const trend = queryAll(`SELECT DATE(timestamp) as date, COUNT(*) as total, SUM(CASE WHEN status='present' THEN 1 ELSE 0 END) as present FROM attendance_records WHERE timestamp >= DATE('now','-30 days') ${statExt} GROUP BY DATE(timestamp) ORDER BY date ASC`, param);
    
    // Dept stats can remain unfiltered as they are an overview, or we can filter it:
    let dExt = "";
    if (req.session.role === 'faculty') {
      dExt = " AND ar.subject = ? AND ar.section = ? AND ar.period = ?";
    }
    const deptStats = queryAll(`SELECT u.department, COUNT(DISTINCT u.id) as total_users, COUNT(DISTINCT CASE WHEN ar.status='present' AND DATE(ar.timestamp)=DATE('now') THEN ar.user_id END) as present_today FROM users u LEFT JOIN attendance_records ar ON u.id = ar.user_id ${dExt} WHERE u.department != '' GROUP BY u.department`, param);
    res.json({ stats, trend, deptStats });
  } catch (err) { res.status(500).json({ error: 'Failed' }); }
});

export default router;
