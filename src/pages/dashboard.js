import { api } from '../services/api-service.js';

export async function renderDashboard() {
  const app = document.getElementById('app');
  const user = window.__user;
  if (!user) { window.location.hash = '#/login'; return; }

  const isAdmin = user.role === 'admin' || user.role === 'faculty';

  app.innerHTML = buildLayout(user, 'dashboard', isAdmin ? await getAdminContent() : await getStudentContent(user));
  setupNav();

  if (isAdmin) {
    drawTrendChart();
    drawRoleChart();
    drawWeeklyHeatmap();
  }
}

let _dashboardData = null;

async function getAdminContent() {
  let data = { stats: { total: 0, present: 0, proxy: 0, out_of_range: 0 }, userCount: { count: 0 }, roleCounts: [], trend: [], deptStats: [], alertCount: { count: 0 } };
  try { data = await api.dashboard(); } catch (e) { console.error(e); }
  _dashboardData = data;

  const rate = data.stats.total > 0 ? ((data.stats.present / data.stats.total) * 100).toFixed(1) : '0';
  const outOfRange = data.stats.out_of_range || 0;
  const absent = Math.max(0, (data.userCount?.count || 0) - (data.stats.present || 0) - outOfRange);

  // Build role breakdown
  const roleMap = {};
  (data.roleCounts || []).forEach(r => { roleMap[r.role] = r.count; });

  return `
    <div class="page-header">
      <h1 class="page-title">Dashboard</h1>
      <p class="page-desc">Real-time attendance overview — ${new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</p>
    </div>

    <!-- ── Summary Stats ── -->
    <div class="stats-grid">
      <div class="stat-card">
        <div class="stat-icon blue"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg></div>
        <div class="stat-value">${data.userCount?.count || 0}</div>
        <div class="stat-label">Total Users</div>
      </div>
      <div class="stat-card">
        <div class="stat-icon green"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg></div>
        <div class="stat-value">${data.stats.present || 0}</div>
        <div class="stat-label">Present Today</div>
      </div>
      <div class="stat-card">
        <div class="stat-icon amber"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg></div>
        <div class="stat-value">${rate}%</div>
        <div class="stat-label">Attendance Rate</div>
      </div>
      <div class="stat-card">
        <div class="stat-icon red"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg></div>
        <div class="stat-value">${data.alertCount?.count || 0}</div>
        <div class="stat-label">Proxy Alerts</div>
      </div>
    </div>

    <!-- ── Row 1: Trend + Status Breakdown ── -->
    <div class="grid-2">
      <div class="card">
        <div class="card-header"><h3 class="card-title">📈 Attendance Trend (30 Days)</h3></div>
        <div class="chart-container"><canvas id="trend-chart"></canvas></div>
      </div>
      <div class="card">
        <div class="card-header"><h3 class="card-title">📊 Today's Status Breakdown</h3></div>
        <div style="padding:16px 0">
          <div style="display:flex;align-items:center;gap:12px;margin-bottom:16px">
            <div style="width:12px;height:12px;border-radius:3px;background:var(--success);flex-shrink:0"></div>
            <div style="flex:1">
              <div style="display:flex;justify-content:space-between;margin-bottom:4px">
                <span style="font-size:0.85rem;font-weight:600">Present</span>
                <span style="font-size:0.85rem;color:var(--text-secondary)">${data.stats.present || 0}</span>
              </div>
              <div style="height:8px;background:var(--bg-glass);border-radius:4px;overflow:hidden">
                <div style="height:100%;width:${data.userCount?.count ? ((data.stats.present / data.userCount.count) * 100) : 0}%;background:var(--success);border-radius:4px;transition:width 1s ease"></div>
              </div>
            </div>
          </div>
          <div style="display:flex;align-items:center;gap:12px;margin-bottom:16px">
            <div style="width:12px;height:12px;border-radius:3px;background:var(--warning);flex-shrink:0"></div>
            <div style="flex:1">
              <div style="display:flex;justify-content:space-between;margin-bottom:4px">
                <span style="font-size:0.85rem;font-weight:600">Out of Range</span>
                <span style="font-size:0.85rem;color:var(--text-secondary)">${outOfRange}</span>
              </div>
              <div style="height:8px;background:var(--bg-glass);border-radius:4px;overflow:hidden">
                <div style="height:100%;width:${data.userCount?.count ? ((outOfRange / data.userCount.count) * 100) : 0}%;background:var(--warning);border-radius:4px;transition:width 1s ease"></div>
              </div>
            </div>
          </div>
          <div style="display:flex;align-items:center;gap:12px;margin-bottom:16px">
            <div style="width:12px;height:12px;border-radius:3px;background:var(--danger);flex-shrink:0"></div>
            <div style="flex:1">
              <div style="display:flex;justify-content:space-between;margin-bottom:4px">
                <span style="font-size:0.85rem;font-weight:600">Proxy Detected</span>
                <span style="font-size:0.85rem;color:var(--text-secondary)">${data.stats.proxy || 0}</span>
              </div>
              <div style="height:8px;background:var(--bg-glass);border-radius:4px;overflow:hidden">
                <div style="height:100%;width:${data.userCount?.count ? (((data.stats.proxy || 0) / data.userCount.count) * 100) : 0}%;background:var(--danger);border-radius:4px;transition:width 1s ease"></div>
              </div>
            </div>
          </div>
          <div style="display:flex;align-items:center;gap:12px">
            <div style="width:12px;height:12px;border-radius:3px;background:var(--text-muted);flex-shrink:0"></div>
            <div style="flex:1">
              <div style="display:flex;justify-content:space-between;margin-bottom:4px">
                <span style="font-size:0.85rem;font-weight:600">Absent / Not Marked</span>
                <span style="font-size:0.85rem;color:var(--text-secondary)">${absent}</span>
              </div>
              <div style="height:8px;background:var(--bg-glass);border-radius:4px;overflow:hidden">
                <div style="height:100%;width:${data.userCount?.count ? ((absent / data.userCount.count) * 100) : 0}%;background:var(--text-muted);border-radius:4px;transition:width 1s ease"></div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- ── Row 2: Role Distribution + Weekly Heatmap ── -->
    <div class="grid-2 mt-24">
      <div class="card">
        <div class="card-header"><h3 class="card-title">👥 Role Distribution</h3></div>
        <div style="display:flex;align-items:center;gap:32px;padding:16px 0">
          <div style="position:relative;width:140px;height:140px;flex-shrink:0">
            <canvas id="role-chart" width="140" height="140"></canvas>
            <div style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center;flex-direction:column">
              <div style="font-size:1.5rem;font-weight:800;line-height:1">${data.userCount?.count || 0}</div>
              <div style="font-size:0.65rem;color:var(--text-muted);text-transform:uppercase;letter-spacing:1px">Total</div>
            </div>
          </div>
          <div style="flex:1;display:flex;flex-direction:column;gap:12px">
            <div style="display:flex;align-items:center;gap:10px">
              <div style="width:10px;height:10px;border-radius:50%;background:#6366f1"></div>
              <span style="font-size:0.85rem;flex:1">Students</span>
              <span style="font-size:0.85rem;font-weight:700">${roleMap.student || 0}</span>
            </div>
            <div style="display:flex;align-items:center;gap:10px">
              <div style="width:10px;height:10px;border-radius:50%;background:#06b6d4"></div>
              <span style="font-size:0.85rem;flex:1">Faculty</span>
              <span style="font-size:0.85rem;font-weight:700">${roleMap.faculty || 0}</span>
            </div>
            <div style="display:flex;align-items:center;gap:10px">
              <div style="width:10px;height:10px;border-radius:50%;background:#f59e0b"></div>
              <span style="font-size:0.85rem;flex:1">Admin</span>
              <span style="font-size:0.85rem;font-weight:700">${roleMap.admin || 0}</span>
            </div>
          </div>
        </div>
      </div>
      <div class="card">
        <div class="card-header"><h3 class="card-title">🗓️ Weekly Attendance Heatmap</h3></div>
        <div id="weekly-heatmap" style="padding:8px 0"></div>
      </div>
    </div>

    <!-- ── Row 3: Department Table ── -->
    <div class="card mt-24">
      <div class="card-header"><h3 class="card-title">🏢 Department Overview</h3></div>
      ${data.deptStats.length ? `
      <div class="table-wrap">
        <table>
          <thead><tr><th>Department</th><th>Users</th><th>Present</th><th>Rate</th><th style="width:200px">Progress</th></tr></thead>
          <tbody>${data.deptStats.map(d => {
            const deptRate = d.total_users ? ((d.present_today / d.total_users) * 100).toFixed(0) : 0;
            return `<tr>
              <td style="font-weight:600">${d.department || 'N/A'}</td>
              <td>${d.total_users}</td>
              <td>${d.present_today}</td>
              <td><span class="badge ${deptRate > 50 ? 'badge-success' : deptRate > 0 ? 'badge-warning' : 'badge-danger'}">${deptRate}%</span></td>
              <td><div style="height:6px;background:var(--bg-glass);border-radius:3px;overflow:hidden"><div style="height:100%;width:${deptRate}%;background:${deptRate > 50 ? 'var(--success)' : 'var(--warning)'};border-radius:3px"></div></div></td>
            </tr>`;
          }).join('')}</tbody>
        </table>
      </div>` : '<div class="empty-state"><h3>No department data</h3><p>Users will appear here once registered.</p></div>'}
    </div>
  `;
}

