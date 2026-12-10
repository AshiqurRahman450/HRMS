# ALPHA ELEVATORS HRMS — REST API Documentation

Base URL: `http://localhost:5050/api`  
Authentication: `Authorization: Bearer <JWT_TOKEN>` (except public login, password reset, activation, branding, and secure-token onboarding endpoints).

---

## 1. Authentication & Accounts (`/api/auth`)

| Method | Endpoint | Access | Description |
|---|---|---|---|
| `POST` | `/auth/login` | Public | Portal-aware login (`{ email, password, portal: 'hr'|'employee'|'agency' }`). Enforces strict portal matching. |
| `GET` | `/auth/me` | Authenticated | Returns current user with populated Employee or Agency profile. |
| `PUT` | `/auth/profile` | Authenticated | Update own name & phone. |
| `PUT` | `/auth/change-password` | Authenticated | Change own password (`currentPassword`, `newPassword`). |
| `POST` | `/auth/forgot-password` | Public | Generates 1-hour reset token and emails reset link. |
| `POST` | `/auth/reset-password/:token` | Public | Resets password using valid token. |
| `GET` | `/auth/activate/:token` | Public | Verifies newly converted employee activation link. |
| `POST` | `/auth/activate/:token` | Public | Sets employee password and activates Employee Portal login. |

---

## 2. Candidates & Pipeline (`/api/candidates`)

| Method | Endpoint | Access | Description |
|---|---|---|---|
| `GET` | `/candidates` | HR, Agency (own only), Employee (own referrals only) | Paginated candidate listing with `search`, `stage`, `source`, `department`, `duplicatesOnly`. Confidential salary/remarks stripped for agencies unless permitted. |
| `POST` | `/candidates` | HR, Agency, Employee | Multipart form (`resume` optional). Auto-tags source. Prevents duplicate email/mobile (`409`). Does **not** assign Candidate ID yet. |
| `GET` | `/candidates/:id` | HR, Owner Agency, Owner Employee | Full 360 candidate bundle (history, interviews, offers, onboarding, reminders). |
| `PUT` | `/candidates/:id` | HR | Edit candidate details & upload/replace resume. |
| `PATCH` | `/candidates/:id/stage` | HR | Advances stage, writes `CandidateStageHistory`. Moving `New Application` → `Screening` atomically generates unique `AE-CAN-YYYY-XXXX` once. Triggers Agency/Employee notifications. |
| `PATCH` | `/candidates/:id/resolve-duplicate` | HR | Resolves flagged duplicate (`Merged`, `Approved Separate`, `Dismissed`). |

---

## 3. Interviews (`/api/interviews`)

| Method | Endpoint | Access | Description |
|---|---|---|---|
| `GET` | `/interviews` | HR, Agency (own candidates), Employee (own referrals) | List interviews with filters (`result`, `upcomingOnly`, `candidateId`). Respects `shareFeedbackWithAgency`. |
| `POST` | `/interviews` | HR | Schedule interview round (requires Candidate ID), advances stage, emails candidate invitation if enabled, notifies agency/referrer. |
| `PUT` | `/interviews/:id` | HR | Update ratings (Technical, Communication, Overall), result (`Selected`, `Rejected`, `On Hold`, `Next Round`), remarks, or reschedule (triggers rescheduling email). |

---

## 4. Offer Letters & PDF Generation (`/api/offers`)

| Method | Endpoint | Access | Description |
|---|---|---|---|
| `GET` | `/offers` | HR, Agency (sanitized unless permitted) | List offer letters & delivery statuses. |
| `POST` | `/offers` | HR | Creates draft Offer Letter with atomic `AE:HRD:OL:YYYY:XXXX` number and generates 2-page Alpha Elevators PDF. Does **not** email until approved. |
| `PUT` | `/offers/:id` | HR | Updates offer terms & regenerates versioned PDF. |
| `POST` | `/offers/:id/approve-send` | HR | Explicit HR approval: emails `"Job Offer – Alpha Elevators"` with PDF attachment, triggers automated Agency selection notification, schedules 2-day joining reminder. |
| `POST` | `/offers/:id/acceptance` | HR | Records candidate acceptance/decline, moves candidate to `Joining Pending`, sends acknowledgement email, schedules 2-day joining reminder. |
| `GET` | `/offers/:id/pdf` | HR, Permitted Agency | Streams generated 2-page PDF (`?download=true` for attachment). |

---

## 5. Two-Day Joining Reminders (`/api/reminders`)

| Method | Endpoint | Access | Description |
|---|---|---|---|
| `GET` | `/reminders` | HR | Lists all scheduled/sent/actioned reminders plus `Joining Pending` alerts. |
| `POST` | `/reminders/check-now` | HR | Manually triggers the 2-day joining reminder scanner. |
| `POST` | `/reminders/:id/action` | HR | Applies HR action: `Confirm Joining`, `Joining Not Confirmed`, `Candidate Requested Postponement`, `Candidate Not Joining`, `Reschedule Joining Date`. |

---

## 6. Digital Onboarding & Employee ID Conversion (`/api/onboarding`)

| Method | Endpoint | Access | Description |
|---|---|---|---|
| `GET` | `/onboarding` | HR | Lists all candidate onboarding records & document verification status. |
| `POST` | `/onboarding/initiate` | HR | Generates time-limited secure onboarding token link & emails candidate. |
| `GET` | `/onboarding/public/:token` | Public (Token) | Loads candidate onboarding form, employment summary, and required documents. |
| `PUT` | `/onboarding/public/:token` | Public (Token) | Saves draft or submits completed onboarding form (`submit: true`). |
| `POST` | `/onboarding/public/:token/documents/:docType` | Public (Token) | Uploads document file (`document` multipart field). |
| `PATCH` | `/onboarding/:id/documents/:docId/verify` | HR | Marks uploaded document `Verified` or `Rejected` (with reason). |
| `POST` | `/onboarding/:id/approve-convert` | HR | Verifies candidate joined + form submitted + all required docs verified → atomically generates `AE-EMP-YYYY-XXXX`, retains `AE-CAN-YYYY-XXXX`, creates `Employee` & `User`, emails activation link, updates stage to `Onboarding Completed`. |

---

## 7. Employees, Agencies, Referrals, Dashboards, Notifications & Settings

- `GET /employees` (HR), `POST /employees` (HR), `GET /employees/:id` (HR), `PUT /employees/:id` (HR), `GET /employees/me` (Employee)
- `GET /agencies` (HR), `POST /agencies` (HR), `PUT /agencies/:id` (HR), `GET /agencies/me` (Agency)
- `GET /referrals` (HR / Employee own), `PATCH /referrals/:id/reward` (HR)
- `GET /dashboards/hr` (HR), `GET /dashboards/employee` (Employee), `GET /dashboards/agency` (Agency), `GET /dashboards/reports?format=csv` (HR / Agency)
- `GET /notifications`, `PATCH /notifications/:id/read`, `PATCH /notifications/read-all`
- `GET /settings/public/branding` (Public), `GET /settings` (HR), `PUT /settings` (HR), `POST /settings/logo` (HR), `GET /settings/email-logs` (HR), `POST /settings/email-logs/:id/retry` (HR), `GET /settings/audit-logs` (HR)
