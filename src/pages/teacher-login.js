// Teacher Login Page — Animated Characters (Teal/Cyan theme)
import { api } from '../services/api-service.js';

let mouseX = 0, mouseY = 0;
let purpleBlinking = false, blackBlinking = false;
let isTypingEmail = false;
let isTypingPassword = false;
let showPassword = false;
let animFrameId = null;
let blinkTimers = [];

export function renderTeacherLogin() {
  const app = document.getElementById('app');
  if (!app) return;

  app.innerHTML = `
    <div class="anim-login-page">
      <!-- Left Panel: Animated Characters -->
      <div class="anim-left-panel teacher-panel">
        <div class="anim-brand">
          <div class="anim-brand-icon">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" width="20" height="20">
              <path d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z"/>
            </svg>
          </div>
          <span>Teacher Portal</span>
        </div>

        <div class="anim-characters-area">
          <div class="anim-characters" id="characters-container">
            <!-- Purple tall character -->
            <div class="anim-char purple-char" id="purple-char">
              <div class="anim-eyes" id="purple-eyes">
                <div class="anim-eyeball" id="purple-eye-l">
                  <div class="anim-pupil" id="purple-pupil-l"></div>
                </div>
                <div class="anim-eyeball" id="purple-eye-r">
                  <div class="anim-pupil" id="purple-pupil-r"></div>
                </div>
              </div>
            </div>

            <!-- Black tall character -->
            <div class="anim-char black-char" id="black-char">
              <div class="anim-eyes" id="black-eyes">
                <div class="anim-eyeball" id="black-eye-l">
                  <div class="anim-pupil" id="black-pupil-l"></div>
                </div>
                <div class="anim-eyeball" id="black-eye-r">
                  <div class="anim-pupil" id="black-pupil-r"></div>
                </div>
              </div>
            </div>

            <!-- Orange semi-circle character -->
            <div class="anim-char orange-char" id="orange-char">
              <div class="anim-eyes-bare" id="orange-eyes">
                <div class="anim-pupil-bare" id="orange-pupil-l"></div>
                <div class="anim-pupil-bare" id="orange-pupil-r"></div>
              </div>
            </div>

            <!-- Yellow rounded character -->
            <div class="anim-char yellow-char" id="yellow-char">
              <div class="anim-eyes-bare" id="yellow-eyes">
                <div class="anim-pupil-bare" id="yellow-pupil-l"></div>
                <div class="anim-pupil-bare" id="yellow-pupil-r"></div>
              </div>
              <div class="anim-mouth" id="yellow-mouth"></div>
            </div>
          </div>
        </div>

        <div class="anim-footer-links">
          <a href="#">Privacy Policy</a>
          <a href="#">Terms of Service</a>
          <a href="#">Contact</a>
        </div>

        <!-- Decorative -->
        <div class="anim-deco-grid"></div>
        <div class="anim-deco-blob1 teacher-blob1"></div>
        <div class="anim-deco-blob2 teacher-blob2"></div>
      </div>

      <!-- Right Panel: Login Form -->
      <div class="anim-right-panel">
        <div class="anim-form-container">
          <div class="anim-mobile-logo">
            <div class="anim-brand-icon teacher-icon-accent">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" width="20" height="20">
                <path d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z"/>
              </svg>
            </div>
            <span>Teacher Portal</span>
          </div>

          <div class="anim-form-header">
            <h1>Welcome, Teacher!</h1>
            <p>Sign in to view attendance records</p>
          </div>

          <form id="teacher-login-form" class="anim-form">
            <div class="anim-field">
              <label for="teacher-email">Email</label>
              <input type="email" id="teacher-email" placeholder="teacher@smartattend.com" autocomplete="off" required />
            </div>

            <div class="anim-field">
              <label for="teacher-password">Password</label>
              <div class="anim-password-wrap">
                <input type="password" id="teacher-password" placeholder="••••••••" required />
                <button type="button" class="anim-eye-toggle" id="teacher-toggle-password">
                  <svg id="teacher-eye-icon-show" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="20" height="20"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
                  <svg id="teacher-eye-icon-hide" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="20" height="20" style="display:none"><path d="M17.94 17.94A10.07 10.07 0 0112 20c-7 0-11-8-11-8a18.45 18.45 0 015.06-5.94M9.9 4.24A9.12 9.12 0 0112 4c7 0 11 8 11 8a18.5 18.5 0 01-2.16 3.19m-6.72-1.07a3 3 0 11-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/></svg>
                </button>
              </div>
            </div>

            <div class="anim-field">
              <label for="teacher-subject">Subject</label>
              <input type="text" id="teacher-subject" placeholder="e.g. Mathematics (Optional for Admin)" autocomplete="off" />
            </div>

            <div class="anim-field">
              <label for="teacher-section">Section</label>
              <input type="text" id="teacher-section" placeholder="e.g. CSE-A (Optional for Admin)" autocomplete="off" />
            </div>

            <div class="anim-field">
              <label for="teacher-period">Period</label>
              <select id="teacher-period" class="anim-select">
                <option value="" selected>All Periods (Optional for Admin)</option>
                <option value="Period 1 (08:15 - 09:05)">Period 1 (08:15 - 09:05)</option>
                <option value="Period 2 (09:05 - 09:55)">Period 2 (09:05 - 09:55)</option>
                <option value="Period 3 (10:10 - 11:00)">Period 3 (10:10 - 11:00)</option>
                <option value="Period 4 (11:00 - 11:50)">Period 4 (11:00 - 11:50)</option>
                <option value="Period 5 (11:50 - 12:40)">Period 5 (11:50 - 12:40)</option>
                <option value="Period 6 (13:30 - 14:20)">Period 6 (13:30 - 14:20)</option>
                <option value="Period 7 (14:20 - 15:10)">Period 7 (14:20 - 15:10)</option>
              </select>
            </div>

            <div class="anim-form-options">
              <label class="anim-checkbox-wrap">
                <input type="checkbox" id="teacher-remember" />
                <span>Remember for 30 days</span>
              </label>
              <a href="#" class="anim-forgot">Forgot password?</a>
            </div>

            <div id="teacher-login-error" class="anim-error" style="display:none"></div>

            <button type="submit" class="anim-submit-btn teacher-submit" id="teacher-login-btn">Log in</button>
          </form>

          <div class="anim-alt-login">
            <a href="#/login" class="anim-back-btn">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="18" height="18"><path d="M19 12H5M12 19l-7-7 7-7"/></svg>
              Back to role selection
            </a>
          </div>

          <div class="anim-signup-link">
            Don't have an account? <a href="#/register">Sign Up</a>
          </div>
        </div>
      </div>
    </div>
  `;

  setupTeacherAnimations();
  setupTeacherForm();
}

