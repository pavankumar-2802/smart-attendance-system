# Smart Attendance System - Hackathon Review Guide

This document provides a comprehensive overview of the AI-based Smart Attendance System, tailored for hackathon presentations and technical reviews.

---

## 1. Project Overview & Workflow

The Smart Attendance System is designed to eliminate proxy attendance and streamline the roll-call process using AI face recognition, dynamic geo-fencing, and QR code contextualization.

### **Core Workflow:**
1. **Student Registration (Enrollment):** 
   - A student registers an account and captures a photo of their face.
   - The AI extracts a 128-dimensional "face descriptor" (a mathematical representation of the face) and stores it securely in the database.
2. **Faculty Session Initiation:**
   - A teacher logs into their dashboard and starts an attendance session for a specific Subject, Section, and Period.
   - The system captures the teacher's **current GPS coordinates** to act as a dynamic "geo-fence" anchor.
3. **Student Attendance Submission:**
   - The student logs in and scans a **Classroom QR Code** to prove they are in the correct physical room.
   - The student captures a live photo. The system extracts the live face descriptor and compares it to the enrolled descriptor using Euclidean distance.
   - The student's live GPS coordinates are checked against the teacher's active session coordinates using the Haversine formula. If the student is within 50 meters, attendance is marked. Otherwise, a "Proxy Alert" is generated.

---

## 2. Technical Approaches

- **Privacy-Preserving AI:** We do not store raw images of student faces. We only store the 128-float array (descriptor). It is impossible to reverse-engineer a face from this array.
- **Dynamic Geo-Fencing:** Instead of hard-coding a polygon for the college campus, the system dynamically creates a 50-meter geo-fence around the teacher's exact location *at the time the session starts*.
- **Multi-Factor Verification:** The system uses "Something you have" (QR Code/Room), "Something you are" (Face Recognition), and "Somewhere you are" (GPS Location) for iron-clad security.
- **Mathematical Distance Calculation:**
  - **Haversine Formula:** Used to calculate the spherical distance between the teacher's latitude/longitude and the student's latitude/longitude.
  - **Euclidean Distance:** Used to calculate the mathematical distance between the 128-point face arrays to determine a match.

---

## 3. Models Used & Why

The project utilizes `@vladmandic/face-api`, a highly optimized wrapper for TensorFlow.js. It operates using a pipeline of three distinct Neural Networks:

1. **SSD MobileNet V1 (Single Shot Multibox Detector)**
   - **Purpose:** Face Detection (finding the face in the image and drawing a bounding box around it).
   - **Why we used it:** MobileNet is highly optimized for edge devices (mobile phones and web browsers). It provides an excellent balance between high accuracy and low latency, allowing real-time processing without requiring a high-end GPU.
2. **FaceLandmark68Net**
   - **Purpose:** Identifies 68 specific facial landmark points (eyes, nose, mouth, jawline).
   - **Why we used it:** It aligns the cropped face image so that the recognition model always receives a standardized, forward-facing image, significantly improving recognition accuracy regardless of slight head tilts.
3. **FaceRecognitionNet (ResNet-34 based architecture)**
   - **Purpose:** Identity Encoding. It takes the aligned face and outputs a 128-dimensional vector (array of floats).
   - **Why we used it:** It utilizes "One-Shot Learning." We don't need to re-train the neural network every time a new student joins. We just calculate the Euclidean distance between two vectors. A distance `< 0.6` is mathematically considered the same person.

### **Detailed Model Structure Pipeline:**
`Input Image` ➡️ `SSD MobileNetV1` (Outputs Bounding Box) ➡️ `FaceLandmark68Net` (Outputs 68-point Alignment) ➡️ `FaceRecognitionNet` (Outputs 128-Float Descriptor) ➡️ `Euclidean Distance Check`

---

## 4. Tech Stack & Versions

- **Environment:** Node.js
- **Frontend Core:** Vanilla JavaScript (ES6 Modules), HTML5, CSS3
- **Frontend Build Tool:** Vite (`^5.4.21`) - *For ultra-fast Hot Module Replacement (HMR).*
- **Styling:** Tailwind CSS (`^4.2.4`) - *For rapid, responsive UI development.*
- **Backend Framework:** Express.js (`^4.21.0`)
- **AI/Machine Learning:** `@tensorflow/tfjs` (`^4.22.0`) & `@vladmandic/face-api` (`^1.7.15`)
- **Database Wrapper:** `sql.js` (`^1.11.0`) - *WebAssembly SQLite port.*
- **Security:** `bcryptjs` (Password hashing), `express-session` (Authentication states).

---

## 5. Database Architecture

We utilized **SQLite** via the `sql.js` library, writing to a local `.db` file using Node's filesystem.

**Key Tables:**
- `users`: Stores student/faculty accounts, roles, and hashed passwords.
- `face_descriptors`: Stores the serialized 128-float JSON arrays tied to a `user_id`.
- `active_sessions`: Stores the dynamic sessions initiated by faculty, including their `latitude` and `longitude` at the time of creation.
- `attendance_records`: The master log storing who marked attendance, their face confidence score, their distance from the teacher, and the ultimate `status` (present / proxy_detected).
- `proxy_alerts`: An audit trail for administrators logging failed attendance attempts (e.g., Time Violations or Geo Violations).
- `rooms`: Stores classroom contexts and the static "secrets" used for QR code generation.

---

## 6. Pitch Summary

*"Our application is a zero-trust attendance system. We combined computer vision via TensorFlow.js with spatial mathematics (Haversine formula) to ensure that a student must be physically present in the same room as the faculty member to mark their attendance. By doing face processing locally and comparing lightweight 128-dimensional arrays on the backend, we ensured a highly scalable, privacy-first architecture that runs entirely in the browser without the need for expensive third-party APIs."*
