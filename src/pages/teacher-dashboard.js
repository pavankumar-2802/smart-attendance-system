// Teacher Dashboard — View attendance records, student geo-locations, photos
import { api } from '../services/api-service.js';

export async function renderTeacherDashboard() {
  const app = document.getElementById('app');
  const user = window.__user;
  if (!user || (user.role !== 'faculty' && user.role !== 'admin')) {
    window.location.hash = '#/login';
    return;
  }

  // Fetch all data
  let dashData = { stats: { total: 0, present: 0, proxy: 0, out_of_range: 0 }, userCount: { count: 0 }, roleCounts: [], trend: [], deptStats: [], alertCount: { count: 0 } };
  let todayData = { records: [], stats: null };
  let users = [];
  let historyData = { records: [] };

  try { dashData = await api.dashboard(); } catch (e) { console.error('Dashboard:', e); }
  try { todayData = await api.todayAttendance(); } catch (e) { console.error('Today:', e); }
  try { users = await api.users(); } catch (e) { console.error('Users:', e); }
  try { historyData = await api.attendanceHistory(200, 0); } catch (e) { console.error('History:', e); }

  const studentUsers = users.filter(u => u.role === 'student');
  const enrolledStudents = studentUsers.filter(u => u.desc_count > 0);
  
  let statsHtml = '';
  if (user.role === 'faculty') {
    const p = todayData.stats?.present || 0;
    const o = todayData.stats?.out_of_range || 0;
    const pr = todayData.stats?.proxy || 0;
    statsHtml = `
      <div class="stat-card"><div class="stat-icon blue"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg></div><div class="stat-value">${todayData.records.length}</div><div class="stat-label">Total Records</div></div>
      <div class="stat-card"><div class="stat-icon green"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg></div><div class="stat-value">${p}</div><div class="stat-label">Present</div></div>
      <div class="stat-card"><div class="stat-icon amber"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0118 0z"/><circle cx="12" cy="10" r="3"/></svg></div><div class="stat-value">${o}</div><div class="stat-label">Out of Range</div></div>
      <div class="stat-card"><div class="stat-icon red"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg></div><div class="stat-value">${pr}</div><div class="stat-label">Proxy Alerts</div></div>
    `;
  } else {
    const rate = dashData.stats.total > 0 ? ((dashData.stats.present / dashData.stats.total) * 100).toFixed(1) : '0';
    statsHtml = `
      <div class="stat-card"><div class="stat-icon blue"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg></div><div class="stat-value">${studentUsers.length}</div><div class="stat-label">Total Students</div></div>
      <div class="stat-card"><div class="stat-icon green"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg></div><div class="stat-value">${dashData.stats.present || 0}</div><div class="stat-label">Present Today</div></div>
      <div class="stat-card"><div class="stat-icon amber"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg></div><div class="stat-value">${rate}%</div><div class="stat-label">Attendance Rate</div></div>
      <div class="stat-card"><div class="stat-icon red"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg></div><div class="stat-value">${dashData.alertCount?.count || 0}</div><div class="stat-label">Proxy Alerts</div></div>
    `;
  }

  app.innerHTML = `
    <button class="mobile-toggle" id="mobile-toggle">☰</button>
    <div class="overlay" id="overlay"></div>
    <div class="app-layout">
      <!-- Sidebar -->
      <aside class="sidebar teacher-sidebar" id="sidebar">
        <div class="sidebar-header">
          <div class="sidebar-logo teacher-logo">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
              <path d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z"/>
            </svg>
            SmartAttend
          </div>
          <div class="teacher-badge">Teacher Portal</div>
          <div id="teacher-sidebar-clock" class="live-clock" style="margin-top: 12px; display: inline-flex;">--:--:-- --</div>
        </div>
        <nav class="sidebar-nav">
          <div class="nav-section">Overview</div>
          <a class="nav-item active" data-tab="overview" id="nav-overview">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/></svg>
            Dashboard
          </a>
          <a class="nav-item" data-tab="attendance" id="nav-attendance">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>
            Attendance Records
          </a>
          <a class="nav-item" data-tab="students" id="nav-students">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>
            Students
          </a>
          <a class="nav-item" data-tab="geo" id="nav-geo">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0118 0z"/><circle cx="12" cy="10" r="3"/></svg>
            Geo-Locations
          </a>
          ${user.role === 'admin' ? `
          <a class="nav-item" href="#/admin" style="margin-top: 16px; border-top: 1px solid var(--border); padding-top: 16px;">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>
            Admin Panel
          </a>
          ` : ''}
        </nav>
        <div class="sidebar-footer">
          <div class="user-info">
            <div class="user-avatar teacher-avatar">${user.name.charAt(0).toUpperCase()}</div>
            <div>
              <div class="user-name">${user.name}</div>
              <div class="user-role">${user.role}</div>
            </div>
          </div>
          <button class="nav-item mt-16" id="teacher-logout-btn" style="color:var(--danger)">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>
            Logout
          </button>
        </div>
      </aside>

      <!-- Main Content -->
      <main class="main-content">
        <!-- Overview Tab -->
        <div class="tab-panel" id="panel-overview">
          <div class="page-header">
            <h1 class="page-title">${user.role === 'faculty' ? `${user.subject} (${user.section})` : 'Teacher Dashboard'}</h1>
            <p class="page-desc">${user.role === 'faculty' ? user.period : 'All Classes Overview'} — ${new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</p>
          </div>

          <div class="stats-grid">
            ${statsHtml}
          </div>

          <!-- Today's Attendance Preview -->
          <div class="card">
            <div class="card-header" style="display:flex;justify-content:space-between;align-items:center">
              <h3 class="card-title">📋 Today's Attendance</h3>
              <span class="badge badge-info">${todayData.records.length} records</span>
            </div>
            ${todayData.records.length ? `
            <div class="table-wrap">
              <table>
                <thead><tr><th>Name</th><th>Dept</th><th>Time</th><th>Status</th><th>Confidence</th><th>Distance</th></tr></thead>
                <tbody>${todayData.records.slice(0, 10).map(r => `<tr>
                  <td style="font-weight:600">${r.name || '—'}</td>
                  <td>${r.department || '—'}</td>
                  <td>${formatLocalTime(r.timestamp)}</td>
                  <td><span class="badge badge-${r.status === 'present' ? 'success' : r.status === 'proxy_detected' ? 'danger' : 'warning'}">${r.status.replace(/_/g, ' ')}</span></td>
                  <td>${(r.face_confidence * 100).toFixed(1)}%</td>
                  <td>${r.geo_distance?.toFixed(0) || '—'}m</td>
                </tr>`).join('')}</tbody>
              </table>
            </div>
            ${todayData.records.length > 10 ? `<div style="text-align:center;padding:12px;font-size:0.8rem;color:var(--text-muted)">Showing 10 of ${todayData.records.length} records. Click "Attendance Records" for full view.</div>` : ''}
            ` : '<div class="empty-state"><h3>No attendance records today</h3><p>Students will appear here once they mark attendance.</p></div>'}
          </div>
        </div>

        <!-- Attendance Tab -->
        <div class="tab-panel" id="panel-attendance" style="display:none">
          <div class="page-header flex-between">
            <div>
              <h1 class="page-title">Attendance Records</h1>
              <p class="page-desc">${historyData.records.length} total records</p>
            </div>
            <button class="btn btn-secondary btn-sm" id="teacher-export-csv">📥 Export CSV</button>
          </div>
          <div class="card">
            ${historyData.records.length ? `
            <div class="table-wrap">
              <table>
                <thead><tr><th>Name</th><th>Dept</th><th>Date</th><th>Time</th><th>Status</th><th>Zone</th><th>Confidence</th><th>Distance</th></tr></thead>
                <tbody>${historyData.records.map(r => `<tr>
                  <td style="font-weight:600">${r.name || '—'}</td>
                  <td>${r.department || '—'}</td>
                  <td>${formatLocalTime(r.timestamp).split(',')[0]}</td>
                  <td>${formatLocalTime(r.timestamp)}</td>
                  <td><span class="badge badge-${r.status === 'present' ? 'success' : r.status === 'proxy_detected' ? 'danger' : 'warning'}">${r.status.replace(/_/g, ' ')}</span></td>
                  <td>${r.zone_name || '—'}</td>
                  <td>${(r.face_confidence * 100).toFixed(1)}%</td>
                  <td>${r.geo_distance?.toFixed(0) || '—'}m</td>
                </tr>`).join('')}</tbody>
              </table>
            </div>
            ` : '<div class="empty-state"><h3>No records yet</h3><p>Attendance records will appear here.</p></div>'}
          </div>
        </div>

        <!-- Students Tab -->
        <div class="tab-panel" id="panel-students" style="display:none">
          <div class="page-header">
            <h1 class="page-title">Students</h1>
            <p class="page-desc">${studentUsers.length} students registered · ${enrolledStudents.length} face enrolled</p>
          </div>
          <div class="student-photo-grid">
            ${studentUsers.map(s => `
              <div class="student-photo-card">
                <div class="student-avatar-large ${s.desc_count > 0 ? 'enrolled' : 'not-enrolled'}">
                  <span>${s.name.charAt(0).toUpperCase()}</span>
                  ${s.desc_count > 0 ? '<div class="enrolled-badge">✓</div>' : '<div class="not-enrolled-badge">!</div>'}
                </div>
                <div class="student-photo-info">
                  <div class="student-photo-name">${s.name}</div>
                  <div class="student-photo-dept">${s.department || 'No department'}</div>
                  <div class="student-photo-email">${s.email}</div>
                  <span class="badge ${s.desc_count > 0 ? 'badge-success' : 'badge-warning'}" style="margin-top:8px">
                    ${s.desc_count > 0 ? `✓ ${s.desc_count} face samples` : '⚠ Not enrolled'}
                  </span>
                </div>
              </div>
            `).join('')}
          </div>
          ${studentUsers.length === 0 ? '<div class="card"><div class="empty-state"><h3>No students</h3><p>Students will appear here once registered.</p></div></div>' : ''}
        </div>

        <!-- Geo Tab -->
        <div class="tab-panel" id="panel-geo" style="display:none">
          <div class="page-header">
            <h1 class="page-title">Geo-Location Records</h1>
            <p class="page-desc">Student locations when they marked attendance</p>
          </div>
          <div class="card">
            ${todayData.records.length ? `
            <div class="table-wrap">
              <table>
                <thead><tr><th>Student</th><th>Time</th><th>Zone</th><th>Distance</th><th>Status</th><th>Location</th></tr></thead>
                <tbody>${todayData.records.map(r => `<tr>
                  <td style="font-weight:600">${r.name || '—'}</td>
                  <td>${new Date(r.timestamp).toLocaleTimeString()}</td>
                  <td>${r.zone_name || '—'}</td>
                  <td>${r.geo_distance?.toFixed(0) || '—'}m</td>
                  <td><span class="badge badge-${r.geo_distance && r.geo_distance < 500 ? 'success' : 'warning'}">${r.geo_distance && r.geo_distance < 500 ? 'In Range' : 'Out of Range'}</span></td>
                  <td style="font-size:0.8rem;color:var(--text-muted)">
                    <div class="geo-indicator ${r.geo_distance && r.geo_distance < 500 ? 'geo-ok' : 'geo-warn'}">
                      <span class="geo-dot"></span>
                      ${r.geo_distance ? r.geo_distance.toFixed(0) + 'm from zone' : 'N/A'}
                    </div>
                  </td>
                </tr>`).join('')}</tbody>
              </table>
            </div>
            ` : '<div class="empty-state"><h3>No geo records today</h3><p>Location data will appear when students mark attendance.</p></div>'}
          </div>

          <!-- Geo Zones -->
          <div class="card mt-24">
            <div class="card-header"><h3 class="card-title">📍 Configured Geo-Zones</h3></div>
            <div id="geo-zones-list"></div>
          </div>
        </div>
      </main>

      <!-- AI Chat Widget -->
      <div class="ai-fab" id="ai-fab">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="24" height="24"><path d="M12 2a2 2 0 0 1 2 2v2a2 2 0 0 1-2 2 2 2 0 0 1-2-2V4a2 2 0 0 1 2-2z"/><path d="M12 8a6 6 0 0 1 6 6v4a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2v-4a6 6 0 0 1 6-6z"/><line x1="8" y1="14" x2="8" y2="14"/><line x1="16" y1="14" x2="16" y2="14"/></svg>
      </div>
      <div class="ai-chat-window" id="ai-chat-window">
        <div class="ai-chat-header">
          <div class="ai-chat-header-title">
            <div class="ai-chat-icon">
              <svg viewBox="0 0 24 24" fill="white" stroke="white" stroke-width="2" width="16" height="16"><path d="M12 2a2 2 0 0 1 2 2v2a2 2 0 0 1-2 2 2 2 0 0 1-2-2V4a2 2 0 0 1 2-2z"/><path d="M12 8a6 6 0 0 1 6 6v4a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2v-4a6 6 0 0 1 6-6z"/></svg>
            </div>
            SmartAttend AI
          </div>
          <button class="ai-close-btn" id="ai-close-btn">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="18" height="18"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
          </button>
        </div>
        <div class="ai-chat-messages" id="ai-chat-messages">
          <div class="ai-msg bot">Hi! I'm your SmartAttend assistant. I can help you analyze attendance data. Ask me "Who is absent?" or "Summarize today".</div>
        </div>
        <div class="ai-chat-input-area">
          <input type="text" class="ai-chat-input" id="ai-chat-input" placeholder="Ask about attendance..." autocomplete="off">
          <button class="ai-chat-send" id="ai-chat-send">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="18" height="18"><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg>
          </button>
        </div>
      </div>
    </div>
  `;

  // Load geo zones
  loadGeoZones();

  // Setup navigation
  setupTeacherNav();
  setupTeacherActions(historyData.records, user);

  // Setup AI Agent
  setupAiAgent(dashData, todayData, studentUsers, user);

  // Start live clock
  const clockEl = document.getElementById('teacher-sidebar-clock');
  if (clockEl) {
    const update = () => {
      clockEl.textContent = new Date().toLocaleTimeString('en-IN', {
        timeZone: 'Asia/Kolkata',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: true
      });
    };
    update();
    setInterval(update, 1000);
  }
}

