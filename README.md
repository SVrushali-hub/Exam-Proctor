# AI-Powered Online Exam Proctoring System

![React](https://img.shields.io/badge/React-Frontend-61DAFB?logo=react&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-Backend-339933?logo=nodedotjs&logoColor=white)
![Python](https://img.shields.io/badge/Python-3.11-3776AB?logo=python&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-ML_Service-009688?logo=fastapi&logoColor=white)
![MongoDB](https://img.shields.io/badge/MongoDB-Atlas-47A248?logo=mongodb&logoColor=white)
![Cloudinary](https://img.shields.io/badge/Cloudinary-Storage-3448C5?logo=cloudinary&logoColor=white)

## Overview

A full-stack online examination and proctoring application combining classroom management, computer vision, automated question generation and cloud-based file storage. Teachers can create examinations and share learning materials, while students can participate in classrooms and attempt examinations through a web interface.

The proctoring service uses pretrained computer vision models and rule-based checks to flag potential examination violations for review. These flags are not proof of misconduct.

## Live Demo

- **Website:** https://exam-proctor-ruddy.vercel.app
- **Repository:** [Exam-Proctor](https://github.com/SVrushali-hub/Exam-Proctor)

> This is a demonstration project hosted on free-tier cloud services. Initial requests may take longer when services are waking up. Use fictional accounts and non-sensitive files.

## Key Features

| Teacher | Student |
| --- | --- |
| Create and manage classrooms | Join classrooms |
| Publish announcements and attachments | View announcements and learning materials |
| Create examinations manually | Attempt online examinations |
| Generate questions using Gemini AI | View examination results |
| Preview examination papers and export PDFs | Participate in classroom discussions |
| Review recorded potential violations and evidence | Receive live proctoring warnings |
| Dismiss flags or record disciplinary decisions | View previous examination attempts |

### AI and Computer Vision

- Face presence and multiple-face detection using MediaPipe.
- Head pose, gaze and movement-based checks.
- Object detection using pretrained YOLOv8, including phones and laptops.
- Violation reporting through the backend and Socket.IO infrastructure.
- AI-assisted question paper generation using Google Gemini.
- Teacher-only violation report endpoints with classroom ownership checks; student violation history removed.

### Cloud Storage

- Persistent university header images and classroom announcement attachments using Cloudinary.
- Support for PDF, Word, PowerPoint, Excel and supported image attachments.
- MongoDB Atlas for application records.

## Technology Stack

| Layer | Technologies |
| --- | --- |
| Frontend | React, Vite, JavaScript, CSS, jsPDF |
| Backend | Node.js, Express.js, Socket.IO, JWT, Multer |
| Database | MongoDB Atlas, Mongoose |
| ML service | Python 3.11, FastAPI, OpenCV, MediaPipe, Ultralytics YOLOv8, PyTorch |
| Generative AI | Google Gemini API |
| File storage | Cloudinary |
| Deployment | Vercel, Render, Docker |
| Development | Git, GitHub, VS Code, ChatGPT |

## System Architecture

```mermaid
flowchart TD
    U[Teacher / Student] --> F[React + Vite / Vercel]
    F -->|REST API| B[Express Backend / Render]
    B -->|Socket.IO events| F
    B --> D[(MongoDB Atlas)]
    B --> C[Cloudinary File Storage]
    B --> G[Google Gemini API]
    B -->|API-key protected requests| M[FastAPI ML Service / Render]
    M --> Y[YOLOv8 + MediaPipe + OpenCV]
```

## Application Screenshots

### Authentication

| Login | Registration |
| :---: | :---: |
| <img src="docs/screenshots/login.png" width="450" alt="Login"> | <img src="docs/screenshots/signup.png" width="450" alt="Registration"> |

### Dashboards

| Teacher Dashboard | Student Dashboard |
| :---: | :---: |
| <img src="docs/screenshots/teacher-dashboard.png" width="450" alt="Teacher Dashboard"> | <img src="docs/screenshots/student-dashboard.png" width="450" alt="Student Dashboard"> |

### Classroom Management

| Teacher Classroom | Student Classroom |
| :---: | :---: |
| <img src="docs/screenshots/teacher-classroom.png" width="450" alt="Teacher Classroom"> | <img src="docs/screenshots/student-classroom.png" width="450" alt="Student Classroom"> |

### Examination Management

| Teacher Exams | Student Exams |
| :---: | :---: |
| <img src="docs/screenshots/teacher-exam.png" width="450" alt="Teacher Exams"> | <img src="docs/screenshots/student-exam.png" width="450" alt="Student Exams"> |

### Real-Time AI Proctoring

![Live proctoring](docs/screenshots/live-proctoring.png)

### Examination Results

| Student Results | Detailed Result |
| :---: | :---: |
| <img src="docs/screenshots/student-result.png" width="450" alt="Student Results"> | <img src="docs/screenshots/result-view.png" width="450" alt="Detailed Result"> |

## Project Structure

```text
Exam-Proctor/
├── backend/                 # Express API and database models
│   ├── config/              # Database and Cloudinary configuration
│   ├── controllers/         # Application logic
│   ├── middleware/          # Authentication and uploads
│   ├── models/              # Mongoose schemas
│   ├── routes/              # API endpoints
│   └── index.js             # Backend entry point
├── online-exam-proctor/     # React frontend
│   ├── src/
│   └── vercel.json
├── smart-proctor-ml/        # Active FastAPI proctoring service
│   ├── ml_server.py
│   ├── requirements.txt
│   └── Dockerfile
├── docs/
│   └── screenshots/        # Application screenshots
└── README.md
```

## Local Setup

### Prerequisites

Node.js 22, npm, Python 3.11, Git, and accounts for MongoDB Atlas, Cloudinary and Google Gemini.

```bash
git clone https://github.com/SVrushali-hub/Exam-Proctor.git
cd Exam-Proctor
```

### 1. Backend

```powershell
cd backend
npm ci
```

Create `backend/.env` using the configuration below. Then run:

```powershell
npm start
```

Backend: `http://localhost:5000`

### 2. ML service

In a separate terminal, starting from the repository root:

```powershell
cd smart-proctor-ml
py -3.11 -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
$env:ML_API_KEY = "your_matching_ml_api_key"
.\.venv\Scripts\python.exe -m uvicorn ml_server:app --host 127.0.0.1 --port 8000
```

ML service: `http://127.0.0.1:8000`

### 3. Frontend

In another terminal, starting from the repository root:

```powershell
cd online-exam-proctor
npm ci
```

Create `online-exam-proctor/.env` as shown below, then run:

```powershell
npm run dev
```

Open the local URL printed by Vite (normally `http://localhost:5173`).

## Environment Variables

### Backend — `backend/.env`

```dotenv
PORT=5000
MONGO_URI=your_mongodb_connection_string
JWT_SECRET=your_random_jwt_secret
GEMINI_API_KEY=your_gemini_api_key
ML_URL=http://127.0.0.1:8000
ML_API_KEY=your_matching_ml_api_key
CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_cloudinary_api_key
CLOUDINARY_API_SECRET=your_cloudinary_api_secret
```

### Frontend — `online-exam-proctor/.env`

```dotenv
VITE_API_URL=http://localhost:5000
```

### ML service

Set `ML_API_KEY` in the ML process environment to the same value used by the backend. Do not commit credentials or put private keys in frontend environment variables.

## Deployment

| Service | Platform | Configuration |
| --- | --- | --- |
| Frontend | Vercel | Root: `online-exam-proctor`; build: `npm run build`; output: `dist` |
| Backend | Render | Root: `backend`; build: `npm ci`; start: `npm start` |
| ML service | Render | Dockerfile: `smart-proctor-ml/Dockerfile`; context: `smart-proctor-ml` |
| Database | MongoDB Atlas | Connection URI and authorized network access |
| File storage | Cloudinary | Backend-only credentials |

For production, configure `VITE_API_URL` with the deployed backend URL and `ML_URL` with the deployed ML service URL. Set all secrets in the appropriate hosting dashboard.

## My Contributions

This project is an adaptation of an existing codebase. My work focused on understanding, improving and deploying the application:

- Configured the frontend, backend and Python ML environment for local development.
- Resolved dependency compatibility and production build issues.
- Deployed the frontend on Vercel and the backend and ML service on Render.
- Configured MongoDB Atlas and environment-based service URLs.
- Added API-key authentication to the ML detection endpoint.
- Integrated Cloudinary for persistent university headers and classroom attachments.
- Separated image and document upload middleware and improved announcement error handling.
- Corrected production attachment URL handling and tested document access locally and on the live website.

- Removed student violation history and added teacher-role and classroom ownership checks to violation report routes.
- Removed authentication-token logging.

## AI-Assisted Development

I used ChatGPT as a development assistant to understand the existing codebase, troubleshoot dependency and deployment errors, review code, implement storage improvements and configure cloud services. I applied the changes in VS Code and tested functionality locally and in the deployed application.

The application's own AI features use pretrained computer vision models and the Gemini API; I did not train the underlying models from scratch.

## Limitations and Future Improvements

- Verify teacher violation permissions in production and complete classroom membership authorization and secure access to examination data and attachments.
- Replace public attachment URLs with access-controlled delivery for sensitive documents.
- Isolate proctoring movement state between student sessions and strengthen real-time event authorization.
- Improve monitoring reliability, performance and testing under concurrent usage.
- Add university header support to the AI-generated examination workflow.
- Evaluate proctoring accuracy, privacy, accessibility and false positives before real examination use.

This application is a portfolio demonstration, not a production-ready examination security system.

## Credits and License

Original project: [KS225/Exam-Proctor](https://github.com/KS225/Exam-Proctor).

Adaptation and deployment: [SVrushali-hub](https://github.com/SVrushali-hub).

The original project's license and redistribution permissions must be verified before making this repository public. Existing third-party license and attribution requirements should be preserved.
