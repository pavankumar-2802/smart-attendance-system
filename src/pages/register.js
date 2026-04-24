import { api } from '../services/api-service.js';
import { loadFaceAPI, startCamera, stopCamera, detectFace, getDescriptorArray, drawDetection } from '../services/face-service.js';

let stream = null;
let capturedDescriptors = [];
let detecting = false;

export function renderRegister() {
  const app = document.getElementById('app');
  app.innerHTML = `
    <div class="auth-page">
      <div class="auth-bg"></div>
      <div class="auth-card" style="max-width:520px">
        <div class="auth-header">
          <div class="auth-logo">🛡️ SmartAttend</div>
          <p class="auth-desc">Create your account</p>
        </div>
        <div class="steps"><div class="step active" id="step1"></div><div class="step" id="step2"></div></div>
        <div id="reg-error"></div>

        <!-- Step 1: Info -->
        <div id="reg-step1">
          <div class="form-group">
            <label class="form-label">Full Name</label>
            <input type="text" class="form-input" id="reg-name" placeholder="John Doe" required />
          </div>
          <div class="grid-2">
            <div class="form-group">
              <label class="form-label">Email</label>
              <input type="email" class="form-input" id="reg-email" placeholder="you@example.com" required />
            </div>
            <div class="form-group">
              <label class="form-label">Password</label>
              <input type="password" class="form-input" id="reg-password" placeholder="••••••••" required />
            </div>
          </div>
          <div class="grid-2">
            <div class="form-group">
              <label class="form-label">Role</label>
              <select class="form-select" id="reg-role" onchange="document.getElementById('reg-next').textContent = this.value === 'faculty' ? 'Create Account' : 'Next — Face Enrollment →'">
                <option value="student">Student</option>
                <option value="faculty">Faculty</option>
              </select>
            </div>
            <div class="form-group">
              <label class="form-label">Department</label>
              <input type="text" class="form-input" id="reg-dept" placeholder="Computer Science" />
            </div>
          </div>
          <button class="btn btn-primary btn-block btn-lg" id="reg-next">Next — Face Enrollment →</button>
        </div>

        <!-- Step 2: Face Enrollment -->
        <div id="reg-step2" style="display:none">
          <p style="color:var(--text-secondary);font-size:0.85rem;margin-bottom:16px">
            Capture 3 face samples from different angles for accurate recognition.
          </p>
          <div class="camera-container">
            <video id="reg-video" autoplay muted playsinline></video>
            <canvas id="reg-canvas"></canvas>
            <div class="camera-status"><div class="camera-dot active" id="reg-dot"></div><span id="reg-cam-status">Initializing...</span></div>
          </div>
          <div class="capture-grid" id="capture-grid">
            <div class="capture-slot" id="slot-0">1</div>
            <div class="capture-slot" id="slot-1">2</div>
            <div class="capture-slot" id="slot-2">3</div>
          </div>
          <div style="display:flex;gap:12px">
            <button class="btn btn-secondary" id="reg-capture" disabled>📸 Capture Face</button>
            <button class="btn btn-primary" id="reg-submit" disabled>Create Account</button>
          </div>
          <button class="btn btn-secondary btn-sm mt-16" id="reg-back">← Back</button>
        </div>

        <div class="auth-footer">Already have an account? <a href="#/login">Sign in</a></div>
      </div>
    </div>
  `;
  capturedDescriptors = [];
  setupStep1();
}