async function loadGeoZones() {
  const container = document.getElementById('geo-zones-list');
  if (!container) return;
  try {
    const zones = await api.geoZones();
    if (zones.length) {
      container.innerHTML = `
        <div class="table-wrap">
          <table>
            <thead><tr><th>Zone Name</th><th>Latitude</th><th>Longitude</th><th>Radius</th><th>Status</th></tr></thead>
            <tbody>${zones.map(z => `<tr>
              <td style="font-weight:600">${z.name}</td>
              <td>${z.latitude.toFixed(5)}</td>
              <td>${z.longitude.toFixed(5)}</td>
              <td>${z.radius_meters}m</td>
              <td><span class="badge ${z.active ? 'badge-success' : 'badge-warning'}">${z.active ? 'Active' : 'Inactive'}</span></td>
            </tr>`).join('')}</tbody>
          </table>
        </div>
      `;
    } else {
      container.innerHTML = '<div class="empty-state"><h3>No zones configured</h3><p>Geo-zones are set by the administrator.</p></div>';
    }
  } catch (e) {
    container.innerHTML = '<div class="empty-state"><p>Failed to load zones.</p></div>';
  }
}

function setupTeacherNav() {
  // Sidebar tab navigation
  document.querySelectorAll('.nav-item[data-tab]').forEach(item => {
    item.addEventListener('click', (e) => {
      e.preventDefault();
      const tab = item.dataset.tab;
      document.querySelectorAll('.nav-item[data-tab]').forEach(n => n.classList.remove('active'));
      item.classList.add('active');
      document.querySelectorAll('.tab-panel').forEach(p => p.style.display = 'none');
      const panel = document.getElementById(`panel-${tab}`);
      if (panel) panel.style.display = 'block';

      // Close mobile sidebar
      document.getElementById('sidebar')?.classList.remove('open');
      document.getElementById('overlay')?.classList.remove('active');
    });
  });

  // Logout
  document.getElementById('teacher-logout-btn')?.addEventListener('click', async () => {
    await api.logout();
    window.__user = null;
    window.location.hash = '#/login';
  });

  // Mobile toggle
  const toggle = document.getElementById('mobile-toggle');
  const sidebar = document.getElementById('sidebar');
  const overlay = document.getElementById('overlay');
  if (toggle && sidebar) {
    toggle.addEventListener('click', () => { sidebar.classList.toggle('open'); overlay?.classList.toggle('active'); });
    overlay?.addEventListener('click', () => { sidebar.classList.remove('open'); overlay?.classList.remove('active'); });
  }
}

