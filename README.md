<h1 align="center">💊 MediMinder</h1>

<p align="center">
  <b>Scan a prescription. Never miss a dose.</b><br/>
  Smart medicine reminders with push notifications, email backup, and a printable doctor-ready list.
</p>

<p align="center">
  <img src="https://img.shields.io/badge/React-Vite-61DAFB?logo=react&logoColor=white" alt="React" />
  <img src="https://img.shields.io/badge/Node.js-Express-339933?logo=node.js&logoColor=white" alt="Node.js" />
  <img src="https://img.shields.io/badge/MongoDB-Atlas-47A248?logo=mongodb&logoColor=white" alt="MongoDB" />
  <img src="https://img.shields.io/badge/Gemini-AI-4285F4?logo=google&logoColor=white" alt="Gemini" />
  <img src="https://img.shields.io/badge/License-MIT-green" alt="License" />
</p>

> ⚠️ **Medical disclaimer:** MediMinder supports medicine tracking and reminders. It does not replace medical advice. Always check scanned medicines against the original prescription.

---

## ✨ Features

- 🔐 **Secure accounts** with hashed passwords and signed tokens
- 💊 **Medicine list** with add, edit, and delete
- 📷 **Prescription scanning** that reads a photo and asks you to review it before saving
- 🔔 **Push reminders** at the exact time, with **Taken**, **Missed**, and **Snooze**
- 📧 **Email backup** if you don't respond within 15 minutes
- 🩺 **Health profile** that groups medicines by condition
- 📊 **Dashboard** with prescription history, next dose, and an adherence chart
- 🖨️ **Doctor-ready list** you can print or save as PDF

---

## 🏗️ Architecture

```mermaid
flowchart LR
    U[👤 User] --> FE[React + Vite<br/>Vercel]
    FE -- HTTPS /api --> BE[Express API<br/>Render]
    BE --> DB[(MongoDB Atlas)]
    BE --> AI[Gemini<br/>prescription reading]
    BE --> MAIL[Gmail SMTP<br/>email backup]
    BE -- Web Push / VAPID --> FE
    GH[GitHub Actions<br/>every 5 min] -- trigger --> BE
```

| Layer | Stack |
|---|---|
| **Frontend** | React, Vite, plain CSS, service worker |
| **Backend** | Node.js, Express, Zod validation |
| **Database** | MongoDB Atlas with Mongoose |
| **AI** | Google Gemini for prescription reading |
| **Scheduler** | GitHub Actions (production), timer (local) |
| **Hosting** | Vercel (frontend), Render (backend) |

---

## 🚀 Getting Started

### Prerequisites

- Node.js 18.11 or later
- A MongoDB Atlas cluster
- A Gemini API key
- A Gmail account with an App Password

### 1. Install

```bash
# Backend
cd backend
npm install

# Frontend
cd ../frontend
npm install
```

### 2. Configure

Create `backend/.env`:

```env
MONGODB_URI=your-atlas-connection-string
JWT_SECRET=a-long-random-string
GEMINI_API_KEY=your-gemini-key
VAPID_PUBLIC_KEY=your-public-key
VAPID_PRIVATE_KEY=your-private-key
VAPID_SUBJECT=mailto:you@example.com
SMTP_USER=you@gmail.com
SMTP_PASS=your-app-password
CRON_SECRET=a-long-random-string
LOCAL_SCHEDULER=true
```

> 💡 Generate VAPID keys with `npx web-push generate-vapid-keys`. Set `LOCAL_SCHEDULER=true` only for local development.

### 3. Run

```bash
# Terminal 1
cd backend
npm run dev

# Terminal 2
cd frontend
npm run dev
```

Open **http://localhost:5173** and create an account.

### 4. Test

```bash
cd backend
npm test
```

---

## ☁️ Deployment

| Service | Purpose |
|---|---|
| **Vercel** | Frontend |
| **Render** | Backend API |
| **MongoDB Atlas** | Database |
| **GitHub Actions** | Reminder trigger every 5 minutes |

---

## ⚠️ Limitations

- Medicine names are copied as written, so brand names aren't matched to a drug database.
- On iPhone, notifications work only after the site is added to the home screen.
- Free-tier hosting can delay reminders.

---

## 🗺️ Roadmap

- [ ] Image compression before upload
- [ ] Refill reminders
- [ ] Caregiver view
- [ ] Multiple family profiles
- [ ] Multi-language interface

---

## 📄 License

Released under the [MIT License](LICENSE).
