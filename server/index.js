import express from 'express';
import session from 'express-session';
import cors from 'cors';
import { initDB } from './database.js';
import authRoutes from './routes/auth.js';
import enrollmentRoutes from './routes/enrollment.js';
import attendanceRoutes from './routes/attendance.js';
import adminRoutes from './routes/admin.js';

const app = express();
const PORT = 3001;

app.use(cors({ origin: 'http://localhost:5173', credentials: true }));
app.use(express.json({ limit: '10mb' }));
app.use(session({
  secret: 'smartattend-secret-key-2024',
  resave: false,
  saveUninitialized: false,
  cookie: { maxAge: 24 * 60 * 60 * 1000, httpOnly: true, sameSite: 'lax' },
}));

app.use('/api/auth', authRoutes);
app.use('/api/enrollment', enrollmentRoutes);
app.use('/api/attendance', attendanceRoutes);
app.use('/api/admin', adminRoutes);
app.get('/api/health', (req, res) => res.json({ status: 'ok', time: new Date().toISOString() }));

async function start() {
  await initDB();
  app.listen(PORT, () => {
    console.log(`\n🚀 SmartAttend API running on http://localhost:${PORT}`);
    console.log(`📊 Health check: http://localhost:${PORT}/api/health\n`);
  });
}

start();
