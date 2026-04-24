// Face detection & recognition service using @vladmandic/face-api (loaded via CDN)
let fapi = null;
let modelsLoaded = false;

const CDN_MODEL_URL = 'https://cdn.jsdelivr.net/npm/@vladmandic/face-api@1/model';

export async function loadFaceAPI() {
  if (modelsLoaded) return true;
  try {
    // Load face-api from CDN
    if (!window.faceapi) {
      await new Promise((resolve, reject) => {
        const script = document.createElement('script');
        script.src = 'https://cdn.jsdelivr.net/npm/@vladmandic/face-api@1/dist/face-api.js';
        script.onload = resolve;
        script.onerror = reject;
        document.head.appendChild(script);
      });
    }
    fapi = window.faceapi;

    // Load models from CDN (not local files)
    await Promise.all([
      fapi.nets.ssdMobilenetv1.loadFromUri(CDN_MODEL_URL),
      fapi.nets.faceLandmark68Net.loadFromUri(CDN_MODEL_URL),
      fapi.nets.faceRecognitionNet.loadFromUri(CDN_MODEL_URL),
    ]);
    modelsLoaded = true;
    console.log('✅ Face-API models loaded from CDN');
    return true;
  } catch (err) {
    console.error('Failed to load face-api models:', err);
    return false;
  }
}

export function isLoaded() { return modelsLoaded; }

export async function startCamera(videoEl) {
  const stream = await navigator.mediaDevices.getUserMedia({
    video: { width: 640, height: 480, facingMode: 'user' },
  });
  videoEl.srcObject = stream;
  await new Promise((r) => { videoEl.onloadedmetadata = r; });
  await videoEl.play();
  return stream;
}

export function stopCamera(stream) {
  if (stream) stream.getTracks().forEach((t) => t.stop());
}

export async function detectFace(videoEl) {
  if (!fapi || !modelsLoaded) return null;
  try {
    const detection = await fapi.detectSingleFace(videoEl,
      new fapi.SsdMobilenetv1Options({ minConfidence: 0.5 })
    )
      .withFaceLandmarks()
      .withFaceDescriptor();
    return detection || null;
  } catch (err) {
    console.error('Detection error:', err);
    return null;
  }
}

export async function detectAllFaces(videoEl) {
  if (!fapi || !modelsLoaded) return [];
  try {
    return await fapi.detectAllFaces(videoEl,
      new fapi.SsdMobilenetv1Options({ minConfidence: 0.5 })
    )
      .withFaceLandmarks()
      .withFaceDescriptors();
  } catch (err) {
    console.error('Detection error:', err);
    return [];
  }
}

export function getDescriptorArray(detection) {
  if (!detection || !detection.descriptor) return null;
  return Array.from(detection.descriptor);
}

export function drawDetection(canvas, videoEl, detection) {
  if (!fapi) return;
  const ctx = canvas.getContext('2d');
  canvas.width = videoEl.videoWidth;
  canvas.height = videoEl.videoHeight;
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  if (!detection) return;

  const box = detection.detection.box;
  const score = detection.detection.score;

  // Draw bounding box
  ctx.strokeStyle = score > 0.7 ? '#00ff88' : '#ff6b6b';
  ctx.lineWidth = 3;
  ctx.strokeRect(box.x, box.y, box.width, box.height);

  // Draw confidence
  ctx.fillStyle = ctx.strokeStyle;
  ctx.font = '14px Inter, sans-serif';
  ctx.fillText(`${(score * 100).toFixed(1)}%`, box.x, box.y - 8);

  // Draw landmarks
  if (detection.landmarks) {
    const points = detection.landmarks.positions;
    ctx.fillStyle = 'rgba(0, 255, 136, 0.6)';
    for (const pt of points) {
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, 2, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

export function euclideanDistance(d1, d2) {
  let s = 0;
  for (let i = 0; i < d1.length; i++) s += (d1[i] - d2[i]) ** 2;
  return Math.sqrt(s);
}
