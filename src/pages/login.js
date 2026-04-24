// Role Selection Landing Page
export function renderLogin() {
  const app = document.getElementById('app');
  if (!app) return;

  app.innerHTML = `
    <div class="role-select-page">
      <div class="role-select-bg"></div>
      <div class="role-select-particles" id="particles"></div>
      <div class="role-select-container">
        <div class="role-select-header">
          <div class="role-select-logo">
            <div class="role-logo-icon">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
                <path d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z"/>
              </svg>
            </div>
            SmartAttend
          </div>
          <p class="role-select-subtitle">AI-Powered Attendance System</p>
          <h1 class="role-select-title">Choose Your Portal</h1>
          <p class="role-select-desc">Select your role to continue to the login page</p>
        </div>

        <div class="role-cards">
          <a href="#/student-login" class="role-card student-card" id="student-card">
            <div class="role-card-glow student-glow"></div>
            <div class="role-card-icon student-icon">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
                <path d="M12 14l9-5-9-5-9 5 9 5z"/>
                <path d="M12 14l6.16-3.422a12.083 12.083 0 01.665 6.479A11.952 11.952 0 0012 20.055a11.952 11.952 0 00-6.824-2.998 12.078 12.078 0 01.665-6.479L12 14z"/>
                <path d="M12 14l9-5-9-5-9 5 9 5zm0 0v6"/>
                <path d="M21 12v4"/>
              </svg>
            </div>
            <h2 class="role-card-title">Student</h2>
            <p class="role-card-desc">Mark your attendance using face recognition & geo-location verification</p>
            <div class="role-card-features">
              <span class="role-feature">📸 Face Scan</span>
              <span class="role-feature">📍 Geo-Fence</span>
              <span class="role-feature">📊 History</span>
            </div>
            <div class="role-card-arrow">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M5 12h14M12 5l7 7-7 7"/></svg>
            </div>
          </a>

          <a href="#/teacher-login" class="role-card teacher-card" id="teacher-card">
            <div class="role-card-glow teacher-glow"></div>
            <div class="role-card-icon teacher-icon">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
                <path d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z"/>
              </svg>
            </div>
            <h2 class="role-card-title">Teacher</h2>
            <p class="role-card-desc">View attendance records, student locations, and manage your classroom</p>
            <div class="role-card-features">
              <span class="role-feature">📋 Records</span>
              <span class="role-feature">🗺️ Locations</span>
              <span class="role-feature">👥 Students</span>
            </div>
            <div class="role-card-arrow">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M5 12h14M12 5l7 7-7 7"/></svg>
            </div>
          </a>
        </div>

        <div class="role-select-footer">
          <p>Don't have an account? <a href="#/register">Register here</a></p>
        </div>
      </div>
    </div>
  `;

  // Floating particles animation
  createParticles();
}

function createParticles() {
  const container = document.getElementById('particles');
  if (!container) return;
  for (let i = 0; i < 30; i++) {
    const p = document.createElement('div');
    p.className = 'particle';
    p.style.left = Math.random() * 100 + '%';
    p.style.top = Math.random() * 100 + '%';
    p.style.width = (Math.random() * 4 + 2) + 'px';
    p.style.height = p.style.width;
    p.style.animationDelay = (Math.random() * 8) + 's';
    p.style.animationDuration = (Math.random() * 10 + 10) + 's';
    container.appendChild(p);
  }
}

export function cleanupLogin() {}