function setupTeacherAnimations() {
  const handleMouseMove = (e) => { mouseX = e.clientX; mouseY = e.clientY; };
  window.addEventListener('mousemove', handleMouseMove);

  function animate() {
    updateCharacter('purple-char', 'purple-eyes', 'purple-eye-l', 'purple-eye-r', 'purple-pupil-l', 'purple-pupil-r', purpleBlinking);
    updateCharacter('black-char', 'black-eyes', 'black-eye-l', 'black-eye-r', 'black-pupil-l', 'black-pupil-r', blackBlinking);
    updateBarePupils('orange-char', 'orange-eyes', 'orange-pupil-l', 'orange-pupil-r');
    updateBarePupils('yellow-char', 'yellow-eyes', 'yellow-pupil-l', 'yellow-pupil-r');
    updateMouth('yellow-char', 'yellow-mouth');
    updateBodyLean('purple-char');
    updateBodyLean('black-char');
    updateBodyLean('orange-char');
    updateBodyLean('yellow-char');
    animFrameId = requestAnimationFrame(animate);
  }
  animate();

  function scheduleBlink(stateKey) {
    const interval = Math.random() * 4000 + 3000;
    const timer = setTimeout(() => {
      if (stateKey === 'purple') purpleBlinking = true;
      else blackBlinking = true;
      setTimeout(() => {
        if (stateKey === 'purple') purpleBlinking = false;
        else blackBlinking = false;
        scheduleBlink(stateKey);
      }, 150);
    }, interval);
    blinkTimers.push(timer);
  }
  scheduleBlink('purple');
  scheduleBlink('black');
}

function setupTeacherForm() {
  const form = document.getElementById('teacher-login-form');
  const toggleBtn = document.getElementById('teacher-toggle-password');
  const passwordInput = document.getElementById('teacher-password');
  const emailInput = document.getElementById('teacher-email');

  toggleBtn.addEventListener('click', () => {
    const isPassword = passwordInput.type === 'password';
    passwordInput.type = isPassword ? 'text' : 'password';
    showPassword = isPassword;
    document.getElementById('teacher-eye-icon-show').style.display = isPassword ? 'none' : 'block';
    document.getElementById('teacher-eye-icon-hide').style.display = isPassword ? 'block' : 'none';
  });

  emailInput.addEventListener('focus', () => { isTypingEmail = true; });
  emailInput.addEventListener('blur', () => { isTypingEmail = false; });
  passwordInput.addEventListener('focus', () => { isTypingPassword = true; });
  passwordInput.addEventListener('blur', () => { isTypingPassword = false; });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = document.getElementById('teacher-login-btn');
    const errDiv = document.getElementById('teacher-login-error');

    btn.disabled = true;
    btn.textContent = 'Acquiring Location...';
    errDiv.style.display = 'none';

    try {
      const email = emailInput.value;
      const password = passwordInput.value;
      const subject = document.getElementById('teacher-subject').value || '';
      const section = document.getElementById('teacher-section').value || '';
      const period = document.getElementById('teacher-period').value || '';

      // Get geolocation
      let lat, lng;
      try {
        if (!navigator.geolocation) throw new Error('Geolocation not supported');
        const pos = await new Promise((resolve, reject) => {
          navigator.geolocation.getCurrentPosition(resolve, reject, { timeout: 10000, enableHighAccuracy: true });
        });
        lat = pos.coords.latitude;
        lng = pos.coords.longitude;
      } catch (geoErr) {
        throw { error: 'Location access is required to start a session. Please enable location.' };
      }

      btn.textContent = 'Signing in...';
      const user = await api.login({ email, password, subject, section, period, latitude: lat, longitude: lng });

      if (user.role !== 'faculty' && user.role !== 'admin') {
        errDiv.textContent = 'This portal is for teachers only. Please use the Student portal.';
        errDiv.style.display = 'block';
        btn.disabled = false;
        btn.textContent = 'Log in';
        await api.logout();
        return;
      }

      window.__user = user;
      window.location.hash = '#/teacher-dashboard';
    } catch (err) {
      errDiv.textContent = err.error || 'Login failed. Please try again.';
      errDiv.style.display = 'block';
      btn.disabled = false;
      btn.textContent = 'Log in';
    }
  });
}

