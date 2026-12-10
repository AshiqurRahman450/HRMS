# ALPHA ELEVATORS — Complete HRMS & Recruitment Management System

Production-ready, full-stack Human Resource Management System (HRMS) built for **ALPHA ELEVATORS** (`RANALPHA ELEVATORS PRIVATE LIMITED`).

Automates the entire end-to-end hiring and onboarding lifecycle:

```
Candidate Source (Agency / Employee Referral / Direct Walk-in)
  → Application (Duplicate Checked, No ID Yet)
  → HR Screening (Atomic Auto-Generated Candidate ID: AE-CAN-YYYY-XXXX)
  → Shortlisting & Multi-Round Interviews
  → Selection → Offer Letter PDF Generation (Official 2-Page Template)
  → HR Approval & Email Dispatch ("Job Offer – Alpha Elevators")
  → Automatic Agency / Referrer Notification
  → Automatic 2-Day Pre-Joining HR Reminder (Cron Job + 5 HR Actions)
  → HR Joining Confirmation → Time-Limited Digital Onboarding Form
  → HR Document Verification → Atomic Conversion to Employee ID (AE-EMP-YYYY-XXXX)
  → Employee Portal Account Creation & Activation Email
```

---

## 1. Technology Stack

- **Frontend (`client/`)**: React 18, Vite, React Router DOM, Tailwind CSS, Axios, Recharts, React Hook Form, Lucide React
- **Backend (`server/`)**: Node.js (ESM), Express.js, Mongoose (MongoDB Atlas), JWT Authentication, bcryptjs, Multer + optional Cloudinary storage, PDFKit (2-page Alpha Elevators Offer Letter PDFs), Nodemailer (SMTP + retries + delivery logs), `node-cron`, Helmet, Express Rate Limit, Zod validation

---

## 2. Project Structure

```
HRMS/
├── client/                    # React + Vite + Tailwind Frontend
│   ├── src/
│   │   ├── assets/            # Alpha Elevators brand logos (dark & light variants)
│   │   ├── components/        # Reusable UI primitives & CandidateFormModal
│   │   ├── context/           # AuthContext, ToastContext
│   │   ├── layouts/           # Shared PortalLayout (sidebar, topbar, live notifications)
│   │   ├── pages/
│   │   │   ├── auth/          # Portal Selector, HR/Employee/Agency Logins, Password Reset
│   │   │   ├── hr/            # 14 HR Admin modules (Dashboard, Kanban, Offers, Onboarding, etc.)
│   │   │   ├── employee/      # Employee Dashboard, Refer Candidate, My Referrals, My Profile
│   │   │   ├── agency/        # Agency Dashboard, Submit Candidate, Candidates, Interviews, Reports
│   │   │   ├── public/        # Token-Gated Candidate Onboarding Form & Employee Activation
│   │   │   └── common/        # Notification History Center
│   │   ├── routes/            # Role-based ProtectedRoute guards
│   │   ├── services/          # Axios client + authenticated PDF URL helpers
│   │   └── utils/             # Formatters, pipeline constants, badge palettes
│   ├── .env.example
│   └── package.json
├── server/                    # Node.js + Express + MongoDB Backend
│   ├── assets/                # Official logo & watermark PNGs for Offer PDFs
│   ├── src/
│   │   ├── config/            # env.js, db.js, constants.js, seed.js
│   │   ├── controllers/       # 12 domain controllers with strict RBAC & ownership checks
│   │   ├── jobs/              # node-cron scheduler (2-day reminders + email retry queue)
│   │   ├── middleware/        # JWT authentication, role authorization, error handler
│   │   ├── models/            # All 15 MongoDB Mongoose models with indexes
│   │   ├── routes/            # Modular Express REST API routers
│   │   ├── services/          # PDFKit Offer generator, Nodemailer, Storage, Reminders, Audit
│   │   ├── utils/             # Atomic Counter ID generator & helpers
│   │   └── validators/        # Zod request schemas
│   ├── .env.example
│   └── package.json
├── API_DOCS.md                # Full REST API Reference
└── README.md
```

---

## 3. Database Setup (MongoDB Atlas)

1. Create or use an existing MongoDB Atlas cluster.
2. Allow network access (IP whitelist) for your local machine / production server.
3. Configure `server/.env` based on `server/.env.example`:
   ```env
   PORT=5050
   MONGODB_URI=mongodb+srv://<username>:<password>@<cluster>.mongodb.net/alpha_elevators_hrms?retryWrites=true&w=majority
   JWT_SECRET=<strong-64-char-random-secret>
   CLIENT_URL=http://localhost:5173
   ```
4. Seed initial company settings (official RANALPHA ELEVATORS PRIVATE LIMITED details, templates, departments) and initial portal accounts:
   ```bash
   cd server
   npm run seed
   ```
   > `seed.js` is idempotent — running it again skips existing data safely.

---

## 4. Running Locally

### Backend API
```bash
cd server
npm install
npm run dev       # or npm start
```
Backend runs at `http://localhost:5050` (API base: `http://localhost:5050/api`).

### Frontend App
```bash
cd client
npm install
npm run dev
```
Frontend runs at `http://localhost:5173`.

---

## 5. Three Dedicated Login Portals & Default Seed Credentials

| Portal | URL | Default Email | Default Password |
|---|---|---|---|
| **HR Administration Portal** | `/login/hr` | `hr@alphaelevators.in` | `AlphaHR@2026` |
| **Employee Portal** | `/login/employee` | `employee@alphaelevators.in` | `AlphaEmp@2026` |
| **Recruitment Agency Portal** | `/login/agency` | `agency@abcrecruitment.in` | `AlphaAgency@2026` |

> Portal role isolation is enforced by the backend — attempting to sign into `/login/hr` with an Employee or Agency account returns HTTP `403 Forbidden`. Change default passwords immediately in production!

---

## 6. SMTP Email & Cloud Storage Configuration

- **SMTP Email (`server/.env`)**: Set `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM_EMAIL`. When left blank in development, emails are logged cleanly in the `EmailLog` collection with status `Simulated` so all workflows continue without failure. Temporary SMTP errors are automatically retried by the background cron job and can also be retried manually from **HR → Email & Audit Logs**.
- **File Storage (`server/.env`)**: Set `STORAGE_PROVIDER=local` (stores in `server/uploads/`) or `STORAGE_PROVIDER=cloudinary` with `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, and `CLOUDINARY_API_SECRET`.

---

## 7. Production Deployment Guide

### Backend (Render / Railway / VPS)
1. Deploy the `server/` directory.
2. Set Start Command: `npm start`.
3. Add all environment variables from `server/.env.example` (set `NODE_ENV=production`, strong `JWT_SECRET`, production `CLIENT_URL`, `MONGODB_URI`, SMTP, and `STORAGE_PROVIDER=cloudinary` for persistent uploads on ephemeral hosts).

### Frontend (Vercel / Netlify / Nginx)
1. Deploy the `client/` directory.
2. Set Build Command: `npm run build`, Output Directory: `dist`.
3. Set `VITE_API_URL=https://<your-backend-domain>/api`.
4. Configure SPA fallback rewrite (`/* -> /index.html`) so deep links like `/onboarding/:token` and `/activate-account/:token` resolve properly.