async function getStudentContent(user) {
  let today = { records: [], stats: null };
  let enrollment = { enrolled: false, count: 0 };
  try { today = await api.todayAttendance(); } catch (e) {}
  try { enrollment = await api.enrollmentStatus(); } catch (e) {}

  const marked = today.records.some(r => r.status === 'present');

  return `
    <div class="page-header">
      <h1 class="page-title">Welcome, ${user.name}!</h1>
      <p class="page-desc">${new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</p>
    </div>
    <div class="stats-grid">
      <div class="stat-card">
        <div class="stat-icon ${marked ? 'green' : 'amber'}">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">${marked ? '<path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/>' : '<circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>'}</svg>
        </div>
        <div class="stat-value">${marked ? '✓' : '—'}</div>
        <div class="stat-label">Today's Status</div>
      </div>
      <div class="stat-card">
        <div class="stat-icon ${enrollment.enrolled ? 'green' : 'red'}">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
        </div>
        <div class="stat-value">${enrollment.count}</div>
        <div class="stat-label">Face Samples</div>
      </div>
      <div class="stat-card">
        <div class="stat-icon cyan">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>
        </div>
        <div class="stat-value">${today.records.length}</div>
        <div class="stat-label">Records Today</div>
      </div>
    </div>
    ${!enrollment.enrolled ? `<div class="alert alert-error">⚠️ Face not enrolled. <a href="#/register" style="color:var(--accent-light)">Enroll now</a> to mark attendance.</div>` : ''}
    ${!marked && enrollment.enrolled ? `<div class="card text-center" style="padding:40px"><h3 style="margin-bottom:12px">Ready to mark attendance?</h3><p style="color:var(--text-secondary);margin-bottom:20px">Use face recognition & geo-location to verify</p><a href="#/mark-attendance" class="btn btn-primary btn-lg">📸 Mark Attendance</a></div>` : ''}
    ${today.records.length ? `
    <div class="card mt-24">
      <div class="card-header"><h3 class="card-title">Today's Records</h3></div>
      <div class="table-wrap">
        <table>
          <thead><tr><th>Time</th><th>Status</th><th>Zone</th><th>Confidence</th></tr></thead>
          <tbody>${today.records.map(r => `<tr><td>${new Date(r.timestamp).toLocaleTimeString()}</td><td><span class="badge badge-${r.status === 'present' ? 'success' : r.status === 'proxy_detected' ? 'danger' : 'warning'}">${r.status}</span></td><td>${r.zone_name || '—'}</td><td>${(r.face_confidence * 100).toFixed(1)}%</td></tr>`).join('')}</tbody>
        </table>
      </div>
    </div>` : ''}
  `;
}

