import { api } from './services/api-service.js';
import { renderLogin, cleanupLogin } from './pages/login.js';
import { renderStudentLogin, cleanupStudentLogin } from './pages/student-login.js';
import { renderTeacherLogin, cleanupTeacherLogin } from './pages/teacher-login.js';
import { renderTeacherDashboard } from './pages/teacher-dashboard.js';
import { renderRegister } from './pages/register.js';
import { renderDashboard } from './pages/dashboard.js';
import { renderMarkAttendance, cleanupMarkAttendance } from './pages/mark-attendance.js';
import { renderAttendanceHistory } from './pages/attendance-history.js';
import { renderAdminSettings } from './pages/admin-settings.js';

window.__user = null;

const publicRoutes = ['/login', '/register', '/student-login', '/teacher-login'];

async function checkAuth() {
  try {
    window.__user = await api.me();
    return true;
  } catch {
    window.__user = null;
    return false;
  }
}

function getRoute() {
  return window.location.hash.slice(1) || '/login';
}

let prevRoute = null;

async function handleRoute() {
  const route = getRoute();

  // Cleanup previous page resources
  if (prevRoute === '/login') cleanupLogin();
  if (prevRoute === '/student-login') cleanupStudentLogin();
  if (prevRoute === '/teacher-login') cleanupTeacherLogin();
  if (prevRoute === '/mark-attendance') cleanupMarkAttendance();
  prevRoute = route;

  // Check auth for protected routes
  if (!publicRoutes.includes(route)) {
    if (!window.__user) {
      const ok = await checkAuth();
      if (!ok) { window.location.hash = '#/login'; return; }
    }
  }

  // Hide loader
  const loader = document.getElementById('loader-screen');
  if (loader) loader.classList.add('hidden');

  switch (route) {
    case '/login': renderLogin(); break;
    case '/student-login': renderStudentLogin(); break;
    case '/teacher-login': renderTeacherLogin(); break;
    case '/register': renderRegister(); break;
    case '/dashboard': await renderDashboard(); break;
    case '/mark-attendance': await renderMarkAttendance(); break;
    case '/history': await renderAttendanceHistory(); break;
    case '/admin': await renderAdminSettings(); break;
    case '/teacher-dashboard': await renderTeacherDashboard(); break;
    default: window.location.hash = '#/login';
  }
}

window.addEventListener('hashchange', handleRoute);

// Initial load
(async () => {
  await checkAuth();
  if (!window.location.hash || window.location.hash === '#/') {
    if (window.__user) {
      // Route based on role
      if (window.__user.role === 'faculty' || window.__user.role === 'admin') {
        window.location.hash = '#/teacher-dashboard';
      } else {
        window.location.hash = '#/dashboard';
      }
    } else {
      window.location.hash = '#/login';
    }
  } else {
    handleRoute();
  }
})();
