MediMinder

A web app that scans prescriptions and sends medicine reminders, with email as a backup. Built with React, Node.js, MongoDB, and Gemini.

Medical disclaimer: MediMinder supports medicine tracking and reminders. It does not replace medical advice. Check every scanned medicine against the original prescription.

Features
Accounts with email and password
Add, edit, and delete medicines
Prescription scanning with a review step before saving
Push reminders at the set time, with Taken, Missed, and Snooze
Email backup after 15 minutes without a response
Optional health conditions that group medicines
Dashboard with prescription history, next dose, and adherence chart
Printable doctor-ready medicine list
Architecture
React (Vite) ──HTTPS /api──▶ Express API ──▶ MongoDB Atlas
   Vercel                    Render    ──▶ Gemini (prescription reading)
      ▲                         │      ──▶ Gmail SMTP (email backup)
      └── Web Push (VAPID) ◀────┘      ──▶ Browser push services
                                ▲
                  GitHub Actions (every 5 min)
Frontend: React and Vite, plain CSS, service worker for notifications
Backend: Express with routes, controllers, and services
Database: MongoDB with Mongoose
Scheduler: triggers the reminder check every 5 minutes in production
Getting started
bash
# Backend
cd backend
npm install
npm run dev

# Frontend
cd frontend
npm install
npm run dev

Open http://localhost:5173.

Create backend/.env with MONGODB_URI, JWT_SECRET, GEMINI_API_KEY, the VAPID keys, SMTP_USER, SMTP_PASS, and CRON_SECRET. Set LOCAL_SCHEDULER=true to run reminders locally.

Run the tests with npm test in backend.

Deployment
Frontend: Vercel
Backend: Render
Database: MongoDB Atlas
Scheduler: GitHub Actions
Limitations
Medicine names are copied as written, so brand names aren't matched to drug databases
iPhone notifications work only after adding the site to the home screen
Free-tier hosting can delay reminders