// ── Shared animation functions ──

function updateCharacter(charId, eyesId, eyeLId, eyeRId, pupilLId, pupilRId, isBlinking) {
  const charEl = document.getElementById(charId);
  const eyesEl = document.getElementById(eyesId);
  const eyeL = document.getElementById(eyeLId);
  const eyeR = document.getElementById(eyeRId);
  if (!charEl || !eyesEl || !eyeL || !eyeR) return;

  const rect = charEl.getBoundingClientRect();
  const cx = rect.left + rect.width / 2;
  const cy = rect.top + rect.height / 3;
  const dx = mouseX - cx;
  const dy = mouseY - cy;
  let faceX = Math.max(-15, Math.min(15, dx / 20));
  let faceY = Math.max(-10, Math.min(10, dy / 30));

  if (isTypingPassword && !showPassword) {
    faceX = charId.includes('purple') ? -15 : 15;
    faceY = -15;
  }

  if (isTypingEmail) {
    eyesEl.style.transform = `translate(${charId.includes('purple') ? 8 : -8}px, ${faceY}px)`;
  } else {
    eyesEl.style.transform = `translate(${faceX}px, ${faceY}px)`;
  }

  if (isBlinking) {
    eyeL.style.height = '2px';
    eyeR.style.height = '2px';
    eyeL.style.overflow = 'hidden';
    eyeR.style.overflow = 'hidden';
  } else {
    eyeL.style.height = '';
    eyeR.style.height = '';
    eyeL.style.overflow = '';
    eyeR.style.overflow = '';
  }

  const pupilL = document.getElementById(pupilLId);
  const pupilR = document.getElementById(pupilRId);
  if (pupilL && pupilR && !isBlinking) {
    let px = Math.max(-5, Math.min(5, dx / 40));
    let py = Math.max(-3, Math.min(3, dy / 60));

    if (isTypingPassword && !showPassword) {
      px = charId.includes('purple') ? -6 : 6;
      py = -5;
    }

    pupilL.style.transform = `translate(${px}px, ${py}px)`;
    pupilR.style.transform = `translate(${px}px, ${py}px)`;
  }
}

function updateBarePupils(charId, eyesId, pupilLId, pupilRId) {
  const charEl = document.getElementById(charId);
  const eyesEl = document.getElementById(eyesId);
  if (!charEl || !eyesEl) return;

  const rect = charEl.getBoundingClientRect();
  const cx = rect.left + rect.width / 2;
  const cy = rect.top + rect.height / 2;
  const dx = mouseX - cx;
  const dy = mouseY - cy;
  let px = Math.max(-5, Math.min(5, dx / 40));
  let py = Math.max(-4, Math.min(4, dy / 50));
  
  if (isTypingPassword && !showPassword) {
    px = charId.includes('orange') ? -8 : 8;
    py = -10;
  }
  
  eyesEl.style.transform = `translate(${px}px, ${py}px)`;
}

function updateMouth(charId, mouthId) {
  const charEl = document.getElementById(charId);
  const mouth = document.getElementById(mouthId);
  if (!charEl || !mouth) return;

  const rect = charEl.getBoundingClientRect();
  const dx = mouseX - (rect.left + rect.width / 2);
  const dy = mouseY - (rect.top + rect.height / 2);
  const mx = Math.max(-8, Math.min(8, dx / 30));
  const my = Math.max(-4, Math.min(4, dy / 40));
  mouth.style.transform = `translate(${mx}px, ${my}px)`;
}

function updateBodyLean(charId) {
  const el = document.getElementById(charId);
  if (!el) return;
  const rect = el.getBoundingClientRect();
  const dx = mouseX - (rect.left + rect.width / 2);
  const skew = Math.max(-6, Math.min(6, -dx / 120));
  el.style.transform = `skewX(${skew}deg)`;
}

export function cleanupTeacherLogin() {
  if (animFrameId) { cancelAnimationFrame(animFrameId); animFrameId = null; }
  blinkTimers.forEach(t => clearTimeout(t));
  blinkTimers = [];
  isTypingEmail = false;
  isTypingPassword = false;
  showPassword = false;
  purpleBlinking = false;
  blackBlinking = false;
}
