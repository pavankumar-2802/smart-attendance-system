// Student Login Page — Animated Characters (Vanilla JS re-implementation)
import { api } from '../services/api-service.js';

let mouseX = 0, mouseY = 0;
let purpleBlinking = false, blackBlinking = false;
let isTypingEmail = false;
let isTypingPassword = false;
let showPassword = false;
let animFrameId = null;
let blinkTimers = [];

export function renderStudentLogin() {
  const app = document.getElementById('app');
  if (!app) return;

  app.innerHTML = `
    <div class="anim-login-page">
      <!-- Left Panel: Animated Characters -->
      <div class="anim-left-panel student-panel">
        <div class="anim-brand">
          <div class="anim-brand-icon">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" width="20" height="20">
              <path d="M12 14l9-5-9-5-9 5 9 5z"/>
              <path d="M12 14l6.16-3.422a12.083 12.083 0 01.665 6.479A11.952 11.952 0 0012 20.055a11.952 11.952 0 00-6.824-2.998 12.078 12.078 0 01.665-6.479L12 14z"/>
            </svg>
          </div>
          <span>Student Portal</span>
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
        <div class="anim-deco-blob1"></div>
        <div class="anim-deco-blob2"></div>
      </div>

      <!-- Right Panel: Login Form -->
      <div class="anim-right-panel">
        <div class="anim-form-container">
          <div class="anim-mobile-logo">
            <div class="anim-brand-icon">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" width="20" height="20">
                <path d="M12 14l9-5-9-5-9 5 9 5z"/>
              </svg>
            </div>
            <span>Student Portal</span>
          </div>

          <div class="anim-form-header">
            <h1>Welcome back!</h1>
            <p>Sign in to mark your attendance</p>
          </div>

          <form id="student-login-form" class="anim-form">
            <div class="anim-field">
              <label for="student-email">Email</label>
              <input type="email" id="student-email" placeholder="you@example.com" autocomplete="off" required />
            </div>

            <div class="anim-field">
              <label for="student-password">Password</label>
              <div class="anim-password-wrap">
                <input type="password" id="student-password" placeholder="••••••••" required />
                <button type="button" class="anim-eye-toggle" id="toggle-password">
                  <svg id="eye-icon-show" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="20" height="20"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
                  <svg id="eye-icon-hide" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="20" height="20" style="display:none"><path d="M17.94 17.94A10.07 10.07 0 0112 20c-7 0-11-8-11-8a18.45 18.45 0 015.06-5.94M9.9 4.24A9.12 9.12 0 0112 4c7 0 11 8 11 8a18.5 18.5 0 01-2.16 3.19m-6.72-1.07a3 3 0 11-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/></svg>
                </button>
              </div>
            </div>

            <div class="anim-form-options">
              <label class="anim-checkbox-wrap">
                <input type="checkbox" id="student-remember" />
                <span>Remember for 30 days</span>
              </label>
              <a href="#" class="anim-forgot">Forgot password?</a>
            </div>

            <div id="student-login-error" class="anim-error" style="display:none"></div>

            <button type="submit" class="anim-submit-btn" id="student-login-btn">Log in</button>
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

  setupAnimations('student');
  setupStudentForm();
}

function setupStudentForm() {
  const form = document.getElementById('student-login-form');
  const toggleBtn = document.getElementById('toggle-password');
  const passwordInput = document.getElementById('student-password');
  const emailInput = document.getElementById('student-email');

  // Toggle password visibility
  toggleBtn.addEventListener('click', () => {
    const isPassword = passwordInput.type === 'password';
    passwordInput.type = isPassword ? 'text' : 'password';
    showPassword = isPassword;
    document.getElementById('eye-icon-show').style.display = isPassword ? 'none' : 'block';
    document.getElementById('eye-icon-hide').style.display = isPassword ? 'block' : 'none';
  });

  // Track typing state for character animation
  emailInput.addEventListener('focus', () => { isTypingEmail = true; });
  emailInput.addEventListener('blur', () => { isTypingEmail = false; });
  passwordInput.addEventListener('focus', () => { isTypingPassword = true; });
  passwordInput.addEventListener('blur', () => { isTypingPassword = false; });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = document.getElementById('student-login-btn');
    const errDiv = document.getElementById('student-login-error');
    
    btn.disabled = true;
    btn.textContent = 'Signing in...';
    errDiv.style.display = 'none';

    try {
      const email = emailInput.value;
      const password = passwordInput.value;
      const user = await api.login({ email, password });

      if (user.role !== 'student') {
        errDiv.textContent = 'This portal is for students only. Please use the Teacher portal.';
        errDiv.style.display = 'block';
        btn.disabled = false;
        btn.textContent = 'Log in';
        await api.logout();
        return;
      }

      window.__user = user;
      window.location.hash = '#/dashboard';
    } catch (err) {
      errDiv.textContent = err.error || 'Login failed. Please try again.';
      errDiv.style.display = 'block';
      btn.disabled = false;
      btn.textContent = 'Log in';
    }
  });
}

// ───────────────────────────────────────────────
// Animated Characters Engine (shared logic)
// ───────────────────────────────────────────────

export function setupAnimations(theme) {
  // Mouse tracking
  const handleMouseMove = (e) => { mouseX = e.clientX; mouseY = e.clientY; };
  window.addEventListener('mousemove', handleMouseMove);

  // Start animation loop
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

  // Blinking
  function scheduleBlink(setter, stateKey) {
    const interval = Math.random() * 4000 + 3000;
    const timer = setTimeout(() => {
      if (stateKey === 'purple') purpleBlinking = true;
      else blackBlinking = true;
      setTimeout(() => {
        if (stateKey === 'purple') purpleBlinking = false;
        else blackBlinking = false;
        scheduleBlink(setter, stateKey);
      }, 150);
    }, interval);
    blinkTimers.push(timer);
  }
  scheduleBlink(null, 'purple');
  scheduleBlink(null, 'black');

  // Typing detection — characters look at each other
  // (handled in updateCharacter via isTypingEmail flag)
}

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

  // Eye position tracks mouse
  let faceX = Math.max(-15, Math.min(15, dx / 20));
  let faceY = Math.max(-10, Math.min(10, dy / 30));

  if (isTypingPassword && !showPassword) {
    faceX = charId.includes('purple') ? -15 : 15; // Purple looks left, Black looks right
    faceY = -15; // Look up
  }

  if (isTypingEmail) {
    // Look at each other briefly
    eyesEl.style.transform = `translate(${charId.includes('purple') ? 8 : -8}px, ${faceY}px)`;
  } else {
    eyesEl.style.transform = `translate(${faceX}px, ${faceY}px)`;
  }

  // Blinking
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

  // Pupil tracking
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
  const pupilL = document.getElementById(pupilLId);
  const pupilR = document.getElementById(pupilRId);
  if (!charEl || !eyesEl || !pupilL || !pupilR) return;

  const rect = charEl.getBoundingClientRect();
  const cx = rect.left + rect.width / 2;
  const cy = rect.top + rect.height / 2;
  const dx = mouseX - cx;
  const dy = mouseY - cy;

  let px = Math.max(-5, Math.min(5, dx / 40));
  let py = Math.max(-4, Math.min(4, dy / 50));

  if (isTypingPassword && !showPassword) {
    px = charId.includes('orange') ? -8 : 8; // Orange looks left, Yellow looks right
    py = -10;
  }
  
  eyesEl.style.transform = `translate(${px}px, ${py}px)`;
}

function updateMouth(charId, mouthId) {
  const charEl = document.getElementById(charId);
  const mouth = document.getElementById(mouthId);
  if (!charEl || !mouth) return;

  const rect = charEl.getBoundingClientRect();
  const cx = rect.left + rect.width / 2;
  const dx = mouseX - cx;
  const dy = mouseY - (rect.top + rect.height / 2);

  const mx = Math.max(-8, Math.min(8, dx / 30));
  const my = Math.max(-4, Math.min(4, dy / 40));
  mouth.style.transform = `translate(${mx}px, ${my}px)`;
}

function updateBodyLean(charId) {
  const el = document.getElementById(charId);
  if (!el) return;

  const rect = el.getBoundingClientRect();
  const cx = rect.left + rect.width / 2;
  const dx = mouseX - cx;
  const skew = Math.max(-6, Math.min(6, -dx / 120));
  el.style.transform = `skewX(${skew}deg)`;
}

export function cleanupStudentLogin() {
  if (animFrameId) { cancelAnimationFrame(animFrameId); animFrameId = null; }
  blinkTimers.forEach(t => clearTimeout(t));
  blinkTimers = [];
  isTypingEmail = false;
  isTypingPassword = false;
  showPassword = false;
  purpleBlinking = false;
  blackBlinking = false;
}
