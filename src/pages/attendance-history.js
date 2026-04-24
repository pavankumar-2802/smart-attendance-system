import { api } from '../services/api-service.js';
import { buildLayout, setupNav } from './dashboard.js';

export async function renderAttendanceHistory() {
  const user = window.__user;
  if (!user) { window.location.hash = '#/login'; return; }

  let records = [];
  try {
    const data = await api.attendanceHistory(100, 0);
    records = data.records || [];
  } catch (e) {}

  const statusBadge = (s) => {
    const map = { present: 'badge-success', proxy_detected: 'badge-danger', out_of_range: 'badge-warning', no_face_match: 'badge-warning' };
    return `<span class="badge ${map[s] || 'badge-info'}">${s.replace(/_/g, ' ')}</span>`;
  };

  const app = document.getElementById('app');
  app.innerHTML = buildLayout(user, 'history', `
    <div class="page-header flex-between">
      <div>
        <h1 class="page-title">Attendance History</h1>
        <p class="page-desc">${records.length} records found</p>
      </div>
      <button class="btn btn-secondary btn-sm" id="export-csv">📥 Export CSV</button>
    </div>
    <div class="card">
      ${records.length ? `
      <div class="table-wrap">
        <table>
          <thead><tr>${user.role !== 'student' ? '<th>Name</th><th>Dept</th>' : ''}<th>Date</th><th>Time</th><th>Status</th><th>Zone</th><th>Confidence</th><th>Distance</th></tr></thead>
          <tbody>
            ${records.map(r => `<tr>
              ${user.role !== 'student' ? `<td>${r.name || '—'}</td><td>${r.department || '—'}</td>` : ''}
              <td>${new Date(r.timestamp).toLocaleDateString()}</td>
              <td>${new Date(r.timestamp).toLocaleTimeString()}</td>
              <td>${statusBadge(r.status)}</td>
              <td>${r.zone_name || '—'}</td>
              <td>${(r.face_confidence * 100).toFixed(1)}%</td>
              <td>${r.geo_distance?.toFixed(0) || '—'}m</td>
            </tr>`).join('')}
          </tbody>
        </table>
      </div>` : '<div class="empty-state"><h3>No records yet</h3><p>Attendance records will appear here.</p></div>'}
    </div>
  `);

  setupNav();

  document.getElementById('export-csv')?.addEventListener('click', () => {
    const headers = user.role !== 'student'
      ? ['Name', 'Department', 'Date', 'Time', 'Status', 'Zone', 'Confidence', 'Distance']
      : ['Date', 'Time', 'Status', 'Zone', 'Confidence', 'Distance'];
    const rows = records.map(r => {
      const base = [
        new Date(r.timestamp).toLocaleDateString(),
        new Date(r.timestamp).toLocaleTimeString(),
        r.status, r.zone_name || '', (r.face_confidence * 100).toFixed(1) + '%', (r.geo_distance?.toFixed(0) || '') + 'm'
      ];
      return user.role !== 'student' ? [r.name || '', r.department || '', ...base] : base;
    });
    const csv = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `attendance_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
  });
}
