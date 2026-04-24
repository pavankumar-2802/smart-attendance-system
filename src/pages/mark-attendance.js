import { api } from '../services/api-service.js';
import { loadFaceAPI, startCamera, stopCamera, detectAllFaces, getDescriptorArray, drawDetection } from '../services/face-service.js';
import { getCurrentPosition, haversineDistance } from '../services/geo-service.js';
import { buildLayout, setupNav } from './dashboard.js';

let stream = null;
let detecting = false;
let geoData = null;
let zones = [];
let qrPayloadData = null;
let html5QrcodeScanner = null;

export async function renderMarkAttendance() {
  const user = window.__user;
  if (!user) { window.location.hash = '#/login'; return; }

  try { const z = await api.geoZones(); zones = z; } catch { zones = []; }

  const app = document.getElementById('app');
  app.innerHTML = buildLayout(user, 'mark', `
    <div class="page-header">
      <h1 class="page-title">Mark Attendance</h1>
      <p class="page-desc">Verify your identity and location</p>
    </div>
    <div class="grid-2">
      <div>
        <div class="card">
          <div class="card-header"><h3 class="card-title">📸 Face Verification</h3></div>
          <div class="camera-container">
            <video id="mark-video" autoplay muted playsinline></video>
            <canvas id="mark-canvas"></canvas>
            <div class="camera-status"><div class="camera-dot active" id="mark-dot"></div><span id="mark-cam-status">Initializing...</span></div>
          </div>
          <div id="face-info" class="mt-16" style="font-size:0.85rem;color:var(--text-secondary)">Loading AI models...</div>
        </div>
      </div>
      <div>
        <div class="card">
          <div class="card-header"><h3 class="card-title">📍 Location Verification</h3></div>
          <div id="geo-info" class="geo-status pending"><div class="geo-icon">📡</div><div><strong>Acquiring location...</strong><br><span style="font-size:0.8rem">Please allow location access</span></div></div>
          <div id="zone-info" class="mt-16" style="font-size:0.85rem;color:var(--text-secondary)"></div>
        </div>
        <div class="card mt-24">
          <div class="card-header"><h3 class="card-title">📷 Classroom QR Scanner</h3></div>
          <div id="qr-reader" style="width:100%; border-radius: 12px; overflow: hidden; margin-bottom: 12px; background: white;"></div>
          <div id="qr-result" class="geo-status pending"><div class="geo-icon">🔍</div><div><strong>Waiting for QR scan...</strong><br><span style="font-size:0.8rem">Scan the classroom code</span></div></div>
        </div>
        <div class="card mt-24" id="action-card">
          <div class="card-header"><h3 class="card-title">Attendance Details</h3></div>
          <div style="padding-bottom: 16px; border-bottom: 1px solid var(--border); margin-bottom: 16px;">
            <div class="anim-field" style="margin-bottom: 12px;">
              <label for="student-subject" style="display:block; margin-bottom:6px; font-size:0.85rem; color:var(--text-secondary);">Subject</label>
              <input type="text" id="student-subject" placeholder="e.g. Mathematics" required style="width:100%; padding:10px 16px; border-radius:12px; border:1px solid var(--border); background:rgba(255,255,255,0.02); color:white; font-size:0.9rem; outline:none;" />
            </div>
            <div class="anim-field" style="margin-bottom: 12px;">
              <label for="student-section" style="display:block; margin-bottom:6px; font-size:0.85rem; color:var(--text-secondary);">Section</label>
              <input type="text" id="student-section" placeholder="e.g. CSE-A" required style="width:100%; padding:10px 16px; border-radius:12px; border:1px solid var(--border); background:rgba(255,255,255,0.02); color:white; font-size:0.9rem; outline:none;" />
            </div>
            <div class="anim-field">
              <label for="student-period" style="display:block; margin-bottom:6px; font-size:0.85rem; color:var(--text-secondary);">Period</label>
              <select id="student-period" class="anim-select" required>
                <option value="" disabled selected>Select Period...</option>
                <option value="Period 1 (08:15 - 09:05)">Period 1 (08:15 - 09:05)</option>
                <option value="Period 2 (09:05 - 09:55)">Period 2 (09:05 - 09:55)</option>
                <option value="Period 3 (10:10 - 11:00)">Period 3 (10:10 - 11:00)</option>
                <option value="Period 4 (11:00 - 11:50)">Period 4 (11:00 - 11:50)</option>
                <option value="Period 5 (11:50 - 12:40)">Period 5 (11:50 - 12:40)</option>
                <option value="Period 6 (13:30 - 14:20)">Period 6 (13:30 - 14:20)</option>
                <option value="Period 7 (14:20 - 15:10)">Period 7 (14:20 - 15:10)</option>
              </select>
            </div>
          </div>
          <button class="btn btn-primary btn-block btn-lg" id="mark-btn" disabled>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="20" height="20"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>
            Mark Attendance
          </button>
          <div id="mark-result" class="mt-16"></div>
        </div>
      </div>
    </div>
    <div id="result-overlay"></div>
  `);

  setupNav();
  await initSystems();
}