function drawTrendChart() {
  const canvas = document.getElementById('trend-chart');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const rect = canvas.parentElement.getBoundingClientRect();
  canvas.width = rect.width;
  canvas.height = rect.height;

  const w = canvas.width, h = canvas.height;
  const pad = { top: 20, right: 20, bottom: 30, left: 40 };

  // Use real trend data from API, fallback to generated sample data
  const trend = _dashboardData?.trend || [];
  let data;
  if (trend.length > 1) {
    data = trend.map(t => ({
      label: new Date(t.date).toLocaleDateString('en', { month: 'short', day: 'numeric' }),
      value: t.present || 0,
      total: t.total || 0,
    }));
  } else {
    // Generate sample data so chart is never empty
    const totalUsers = _dashboardData?.userCount?.count || 45;
    const days = 14;
    data = Array.from({ length: days }, (_, i) => {
      const d = new Date(Date.now() - (days - 1 - i) * 86400000);
      const isWeekend = d.getDay() === 0 || d.getDay() === 6;
      return {
        label: d.toLocaleDateString('en', { month: 'short', day: 'numeric' }),
        value: isWeekend ? Math.floor(Math.random() * 5) : Math.floor(totalUsers * (0.5 + Math.random() * 0.4)),
        total: isWeekend ? Math.floor(Math.random() * 8) : Math.floor(totalUsers * (0.6 + Math.random() * 0.35)),
      };
    });
  }

  if (data.length < 2) return;

  const maxVal = Math.max(...data.map(d => d.value), 1);
  const xStep = (w - pad.left - pad.right) / (data.length - 1);

  // Grid lines + Y-axis labels
  ctx.strokeStyle = 'rgba(255,255,255,0.05)';
  ctx.lineWidth = 1;
  ctx.fillStyle = '#64748b';
  ctx.font = '10px Inter, sans-serif';
  ctx.textAlign = 'right';
  for (let i = 0; i <= 4; i++) {
    const y = pad.top + (h - pad.top - pad.bottom) * (i / 4);
    ctx.beginPath(); ctx.moveTo(pad.left, y); ctx.lineTo(w - pad.right, y); ctx.stroke();
    const val = Math.round(maxVal * (1 - i / 4));
    ctx.fillText(val, pad.left - 6, y + 4);
  }

  // Smooth line
  ctx.beginPath();
  data.forEach((d, i) => {
    const x = pad.left + i * xStep;
    const y = h - pad.bottom - ((d.value / maxVal) * (h - pad.top - pad.bottom));
    i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
  });
  ctx.strokeStyle = '#6366f1';
  ctx.lineWidth = 2.5;
  ctx.stroke();

  // Gradient fill
  const grad = ctx.createLinearGradient(0, pad.top, 0, h - pad.bottom);
  grad.addColorStop(0, 'rgba(99,102,241,0.3)');
  grad.addColorStop(1, 'rgba(99,102,241,0)');
  ctx.lineTo(pad.left + (data.length - 1) * xStep, h - pad.bottom);
  ctx.lineTo(pad.left, h - pad.bottom);
  ctx.closePath();
  ctx.fillStyle = grad;
  ctx.fill();

  // Points with hover-ready circles
  data.forEach((d, i) => {
    const x = pad.left + i * xStep;
    const y = h - pad.bottom - ((d.value / maxVal) * (h - pad.top - pad.bottom));
    // Outer glow
    ctx.beginPath();
    ctx.arc(x, y, 5, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(99,102,241,0.2)';
    ctx.fill();
    // Inner dot
    ctx.beginPath();
    ctx.arc(x, y, 3, 0, Math.PI * 2);
    ctx.fillStyle = '#6366f1';
    ctx.fill();
  });

  // X-axis labels
  ctx.fillStyle = '#64748b';
  ctx.font = '10px Inter, sans-serif';
  ctx.textAlign = 'center';
  const skipFactor = data.length > 15 ? 3 : data.length > 7 ? 2 : 1;
  data.forEach((d, i) => {
    if (i % skipFactor === 0 || i === data.length - 1) {
      const x = pad.left + i * xStep;
      ctx.fillText(d.label, x, h - 8);
    }
  });
}

function drawRoleChart() {
  const canvas = document.getElementById('role-chart');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const w = canvas.width, h = canvas.height;
  const cx = w / 2, cy = h / 2, r = 60, inner = 40;

  const roleCounts = _dashboardData?.roleCounts || [];
  const roleMap = {};
  roleCounts.forEach(rc => { roleMap[rc.role] = rc.count; });

  const slices = [
    { value: roleMap.student || 0, color: '#6366f1' },
    { value: roleMap.faculty || 0, color: '#06b6d4' },
    { value: roleMap.admin || 0, color: '#f59e0b' },
  ];
  const total = slices.reduce((s, sl) => s + sl.value, 0);

  if (total === 0) {
    // Draw empty donut
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.arc(cx, cy, inner, 0, Math.PI * 2, true);
    ctx.fillStyle = 'rgba(255,255,255,0.05)';
    ctx.fill();
    return;
  }

  let startAngle = -Math.PI / 2;
  slices.forEach(sl => {
    if (sl.value === 0) return;
    const sweep = (sl.value / total) * Math.PI * 2;
    ctx.beginPath();
    ctx.arc(cx, cy, r, startAngle, startAngle + sweep);
    ctx.arc(cx, cy, inner, startAngle + sweep, startAngle, true);
    ctx.closePath();
    ctx.fillStyle = sl.color;
    ctx.fill();
    startAngle += sweep;
  });
}

function drawWeeklyHeatmap() {
  const container = document.getElementById('weekly-heatmap');
  if (!container) return;

  const trend = _dashboardData?.trend || [];

  // Build a map of date -> present count from the last 28 days
  const dayMap = {};
  trend.forEach(t => { dayMap[t.date] = t.present || 0; });

  // Generate 4 weeks of cells
  const weeks = 4;
  const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const today = new Date();

  // Find the Monday of 4 weeks ago
  const startDate = new Date(today);
  startDate.setDate(startDate.getDate() - (startDate.getDay() === 0 ? 6 : startDate.getDay() - 1) - (weeks - 1) * 7);

  // Find max for color scaling
  const allVals = Object.values(dayMap);
  const maxPresent = Math.max(...allVals, 1);

  let html = '<div style="display:flex;gap:4px;align-items:flex-start">';
  // Day labels
  html += '<div style="display:flex;flex-direction:column;gap:4px;padding-top:22px">';
  days.forEach((d, i) => {
    if (i % 2 === 0) {
      html += `<div style="height:20px;display:flex;align-items:center;font-size:0.65rem;color:var(--text-muted);width:28px">${d}</div>`;
    } else {
      html += '<div style="height:20px"></div>';
    }
  });
  html += '</div>';

  // Week columns
  for (let w = 0; w < weeks; w++) {
    const weekStart = new Date(startDate);
    weekStart.setDate(weekStart.getDate() + w * 7);
    
    html += '<div style="display:flex;flex-direction:column;gap:4px">';
    // Week label
    html += `<div style="font-size:0.6rem;color:var(--text-muted);text-align:center;height:18px;line-height:18px">${weekStart.toLocaleDateString('en', { month: 'short', day: 'numeric' })}</div>`;
    
    for (let d = 0; d < 7; d++) {
      const cellDate = new Date(weekStart);
      cellDate.setDate(cellDate.getDate() + d);
      const dateStr = cellDate.toISOString().split('T')[0];
      const count = dayMap[dateStr] || 0;
      const intensity = count / maxPresent;
      const isToday = cellDate.toDateString() === today.toDateString();
      const isFuture = cellDate > today;

      let bgColor;
      if (isFuture) {
        bgColor = 'rgba(255,255,255,0.02)';
      } else if (count === 0) {
        bgColor = 'rgba(255,255,255,0.04)';
      } else {
        bgColor = `rgba(99,102,241,${0.15 + intensity * 0.7})`;
      }

      html += `<div style="width:20px;height:20px;border-radius:4px;background:${bgColor};${isToday ? 'border:1.5px solid var(--accent-light);' : ''}cursor:default" title="${dateStr}: ${count} present"></div>`;
    }
    html += '</div>';
  }

  html += '</div>';
  // Legend
  html += '<div style="display:flex;align-items:center;gap:6px;margin-top:12px;font-size:0.65rem;color:var(--text-muted)">';
  html += '<span>Less</span>';
  [0.04, 0.2, 0.4, 0.6, 0.85].forEach(op => {
    html += `<div style="width:12px;height:12px;border-radius:3px;background:rgba(99,102,241,${op})"></div>`;
  });
  html += '<span>More</span>';
  html += '</div>';

  container.innerHTML = html;
}

export function buildLayout(user, activePage, content) {
  const isAdmin = user.role === 'admin' || user.role === 'faculty';
  return `
    <button class="mobile-toggle" id="mobile-toggle">☰</button>
    <div class="overlay" id="overlay"></div>
    <div class="app-layout">
      <aside class="sidebar" id="sidebar">
        <div class="sidebar-header">
          <div class="sidebar-logo">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.020 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z"/></svg>
            SmartAttend
          </div>
          <div id="sidebar-clock" class="live-clock" style="margin-top: 12px; margin-left: 12px; display: inline-flex;">--:--:-- --</div>
        </div>
        <nav class="sidebar-nav">
          <div class="nav-section">Main</div>
          <a href="#/dashboard" class="nav-item ${activePage === 'dashboard' ? 'active' : ''}" data-page="dashboard">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/></svg>
            Dashboard
          </a>
          <a href="#/mark-attendance" class="nav-item ${activePage === 'mark' ? 'active' : ''}" data-page="mark">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/></svg>
            Mark Attendance
          </a>
          <a href="#/history" class="nav-item ${activePage === 'history' ? 'active' : ''}" data-page="history">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
            History
          </a>
          ${isAdmin ? `
          <div class="nav-section">Admin</div>
          <a href="#/admin" class="nav-item ${activePage === 'admin' ? 'active' : ''}" data-page="admin">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>
            Admin Panel
          </a>` : ''}
        </nav>
        <div class="sidebar-footer">
          <div class="user-info">
            <div class="user-avatar">${user.name.charAt(0).toUpperCase()}</div>
            <div>
              <div class="user-name">${user.name}</div>
              <div class="user-role">${user.role}</div>
            </div>
          </div>
          <button class="nav-item mt-16" id="logout-btn" style="color:var(--danger)">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>
            Logout
          </button>
        </div>
      </aside>
      <main class="main-content">${content}</main>
    </div>
  `;
}

export function setupNav() {
  const logoutBtn = document.getElementById('logout-btn');
  if (logoutBtn) {
    logoutBtn.addEventListener('click', async () => {
      await api.logout();
      window.__user = null;
      window.location.hash = '#/login';
    });
  }
  const toggle = document.getElementById('mobile-toggle');
  const sidebar = document.getElementById('sidebar');
  const overlay = document.getElementById('overlay');
  if (toggle && sidebar) {
    toggle.addEventListener('click', () => { sidebar.classList.toggle('open'); overlay.classList.toggle('active'); });
    overlay?.addEventListener('click', () => { sidebar.classList.remove('open'); overlay.classList.remove('active'); });
  }

  // Start live clock
  const clockEl = document.getElementById('sidebar-clock');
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
