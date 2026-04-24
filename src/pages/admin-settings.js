import { api } from '../services/api-service.js';
import { buildLayout, setupNav } from './dashboard.js';

export async function renderAdminSettings() {
  const user = window.__user;
  if (!user || (user.role !== 'admin' && user.role !== 'faculty')) {
    window.location.hash = '#/dashboard';
    return;
  }

  let users = [], zones = [], alerts = { alerts: [], unresolved: { count: 0 } };
  try { users = await api.users(); } catch (e) {}
  try { zones = await api.geoZones(); } catch (e) {}
  try { alerts = await api.proxyAlerts(); } catch (e) {}

  const app = document.getElementById('app');
  app.innerHTML = buildLayout(user, 'admin', `
    <div class="page-header">
      <h1 class="page-title">Admin Panel</h1>
      <p class="page-desc">Manage users, geo-zones, and security alerts</p>
    </div>

    <!-- Tabs -->
    <div style="display:flex;gap:8px;margin-bottom:24px;flex-wrap:wrap">
      <button class="btn btn-secondary btn-sm tab-btn active" data-tab="users">👥 Users (${users.length})</button>
      <button class="btn btn-secondary btn-sm tab-btn" data-tab="zones">📍 Geo-Zones (${zones.length})</button>
      <button class="btn btn-secondary btn-sm tab-btn" data-tab="alerts">🚨 Alerts (${alerts.unresolved?.count || 0})</button>
    </div>

    <!-- Users Tab -->
    <div class="tab-content" id="tab-users">
      ${(user.role === 'admin' || user.role === 'faculty') ? `
      <div class="card mb-16" id="add-user-section" style="display:none">
        <div class="card-header"><h3 class="card-title">Add New User</h3></div>
        <div id="user-error"></div>
        <div class="grid-2">
          <div class="form-group"><label class="form-label">Full Name</label><input class="form-input" id="user-name" placeholder="John Doe" /></div>
          <div class="form-group"><label class="form-label">Email</label><input class="form-input" id="user-email" type="email" placeholder="john@example.com" /></div>
        </div>
        <div class="grid-2">
          <div class="form-group"><label class="form-label">Password</label><input class="form-input" id="user-password" type="password" placeholder="••••••••" /></div>
          <div class="form-group">
            <label class="form-label">Role</label>
            <select class="form-select" id="user-role">
              <option value="student">Student</option>
              <option value="faculty">Faculty</option>
              <option value="admin">Admin</option>
            </select>
          </div>
        </div>
        <div class="form-group"><label class="form-label">Department</label><input class="form-input" id="user-dept" placeholder="Computer Science" /></div>
        <div style="display:flex;gap:8px">
          <button class="btn btn-primary btn-sm" id="create-user-btn">Create User</button>
          <button class="btn btn-secondary btn-sm" onclick="document.getElementById('add-user-section').style.display='none'">Cancel</button>
        </div>
      </div>
      ` : ''}

      <div class="card">
        <div class="card-header" style="display:flex;justify-content:space-between;align-items:center">
          <h3 class="card-title">User Management</h3>
          ${(user.role === 'admin' || user.role === 'faculty') ? '<button class="btn btn-primary btn-sm" onclick="document.getElementById(' + "'add-user-section'" + ').style.display=' + "'block'" + '">Add Student/Faculty</button>' : ''}
        </div>
        <div class="table-wrap">
          <table>
            <thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Face Status</th><th>Department</th><th>Joined</th>${(user.role === 'admin' || user.role === 'faculty') ? '<th>Action</th>' : ''}</tr></thead>
            <tbody>${users.map(u => `<tr>
              <td>${u.name}</td><td>${u.email}</td>
              <td><span class="badge badge-${u.role === 'admin' ? 'danger' : u.role === 'faculty' ? 'info' : 'success'}">${u.role}</span></td>
              <td>
                ${u.role === 'student' ? `
                <div style="display:flex;align-items:center;gap:8px">
                  <span class="badge ${u.desc_count > 0 ? 'badge-success' : 'badge-warning'}">
                    ${u.desc_count > 0 ? '✓ Enrolled' : '⚠ Missing'}
                  </span>
                  ${(user.role === 'admin' || user.role === 'faculty') ? `
                    <button class="btn btn-secondary btn-sm" style="padding:4px 6px;font-size:0.7rem" title="Upload face photo" onclick="window.__uploadFace(${u.id})">
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="12" height="12"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>
                    </button>
                  ` : ''}
                </div>
                ` : '<span style="color:var(--text-muted);font-size:0.8rem">—</span>'}
              </td>
              <td>${u.department || '—'}</td>
              <td>${new Date(u.created_at).toLocaleDateString()}</td>
              ${(user.role === 'admin' || user.role === 'faculty') ? `<td>
                <div style="display:flex;gap:8px;align-items:center">
                  ${user.role === 'admin' ? `
                  <select class="form-select" style="padding:6px 8px;font-size:0.75rem;width:auto" data-user-id="${u.id}" onchange="window.__changeRole(${u.id}, this.value)">
                    <option value="student" ${u.role === 'student' ? 'selected' : ''}>Student</option>
                    <option value="faculty" ${u.role === 'faculty' ? 'selected' : ''}>Faculty</option>
                    <option value="admin" ${u.role === 'admin' ? 'selected' : ''}>Admin</option>
                  </select>
                  ` : ''}
                  ${u.id !== user.id ? `<button class="btn btn-danger btn-sm" style="padding:6px 8px" onclick="window.__deleteUser(${u.id})">Delete</button>` : ''}
                </div>
              </td>` : ''}
            </tr>`).join('')}</tbody>
          </table>
        </div>
      </div>
    </div>

    <!-- Zones Tab -->
    <div class="tab-content" id="tab-zones" style="display:none">
      <div class="card mb-16">
        <div class="card-header"><h3 class="card-title">Add Geo-Zone</h3></div>
        <div class="grid-2">
          <div class="form-group"><label class="form-label">Zone Name</label><input class="form-input" id="zone-name" placeholder="Main Campus" /></div>
          <div class="form-group"><label class="form-label">Radius (meters)</label><input class="form-input" id="zone-radius" type="number" value="200" /></div>
        </div>
        <div class="grid-2">
          <div class="form-group"><label class="form-label">Latitude</label><input class="form-input" id="zone-lat" type="number" step="any" placeholder="28.6139" /></div>
          <div class="form-group"><label class="form-label">Longitude</label><input class="form-input" id="zone-lng" type="number" step="any" placeholder="77.2090" /></div>
        </div>
        <div style="display:flex;gap:8px">
          <button class="btn btn-primary btn-sm" id="add-zone-btn">Add Zone</button>
          <button class="btn btn-secondary btn-sm" id="use-my-loc-btn">📍 Use My Location</button>
        </div>
      </div>
      <div class="card">
        <div class="card-header"><h3 class="card-title">Active Zones</h3></div>
        <div class="table-wrap">
          <table>
            <thead><tr><th>Name</th><th>Latitude</th><th>Longitude</th><th>Radius</th><th>Status</th>${user.role === 'admin' ? '<th>Action</th>' : ''}</tr></thead>
            <tbody>${zones.map(z => `<tr>
              <td>${z.name}</td><td>${z.latitude.toFixed(5)}</td><td>${z.longitude.toFixed(5)}</td>
              <td>${z.radius_meters}m</td>
              <td><span class="badge ${z.active ? 'badge-success' : 'badge-warning'}">${z.active ? 'Active' : 'Inactive'}</span></td>
              ${user.role === 'admin' ? `<td><button class="btn btn-danger btn-sm" onclick="window.__deleteZone(${z.id})">Delete</button></td>` : ''}
            </tr>`).join('')}</tbody>
          </table>
        </div>
      </div>
    </div>

    <!-- Alerts Tab -->
    <div class="tab-content" id="tab-alerts" style="display:none">
      <div class="card">
        <div class="card-header"><h3 class="card-title">Proxy Detection Alerts</h3></div>
        ${(alerts.alerts || []).length ? `
        <div class="table-wrap">
          <table>
            <thead><tr><th>Time</th><th>User</th><th>Type</th><th>Description</th><th>Status</th>${user.role === 'admin' ? '<th>Action</th>' : ''}</tr></thead>
            <tbody>${(alerts.alerts || []).map(a => `<tr>
              <td>${new Date(a.timestamp).toLocaleString()}</td>
              <td>${a.name || 'Unknown'}</td>
              <td><span class="badge badge-danger">${a.alert_type}</span></td>
              <td style="max-width:300px;font-size:0.8rem">${a.description}</td>
              <td><span class="badge ${a.resolved ? 'badge-success' : 'badge-warning'}">${a.resolved ? 'Resolved' : 'Open'}</span></td>
              ${user.role === 'admin' ? `<td>${!a.resolved ? `<button class="btn btn-success btn-sm" onclick="window.__resolveAlert(${a.id})">Resolve</button>` : '—'}</td>` : ''}
            </tr>`).join('')}</tbody>
          </table>
        </div>` : '<div class="empty-state"><h3>No alerts</h3><p>Proxy detection alerts will appear here.</p></div>'}
      </div>
    </div>
  `);

  setupNav();
  setupTabs();
  setupAdminActions(user);
}