async function initSystems() {
  // Init QR Scanner
  try {
    const { Html5QrcodeScanner } = await import('html5-qrcode');
    html5QrcodeScanner = new Html5QrcodeScanner(
      "qr-reader",
      { fps: 10, qrbox: {width: 250, height: 250} },
      /* verbose= */ false);
    html5QrcodeScanner.render((decodedText, decodedResult) => {
      qrPayloadData = decodedText;
      const qrEl = document.getElementById('qr-result');
      if (qrEl) {
        qrEl.className = 'geo-status in-range';
        qrEl.innerHTML = `<div class="geo-icon">✅</div><div><strong>QR Code Scanned</strong><br><span style="font-size:0.8rem">Ready for attendance</span></div>`;
      }
      try { html5QrcodeScanner.pause(); } catch(e){}
      checkReady(detecting);
    }, (error) => {
      // ignore frame errors
    });
  } catch (err) {
    console.error("QR Scanner init failed", err);
    document.getElementById('qr-result').innerHTML = `<span style="color:var(--danger)">Failed to load scanner</span>`;
  }

  // Start camera
  try {
    const status = document.getElementById('mark-cam-status');
    status.textContent = 'Loading AI models...';
    await loadFaceAPI();
    status.textContent = 'Starting camera...';
    const video = document.getElementById('mark-video');
    stream = await startCamera(video);
    status.textContent = 'Face detection active';
    document.getElementById('mark-dot').className = 'camera-dot active';
    startDetection();
  } catch (err) {
    document.getElementById('mark-cam-status').textContent = 'Camera error';
    document.getElementById('mark-dot').className = 'camera-dot inactive';
  }

  // Get location
  try {
    geoData = await getCurrentPosition();
    updateGeoUI();
  } catch (err) {
    document.getElementById('geo-info').className = 'geo-status out-range';
    document.getElementById('geo-info').innerHTML = `<div class="geo-icon">❌</div><div><strong>Location unavailable</strong><br><span style="font-size:0.8rem">${err.message}</span></div>`;
  }

  // Setup mark button
  document.getElementById('mark-btn').addEventListener('click', handleMark);
}

function updateGeoUI() {
  // Add listeners to inputs so button enables/disables instantly
  const subjEl = document.getElementById('student-subject');
  const sectEl = document.getElementById('student-section');
  const perEl = document.getElementById('student-period');
  if (subjEl && !subjEl.hasAttribute('data-bound')) {
    subjEl.setAttribute('data-bound', 'true');
    subjEl.addEventListener('input', () => checkReady(detecting));
    sectEl.addEventListener('input', () => checkReady(detecting));
    perEl.addEventListener('change', () => checkReady(detecting));
  }

  if (!geoData) return;
  const geoEl = document.getElementById('geo-info');
  const zoneEl = document.getElementById('zone-info');

  geoEl.className = `geo-status in-range`;
  geoEl.innerHTML = `<div class="geo-icon">✅</div><div><strong>Location Acquired</strong><br><span style="font-size:0.8rem">Will be verified against Teacher's location</span></div>`;
  zoneEl.innerHTML = `Accuracy: ±${geoData.accuracy?.toFixed(0) || '?'}m | Lat: ${geoData.latitude.toFixed(5)}, Lng: ${geoData.longitude.toFixed(5)}`;

  checkReady(false); // Initially false, detection loop will update it
}

