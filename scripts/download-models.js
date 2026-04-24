import https from 'https';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const modelsDir = path.join(__dirname, '..', 'public', 'models');

const BASE = 'https://raw.githubusercontent.com/nicolo-sbt/face-api.js-models/main';
const files = [
  'ssd_mobilenetv1_model-weights_manifest.json',
  'ssd_mobilenetv1_model-shard1',
  'ssd_mobilenetv1_model-shard2',
  'face_landmark_68_model-weights_manifest.json',
  'face_landmark_68_model-shard1',
  'face_recognition_model-weights_manifest.json',
  'face_recognition_model-shard1',
  'face_recognition_model-shard2',
];

function download(url, dest) {
  return new Promise((resolve, reject) => {
    const file = fs.createWriteStream(dest);
    https.get(url, (response) => {
      if (response.statusCode === 301 || response.statusCode === 302) {
        return download(response.headers.location, dest).then(resolve).catch(reject);
      }
      response.pipe(file);
      file.on('finish', () => { file.close(); resolve(); });
    }).on('error', (err) => { fs.unlink(dest, () => {}); reject(err); });
  });
}

async function main() {
  fs.mkdirSync(modelsDir, { recursive: true });
  console.log('📥 Downloading face-api.js models...\n');
  for (const f of files) {
    const dest = path.join(modelsDir, f);
    if (fs.existsSync(dest)) { console.log(`  ✓ ${f} (cached)`); continue; }
    process.stdout.write(`  ↓ ${f}...`);
    try { await download(`${BASE}/${f}`, dest); console.log(' ✓'); }
    catch (e) { console.log(` ✗ ${e.message}`); }
  }
  console.log('\n✅ Models ready in public/models/');
}

main();
