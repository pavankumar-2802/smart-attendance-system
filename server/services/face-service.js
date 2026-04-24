import * as faceapi from '@vladmandic/face-api';
import * as canvas from 'canvas';
import path from 'path';
import { fileURLToPath } from 'url';

const { Canvas, Image, ImageData } = canvas;
faceapi.env.monkeyPatch({ Canvas, Image, ImageData });

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const MODEL_PATH = path.join(__dirname, '../../model_cache');

let modelsLoaded = false;

export async function loadModels() {
  if (modelsLoaded) return;
  await faceapi.nets.ssdMobilenetv1.loadFromDisk(MODEL_PATH);
  await faceapi.nets.faceLandmark68Net.loadFromDisk(MODEL_PATH);
  await faceapi.nets.faceRecognitionNet.loadFromDisk(MODEL_PATH);
  modelsLoaded = true;
  console.log('✅ Backend Face-API models loaded');
}

export async function extractDescriptorFromBuffer(buffer) {
  await loadModels();
  const img = await canvas.loadImage(buffer);
  const detection = await faceapi.detectSingleFace(img).withFaceLandmarks().withFaceDescriptor();
  return detection ? Array.from(detection.descriptor) : null;
}