function setupTeacherActions(records, user) {
  // CSV Export
  document.getElementById('teacher-export-csv')?.addEventListener('click', () => {
    const headers = ['Name', 'Department', 'Date', 'Time', 'Status', 'Zone', 'Confidence', 'Distance'];
    const rows = records.map(r => [
      r.name || '', r.department || '',
      new Date(r.timestamp).toLocaleDateString(),
      new Date(r.timestamp).toLocaleTimeString(),
      r.status, r.zone_name || '',
      (r.face_confidence * 100).toFixed(1) + '%',
      (r.geo_distance?.toFixed(0) || '') + 'm'
    ]);
    const csv = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `teacher_attendance_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
  });
}

function setupAiAgent(dashData, todayData, studentUsers, user) {
  const fab = document.getElementById('ai-fab');
  const win = document.getElementById('ai-chat-window');
  const close = document.getElementById('ai-close-btn');
  const input = document.getElementById('ai-chat-input');
  const send = document.getElementById('ai-chat-send');
  const msgs = document.getElementById('ai-chat-messages');

  if (!fab) return;

  fab.addEventListener('click', () => {
    win.classList.add('open');
    fab.classList.add('open');
    input.focus();
  });

  close.addEventListener('click', () => {
    win.classList.remove('open');
    fab.classList.remove('open');
  });

  const addMsg = (text, type, htmlData = '') => {
    const d = document.createElement('div');
    d.className = `ai-msg ${type}`;
    d.textContent = text;
    if (htmlData) {
      const hd = document.createElement('div');
      hd.className = 'ai-msg-data';
      hd.innerHTML = htmlData;
      d.appendChild(hd);
    }
    msgs.appendChild(d);
    msgs.scrollTop = msgs.scrollHeight;
  };

  const processQuery = (q) => {
    q = q.toLowerCase();
    
    const typingMsg = document.createElement('div');
    typingMsg.className = 'ai-msg bot';
    typingMsg.textContent = '...';
    msgs.appendChild(typingMsg);
    msgs.scrollTop = msgs.scrollHeight;

    setTimeout(() => {
      typingMsg.remove();
      
      const presentRecords = todayData.records.filter(r => r.status === 'present');
      const presentIds = new Set(presentRecords.map(r => r.user_id));
      
      if (q.includes('project') || q.includes('about') || q.includes('what is smartattend')) {
        addMsg('SmartAttend is an AI-powered attendance system. It uses Face Recognition to verify student identity and Geo-Fencing to ensure they are actually in the classroom when marking attendance. It features role-based portals for students and teachers!', 'bot');
      }
      else if (q.includes('absent') || q.includes('missing')) {
        if (user.role === 'faculty') {
          addMsg('Because I do not have a full class roster, I can only tell you who has already marked attendance. Ask me "Who is present?" instead!', 'bot');
        } else {
          const absent = studentUsers.filter(s => !presentIds.has(s.id));
          const list = absent.slice(0, 5).map(s => s.name).join(', ');
          const html = absent.length > 5 ? `${list} and ${absent.length - 5} more` : list;
          addMsg(`There are ${absent.length} students absent today.`, 'bot', html || 'Everyone is present!');
        }
      } 
      else if ((q.includes('present') && (q.includes('name') || q.includes('who'))) || q.includes('who is here')) {
        if (presentRecords.length === 0) {
          addMsg('No one is present right now.', 'bot');
        } else {
          const list = presentRecords.slice(0, 5).map(r => r.name).join(', ');
          const html = presentRecords.length > 5 ? `${list} and ${presentRecords.length - 5} more` : list;
          addMsg(`There are ${presentRecords.length} students present.`, 'bot', html);
        }
      }
      else if (q.includes('present')) {
        const p = user.role === 'faculty' ? (todayData.stats?.present || 0) : (dashData.stats.present || 0);
        addMsg(`There are ${p} students present.`, 'bot');
      }
      else if (q.includes('geo') || q.includes('location') || q.includes('out of range') || q.includes('far')) {
        const outOfRange = todayData.records.filter(r => r.geo_distance && r.geo_distance >= 500);
        if (outOfRange.length > 0) {
          const list = outOfRange.map(r => `${r.name} (${r.geo_distance.toFixed(0)}m away)`).join('<br>');
          addMsg(`I found ${outOfRange.length} students who marked attendance outside the 500m radius.`, 'bot', list);
        } else {
          addMsg('All present students marked their attendance within the correct geo-location zone!', 'bot');
        }
      }
      else if (q.includes('summary') || q.includes('summarize')) {
        if (user.role === 'faculty') {
          addMsg(`Current Class Summary:`, 'bot', `Total Records: ${todayData.records.length}<br>Present: ${todayData.stats?.present || 0}<br>Out of Range: ${todayData.stats?.out_of_range || 0}<br>Proxy Alerts: ${todayData.stats?.proxy || 0}`);
        } else {
          const rate = studentUsers.length > 0 ? ((dashData.stats.present / studentUsers.length) * 100).toFixed(1) : 0;
          addMsg(`Today's Attendance Summary:`, 'bot', `Total Students: ${studentUsers.length}<br>Present: ${dashData.stats.present || 0}<br>Absent: ${studentUsers.length - (dashData.stats.present || 0)}<br>Rate: ${rate}%<br>Alerts: ${dashData.alertCount?.count || 0}`);
        }
      }
      else if (q.includes('proxy') || q.includes('alert') || q.includes('warning') || q.includes('suspicious')) {
        const alerts = user.role === 'faculty' ? (todayData.stats?.proxy || 0) : (dashData.alertCount?.count || 0);
        if (alerts > 0) {
          addMsg(`There are ${alerts} proxy alerts requiring your attention!`, 'bot');
        } else {
          addMsg('Great news! There are no proxy alerts.', 'bot');
        }
      }
      else if (q.includes('hi') || q.includes('hello')) {
        addMsg('Hello Teacher! How can I help you analyze the attendance today?', 'bot');
      }
      else {
        addMsg('I can help answer questions like "Who is present?", "Who is absent?", "Any geo-location issues?", "Summarize today", or "Any proxy alerts?".', 'bot');
      }
    }, 600);
  };

  const handleSend = () => {
    const q = input.value.trim();
    if (!q) return;
    addMsg(q, 'user');
    input.value = '';
    processQuery(q);
  };

  send.addEventListener('click', handleSend);
  input.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') handleSend();
  });
}

function formatLocalTime(ts) {
  if (!ts) return '—';
  // If the timestamp doesn't end with Z or an offset, append Z to force UTC interpretation
  const utcStr = (ts.includes('Z') || ts.includes('+') || ts.includes('T')) ? ts : ts.replace(' ', 'T') + 'Z';
  const date = new Date(utcStr);
  if (isNaN(date.getTime())) return ts;
  
  return date.toLocaleTimeString('en-IN', {
    timeZone: 'Asia/Kolkata',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: true
  });
}