function startDetection() {
  if (detecting) return;
  detecting = true;
  const video = document.getElementById('mark-video');
  const canvas = document.getElementById('mark-canvas');
  const info = document.getElementById('face-info');
  let faceFound = false;

  async function loop() {
    if (!detecting || !video || video.paused) return;
    
    // Use detectAllFaces to handle multiple faces detection in one call
    const allFaces = await detectAllFaces(video);
    const det = allFaces && allFaces.length > 0 ? allFaces[0] : null;
    
    drawDetection(canvas, video, det);

    if (allFaces && allFaces.length > 1) {
      info.innerHTML = `<span style="color:var(--danger)">⚠️ Multiple faces detected (${allFaces.length}). Only one person should be visible.</span>`;
      faceFound = false;
    } else if (det) {
      const score = (det.detection.score * 100).toFixed(1);
      info.innerHTML = `<span style="color:var(--success)">✓ Face detected — Confidence: ${score}%</span>`;
      faceFound = true;
    } else {
      info.innerHTML = `<span style="color:var(--warning)">No face detected. Look at the camera.</span>`;
      faceFound = false;
    }
    
    checkReady(faceFound);
    requestAnimationFrame(loop);
  }
  loop();
}

function checkReady(faceFound) {
  const btn = document.getElementById('mark-btn');
  if (!btn) return;
  
  const subj = document.getElementById('student-subject')?.value;
  const sect = document.getElementById('student-section')?.value;
  const per = document.getElementById('student-period')?.value;
  const isReady = geoData && faceFound && subj && sect && per && qrPayloadData;
  btn.disabled = !isReady;
  
  if (!geoData) {
    btn.title = "Waiting for location...";
  } else if (!qrPayloadData) {
    btn.title = "Please scan the classroom QR code";
  } else if (!faceFound) {
    btn.title = "Please look at the camera";
  } else {
    btn.title = "Click to mark attendance";
  }
}

async function handleMark() {
  const btn = document.getElementById('mark-btn');
  btn.disabled = true;
  btn.innerHTML = '⏳ Verifying...';

  try {
    const video = document.getElementById('mark-video');
    const allFaces = await detectAllFaces(video);
    
    if (!allFaces || allFaces.length === 0) throw { error: 'No face detected. Please look at the camera.' };
    if (allFaces.length > 1) throw { error: 'Multiple faces detected. Ensure only you are visible.' };
    
    const det = allFaces[0];
    const descriptor = getDescriptorArray(det);
    const subject = document.getElementById('student-subject').value;
    const section = document.getElementById('student-section').value;
    const period = document.getElementById('student-period').value;

    const result = await api.markAttendance({
      faceDescriptor: descriptor,
      latitude: geoData.latitude,
      longitude: geoData.longitude,
      accuracy: geoData.accuracy,
      subject,
      section,
      period,
      qrPayload: qrPayloadData
    });

    showResult(true, result.message, result);
  } catch (err) {
    showResult(false, err.error || 'Attendance failed');
  }
  btn.disabled = false;
  btn.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="20" height="20"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg> Mark Attendance`;
}

function showResult(success, message, data = {}) {
  const overlay = document.getElementById('result-overlay');
  overlay.innerHTML = `
    <div class="result-overlay" id="result-modal">
      <div class="result-card">
        <div class="result-icon ${success ? 'success' : 'error'}">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">${success ? '<path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/>' : '<circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/>'}</svg>
        </div>
        <h2 style="margin-bottom:8px">${success ? 'Success!' : 'Failed'}</h2>
        <p style="color:var(--text-secondary);margin-bottom:${data.confidence ? '16' : '24'}px">${message}</p>
        ${data.confidence ? `<p style="font-size:0.8rem;color:var(--text-muted);margin-bottom:24px">Confidence: ${(data.confidence * 100).toFixed(1)}% | Distance: ${data.distance?.toFixed(0)}m</p>` : ''}
        <button class="btn btn-secondary" id="close-result">Close</button>
      </div>
    </div>
  `;
  document.getElementById('close-result').addEventListener('click', () => { overlay.innerHTML = ''; });
}

export function cleanupMarkAttendance() {
  detecting = false;
  qrPayloadData = null;
  if (stream) { stopCamera(stream); stream = null; }
  if (html5QrcodeScanner) {
    try { html5QrcodeScanner.clear(); } catch(e){}
    html5QrcodeScanner = null;
  }
}
