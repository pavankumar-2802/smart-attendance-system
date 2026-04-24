const BASE = '/api';

async function request(url, options = {}) {
  const config = {
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
    ...options,
  };
  if (config.body && typeof config.body === 'object' && !(config.body instanceof FormData)) {
    config.body = JSON.stringify(config.body);
  }
  const res = await fetch(`${BASE}${url}`, config);
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (res.status === 401 && !url.includes('/auth/')) {
      window.location.hash = '#/login';
    }
    throw { status: res.status, ...data };
  }
  return data;
}

export const api = {
  // Auth
  login: (body) => request('/auth/login', { method: 'POST', body }),
  register: (body) => request('/auth/register', { method: 'POST', body }),
  logout: () => request('/auth/logout', { method: 'POST' }),
  me: () => request('/auth/me'),

  // Enrollment
  enrollFace: (descriptors) => request('/enrollment/face', { method: 'POST', body: { descriptors } }),
  enrollmentStatus: () => request('/enrollment/status'),
  deleteFace: () => request('/enrollment/face', { method: 'DELETE' }),
  allDescriptors: () => request('/enrollment/all-descriptors'),

  // Attendance
  markAttendance: (body) => request('/attendance/mark', { method: 'POST', body }),
  todayAttendance: () => request('/attendance/today'),
  attendanceHistory: (limit = 50, offset = 0) => request(`/attendance/history?limit=${limit}&offset=${offset}`),
  attendanceStats: () => request('/attendance/stats'),

  // Admin
  dashboard: () => request('/admin/dashboard'),
  users: () => request('/admin/users'),
  createUser: (body) => request('/admin/users', { method: 'POST', body }),
  deleteUser: (id) => request(`/admin/users/${id}`, { method: 'DELETE' }),
  enrollPhoto: (id, imageBase64) => request(`/admin/users/${id}/enroll-photo`, { method: 'POST', body: { image: imageBase64 } }),
  updateRole: (id, role) => request(`/admin/users/${id}/role`, { method: 'PUT', body: { role } }),
  geoZones: () => request('/admin/geo-zones'),
  createZone: (body) => request('/admin/geo-zones', { method: 'POST', body }),
  updateZone: (id, body) => request(`/admin/geo-zones/${id}`, { method: 'PUT', body }),
  deleteZone: (id) => request(`/admin/geo-zones/${id}`, { method: 'DELETE' }),
  proxyAlerts: (limit = 50, offset = 0) => request(`/admin/proxy-alerts?limit=${limit}&offset=${offset}`),
  resolveAlert: (id) => request(`/admin/proxy-alerts/${id}/resolve`, { method: 'PUT' }),
};