function setupTabs() {
  document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
      document.querySelectorAll('.tab-content').forEach(c => c.style.display = 'none');
      btn.classList.add('active');
      document.getElementById(`tab-${btn.dataset.tab}`).style.display = 'block';
    });
  });
}

function setupAdminActions(user) {
  if (user.role === 'admin' || user.role === 'faculty') {
    window.__changeRole = async (id, role) => {
      try { await api.updateRole(id, role); } catch (e) { alert('Failed to update role'); }
    };
    window.__deleteUser = async (id) => {
      const confirmed = await showConfirm('Permanently delete this user and all their records? This action cannot be undone.');
      if (confirmed) {
        try { await api.deleteUser(id); renderAdminSettings(); } catch (e) { alert('Failed: ' + (e.error || 'Unknown error')); }
      }
    };
    window.__deleteZone = async (id) => {
      const confirmed = await showConfirm('Delete this geo-zone? Attendance records for this zone will remain but will not show the zone name.');
      if (confirmed) {
        try { await api.deleteZone(id); renderAdminSettings(); } catch (e) { alert('Failed'); }
      }
    };
    window.__resolveAlert = async (id) => {
      try { await api.resolveAlert(id); renderAdminSettings(); } catch (e) { alert('Failed'); }
    };
    window.__uploadFace = (userId) => {
      const input = document.createElement('input');
      input.type = 'file';
      input.accept = 'image/*';
      input.onchange = async (e) => {
        const file = e.target.files[0];
        if (!file) return;
        
        const reader = new FileReader();
        reader.onload = async (event) => {
          const base64 = event.target.result;
          const btn = document.querySelector(`button[onclick="window.__uploadFace(${userId})"]`);
          const originalHTML = btn.innerHTML;
          btn.innerHTML = '⏳';
          btn.disabled = true;
          
          try {
            await api.enrollPhoto(userId, base64);
            alert('Face enrolled successfully!');
            renderAdminSettings();
          } catch (err) {
            alert('Failed to enroll face: ' + (err.error || 'No face detected'));
          } finally {
            btn.innerHTML = originalHTML;
            btn.disabled = false;
          }
        };
        reader.readAsDataURL(file);
      };
      input.click();
    };

    document.getElementById('create-user-btn')?.addEventListener('click', async () => {
      const name = document.getElementById('user-name').value.trim();
      const email = document.getElementById('user-email').value.trim();
      const password = document.getElementById('user-password').value;
      const role = document.getElementById('user-role').value;
      const department = document.getElementById('user-dept').value.trim();
      
      if (!name || !email || !password) { alert('Please fill in name, email, and password'); return; }
      
      try {
        await api.createUser({ name, email, password, role, department });
        renderAdminSettings();
      } catch (e) {
        document.getElementById('user-error').innerHTML = `<div class="alert alert-error">${e.error || 'Failed to create user'}</div>`;
      }
    });
  }

  document.getElementById('add-zone-btn')?.addEventListener('click', async () => {
    const name = document.getElementById('zone-name').value.trim();
    const lat = parseFloat(document.getElementById('zone-lat').value);
    const lng = parseFloat(document.getElementById('zone-lng').value);
    const radius = parseInt(document.getElementById('zone-radius').value) || 200;
    if (!name || isNaN(lat) || isNaN(lng)) { alert('Fill all zone fields'); return; }
    try { await api.createZone({ name, latitude: lat, longitude: lng, radius_meters: radius }); renderAdminSettings(); } catch (e) { alert('Failed to create zone'); }
  });

  document.getElementById('use-my-loc-btn')?.addEventListener('click', () => {
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        document.getElementById('zone-lat').value = pos.coords.latitude.toFixed(6);
        document.getElementById('zone-lng').value = pos.coords.longitude.toFixed(6);
      },
      () => alert('Location unavailable')
    );
  });
}

function showConfirm(message) {
  return new Promise((resolve) => {
    const overlay = document.createElement('div');
    overlay.className = 'result-overlay';
    overlay.style.zIndex = '2000';
    overlay.innerHTML = `
      <div class="result-card" style="max-width:400px">
        <div class="result-icon error" style="margin-bottom:16px">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
        </div>
        <h3 style="margin-bottom:12px">Are you sure?</h3>
        <p style="color:var(--text-secondary);font-size:0.9rem;margin-bottom:24px">${message}</p>
        <div style="display:flex;gap:12px;width:100%">
          <button class="btn btn-danger btn-block" id="confirm-yes">Delete</button>
          <button class="btn btn-secondary btn-block" id="confirm-no">Cancel</button>
        </div>
      </div>
    `;
    document.body.appendChild(overlay);
    
    document.getElementById('confirm-yes').onclick = () => {
      document.body.removeChild(overlay);
      resolve(true);
    };
    document.getElementById('confirm-no').onclick = () => {
      document.body.removeChild(overlay);
      resolve(false);
    };
  });
}