function setupStep1() {
  document.getElementById('reg-next').addEventListener('click', async () => {
    const name = document.getElementById('reg-name').value.trim();
    const email = document.getElementById('reg-email').value.trim();
    const pw = document.getElementById('reg-password').value;
    const role = document.getElementById('reg-role').value;
    const department = document.getElementById('reg-dept').value.trim();

    if (!name || !email || !pw) {
      document.getElementById('reg-error').innerHTML = '<div class="alert alert-error">Fill all required fields</div>';
      return;
    }

    if (role === 'faculty') {
      const btn = document.getElementById('reg-next');
      btn.disabled = true;
      btn.textContent = 'Creating account...';
      try {
        const user = await api.register({ name, email, password: pw, role, department });
        window.__user = user;
        window.location.hash = '#/teacher-dashboard';
      } catch (err) {
        document.getElementById('reg-error').innerHTML = `<div class="alert alert-error">${err.error || 'Registration failed'}</div>`;
        btn.disabled = false;
        btn.textContent = 'Create Account';
      }
      return;
    }

    document.getElementById('reg-step1').style.display = 'none';
    document.getElementById('reg-step2').style.display = 'block';
    document.getElementById('step1').className = 'step done';
    document.getElementById('step2').className = 'step active';
    await initCamera();
  });
}

async function initCamera() {
  const status = document.getElementById('reg-cam-status');
  const dot = document.getElementById('reg-dot');
  try {
    status.textContent = 'Loading AI models...';
    await loadFaceAPI();
    status.textContent = 'Starting camera...';
    const video = document.getElementById('reg-video');
    stream = await startCamera(video);
    status.textContent = 'Face detection active';
    dot.className = 'camera-dot active';
    document.getElementById('reg-capture').disabled = false;
    startDetectionLoop();
    setupStep2();
  } catch (err) {
    status.textContent = 'Camera error: ' + err.message;
    dot.className = 'camera-dot inactive';
  }
}

function startDetectionLoop() {
  if (detecting) return;
  detecting = true;
  const video = document.getElementById('reg-video');
  const canvas = document.getElementById('reg-canvas');
  async function loop() {
    if (!detecting || !video || video.paused) return;
    const det = await detectFace(video);
    drawDetection(canvas, video, det);
    requestAnimationFrame(loop);
  }
  loop();
}

function setupStep2() {
  document.getElementById('reg-capture').addEventListener('click', async () => {
    const video = document.getElementById('reg-video');
    const det = await detectFace(video);
    if (!det) {
      document.getElementById('reg-error').innerHTML = '<div class="alert alert-error">No face detected. Look at the camera.</div>';
      return;
    }
    const desc = getDescriptorArray(det);
    capturedDescriptors.push(desc);
    const idx = capturedDescriptors.length - 1;
    const slot = document.getElementById(`slot-${idx}`);
    if (slot) {
      slot.className = 'capture-slot captured';
      slot.innerHTML = `<div class="check">✓</div><div style="font-size:2rem">😊</div>`;
    }
    document.getElementById('reg-error').innerHTML = `<div class="alert alert-success">Capture ${capturedDescriptors.length}/3 complete!</div>`;
    if (capturedDescriptors.length >= 3) {
      document.getElementById('reg-capture').disabled = true;
      document.getElementById('reg-submit').disabled = false;
    }
  });

  document.getElementById('reg-submit').addEventListener('click', async () => {
    const btn = document.getElementById('reg-submit');
    btn.disabled = true;
    btn.textContent = 'Creating account...';
    try {
      const user = await api.register({
        name: document.getElementById('reg-name').value.trim(),
        email: document.getElementById('reg-email').value.trim(),
        password: document.getElementById('reg-password').value,
        role: document.getElementById('reg-role').value,
        department: document.getElementById('reg-dept').value.trim(),
      });
      await api.enrollFace(capturedDescriptors);
      cleanup();
      window.__user = user;
      window.location.hash = '#/dashboard';
    } catch (err) {
      document.getElementById('reg-error').innerHTML = `<div class="alert alert-error">${err.error || 'Registration failed'}</div>`;
      btn.disabled = false;
      btn.textContent = 'Create Account';
    }
  });

  document.getElementById('reg-back').addEventListener('click', () => {
    cleanup();
    document.getElementById('reg-step2').style.display = 'none';
    document.getElementById('reg-step1').style.display = 'block';
    document.getElementById('step1').className = 'step active';
    document.getElementById('step2').className = 'step';
    capturedDescriptors = [];
  });
}

function cleanup() {
  detecting = false;
  if (stream) { stopCamera(stream); stream = null; }
}
