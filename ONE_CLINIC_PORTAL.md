# One Clinic — Portal Overview

This document describes the **One Clinic** hospital and clinic management portal as implemented in this codebase: who uses it, how journeys flow end to end, and which capabilities exist in the admin area, the doctor area, and the public booking experience.

---

## 1. Purpose and positioning

**One Clinic** is a multi-role web application for:

- **Patients and visitors** — discover services, book paid appointments (with online payment), request **free consultations**, or submit **package** interest, without signing in.
- **Administrators** — run day-to-day operations: patients, doctors, services, bookings, reschedules, payments analytics, calendar, WhatsApp automation, and prescriptions.
- **Doctors** — see their schedule, manage bookings, view patients, and work with prescriptions tied to their practice.

The public site root (`/`) redirects straight to the **appointment** experience (`/appointment`), so the primary entry for guests is booking and lead capture.

---

## 2. Technology stack (high level)

- **Framework:** Next.js (App Router), React, TypeScript  
- **Data:** Supabase (REST), dedicated schema for booking/clinical data  
- **Auth:** Account-based login with JWT stored client-side; session cleanup on logout  
- **Payments:** Razorpay (order creation, checkout, verification, persistence)  
- **Video:** Zoom meeting creation and related mail helpers  
- **Messaging:** WhatsApp via WAHA-style session (QR, status, reminders, credential delivery)  
- **Email:** Nodemailer (e.g. password reset / operational mail)  
- **UI:** Tailwind CSS, Radix-based components, charts (Recharts), animations (Framer Motion)  
- **Other:** PDF generation for prescriptions (`pdf-lib`), phone input, image cropping for profile photos, optional geo-based currency hint

---

## 3. Roles and authentication

### 3.1 Roles

- **`admin`** — full access to `/admin/*` after login.  
- **`doctor`** — access to `/doctor/*` after login; the app also **does not hard-block doctors from admin URLs** (routing is shared; operational policy should be enforced by credentials and process).

### 3.2 How login works

- Users sign in at `/login` with email and password.  
- Successful login returns user payload including `role`, optional `doctor_id`, optional doctor profile (name, specialization, profile photo), and a **token**.  
- Client stores `user`, `doctor_id`, and `auth_token` in **localStorage** for subsequent API calls and UI state.  
- **Logout** calls the API and clears stored credentials, then sends the user to `/login`.

### 3.3 Public (unauthenticated) routes

These are reachable without login:

- `/appointment` (and paths under it if any)  
- `/login`, `/forgot-password`  
- `/` (immediately redirects to `/appointment`)

### 3.4 Password recovery

- **Forgot password** flow uses email lookup and **OTP**-style verification (`/api/auth/forgot-password`, `/api/auth/verify-otp`, `/api/auth/reset-password`).  
- Email delivery is wired through the project’s mail helper.

---

## 4. Public patient and visitor flows (`/appointment`)

The booking page is a **wizard** with two dimensions:

1. **Flow (high-level path)**  
   - `initial` — marketing-style landing with three entry cards.  
   - `services` — full paid (or free-consultation) booking path.  
   - `packages` — package interest / inquiry form.  
   - `free_consultation` — dedicated free consultation capture.

2. **Service booking steps** (`serviceStep`)  
   For the main services path:  
   `service` → `doctor` → `calendar` → `time` → `form` → `summary` → `success`  

   Free-consultation mode can **skip the time step** in favor of choosing a doctor after calendar selection, depending on configuration in the UI.

### 4.1 Entry: initial screen

From the home card grid, users choose:

| Path | What it does |
|------|----------------|
| **Services** | Starts the full booking wizard for clinical services. |
| **Packages** | Opens a package inquiry flow (contact details and interest submission). |
| **Free consultation** | Captures lead details for a complimentary consultation request. |

### 4.2 Paid service booking (detailed step flow)

1. **Choose service**  
   - Services load from the backend; users can search/filter.  
   - Pricing can reflect **INR** or **USD**; the app can infer display currency using **`/api/location/currency`** (India vs outside, with safe default to INR).

2. **Choose doctor**  
   - Doctors show specialization, status, assigned services, and fees.  
   - Profile photos are supported in the data model.

3. **Pick date**  
   - Month navigation and calendar selection.

4. **Pick time**  
   - Available slots come from **`/api/booking/available-slots`** (doctor + date + service), respecting doctor timings.

5. **Patient details form**  
   - Name, phone, optional email, and other fields as required by the UI.  
   - Phone normalization and validation align with backend expectations.

6. **Summary**  
   - Review selections, fees, and any service fee line items.  
   - For paid flows, copy explains that **payment runs through Razorpay**.

7. **Payment (Razorpay)**  
   - Client loads Razorpay checkout script.  
   - Server creates an order (`/api/payment/create-order`).  
   - On success, payment is verified (`/api/payment/verify`) and persisted (`/api/payment/save`).  
   - Then **`/api/booking/create`** finalizes the booking.

8. **Success**  
   - Confirmation UI with booking reference and next steps as designed.

### 4.3 Checkout funnel analytics

- A stable **client session id** is kept for the visit.  
- The UI logs discrete stages to **`/api/checkout-funnel/log`** (including when checkout opens, and **sendBeacon** on unload) so **Payments → funnel** views can show where users drop off.

### 4.4 Free consultation (visitor)

- Submitted to **`/api/free-appointment/create`**.  
- When converting to a real booking, the backend can enforce rules so only eligible leads book as “free consultation” (e.g. matching phone in lead records).

### 4.5 Package inquiry

- Package path collects visitor details and submits an inquiry (separate from paid checkout).  
- Used for sales/nursing coordination rather than instant payment.

---

## 5. What happens when a booking is created (system behavior)

The booking API orchestrates several concerns:

- **Customer resolution** — match or create patient records using phone-centric matching helpers.  
- **Doctor validity** — ensure the doctor is bookable (not soft-deleted / inactive per rules).  
- **Free consultation guards** — validate against free-appointment lead data when applicable.  
- **Zoom** — create or attach meeting details where configured.  
- **WhatsApp** — optional notifications via configured WAHA session (e.g. confirmations).  
- **Email** — optional Zoom-related mail through dedicated helpers.

Bookings carry **status**, **payment status**, **references**, and can store **meeting links** for virtual visits.

---

## 6. Admin portal (`/admin`)

Admin layout: sidebar navigation, header, and scrollable main content. **Unauthenticated users are redirected to `/login`.**

### 6.1 Global header search

- **`/api/search`** — typeahead across **patients (customers)**, **doctors**, and **bookings** (minimum query length enforced).  
- Helps staff jump to entities quickly.

### 6.2 Dashboard (`/admin`)

- Aggregates **customers**, **doctors**, and **bookings**.  
- KPI-style metrics: e.g. appointments today, completed today, totals and trends.  
- **Charts:** area/bar/pie visualizations for volumes and distributions.  
- **Activity timeline** derived from bookings and **reschedule logs** (created, rescheduled, completed, cancelled).  
- **Date range filter** for analytics.  
- Shortcuts into deeper views (e.g. today’s appointments).

### 6.3 Patients (`/admin/customers`)

- List and manage **customer** records (CRUD via APIs).  
- Detail view per customer **`/admin/customers/[id]`** for full profile and related actions.

### 6.4 Bookings hub — reschedules & operations (`/admin/reschedules`)

Labeled **“Bookings”** in the sidebar; this is the **operational command center**:

- Tabs and tools for **appointment cards**, **reschedule dialogs**, and **audit-style log tables**.  
- Surfaces **reschedule requests** from patients (pending new date/time, reasons).  
- Staff can **approve** or apply reschedules through **`/api/booking/reschedule`** and related endpoints.  
- **No-show** insights via Zoom participation data (**`/api/zoom/no-shows`**) with breakdown (patient/doctor/both) where available.  
- Links out to **video**, **calendar**, **prescriptions**, and patient context.

### 6.5 Bookings table (`/admin/bookings`)

- A dedicated **shared bookings table** with filters:  
  - Date range (`from` / `to` query params)  
  - **Status** filter  
  - “Today” style deep links from the dashboard  
- **Mode: admin** — cross-doctor view of all bookings.

### 6.6 Payments (`/admin/payments`)

- **PaymentsOverview** component:  
  - **Bookings tab** — payment status per booking (no raw amount emphasis in the page copy; status-focused).  
  - **Funnel tab** — checkout funnel stages with **presets** (e.g. abandoned checkout, order stuck, left before confirm, email captured but no booking).  
- Backed by **`/api/payments/overview`** and checkout funnel storage.

### 6.7 Calendar (`/admin/calendar`)

- **`BookingCalendar`** in **admin mode**: all doctors’ appointments by day in a unified calendar.

### 6.8 Doctors (`/admin/doctors`)

- Directory of doctors; add/edit flows.  
- **Per-doctor detail** **`/admin/doctors/[id]`** — profile, specialization, status, **profile photo** (upload API + crop UI), **signature** upload for prescriptions, WhatsApp credential send helper.  
- **Schedule** **`/admin/doctors/[id]/schedule`** — maintain weekly timings pushed through **`/api/doctor/addorupdatedoctortiming`**.

### 6.9 Services master (`/admin/services`)

- CRUD for **services** (name, pricing hooks, linkage to doctors’ service fees on the public side).  
- Uses **`/api/service/addorupdate`**, delete endpoints, and listing APIs.

### 6.10 WhatsApp (`/admin/whatsapp`)

- Server loads **sanitized** WhatsApp config for the client.  
- **WAHA session** lifecycle: status, QR, start/restart.  
- Used for **session-based messaging** and automation (e.g. reminders **`/api/whatsapp/reminders`**, sending doctor credentials **`/api/doctor/send-credentials-whatsapp`**).

### 6.11 Free appointments (`/admin/free-appointments`)

- Lists **free consultation leads** from **`/api/free-appointment/getall`**.  
- Search and pagination.  
- Staff can open a **book appointment modal** to convert a lead into a real booking and update lead status via **`/api/free-appointment/update-status`**.

### 6.12 Prescriptions (`/admin/prescriptions`)

- **List** all prescriptions or filter by **`customerId`** query param.  
- **Create/edit** through **`AdminPrescriptionForm`** with optional **`bookingId`** / **`customerId`** prefills from query string.  
- **Delete** via **`/api/prescription/[id]`**.  
- **Preview** and **public link** patterns exist for sharing PDFs securely (**`/api/prescription/public/[id]`**, preview route).

### 6.13 Zoom user provisioning (API-backed)

- Endpoints under **`/api/zoom/users/*`** — ensure Zoom users exist, check existence, resend invitations, etc.  
- Supports operational onboarding of clinicians for video visits.

---

## 7. Doctor portal (`/doctor`)

Doctor layout mirrors admin: sidebar, header, authenticated shell.

### 7.1 Dashboard (`/doctor`)

- Scoped to **logged-in doctor** via **`getDoctorId()`**.  
- Loads **bookings** ordered by appointment, **patient count**, **prescription count**.  
- **Today’s** appointments and **upcoming** list with **meeting links**, **reschedule request** badges, and **prescription** indicators.  
- Tabs for **reschedule** attention and quick actions using shared **DoctorAppointmentCard** patterns.

### 7.2 Bookings (`/doctor/bookings`)

- Doctor-scoped booking list and management (shared table component in **doctor** mode).

### 7.3 Calendar (`/doctor/calendar`)

- **`BookingCalendar`** in **doctor mode** — only that doctor’s schedule.

### 7.4 Patients (`/doctor/patients`)

- List of patients associated with the doctor (**`/api/doctor/getallpatientbydrID`**).  
- **Patient detail** **`/doctor/patients/[id]`** for individual records.

### 7.5 Prescriptions (`/doctor/prescriptions`)

- List prescriptions for the signed-in doctor; optional **`customerId`** filter.  
- **PrescriptionForm** for create/edit; files stored with **PDF URL** references.

### 7.6 Visit history (`/doctor/history`)

- Presents a **visit history** style table in the UI.  
- **Note:** In the current codebase this page is largely backed by **static demo rows** rather than live API data—useful for layout review until wired to real endpoints.

### 7.7 Sidebar vs. extra routes

- Primary navigation shows **Dashboard, Bookings, Calendar, Patients**.  
- **Prescriptions** and **History** exist as routes but are not all shown in the compact sidebar list—staff may rely on bookmarks or future nav updates.

---

## 8. Reschedule and cancellation (cross-cutting)

- **Patient-initiated reschedule request:** **`/api/booking/request-reschedule`**.  
- **Staff/doctor approval or direct reschedule:** **`/api/booking/reschedule`**.  
- **History:** **`/api/booking/reschedule-logs`**.  
- **Cancellation:** **`/api/booking/cancel`**.  

Statuses such as **“reschedule requested”**, **“rescheduled”**, **“completed”**, **“cancelled”** drive badges, filters, and dashboard activity.

---

## 9. Account administration (API-level)

- **`/api/account/*`** — create accounts, list, update status, delete, test DB connectivity.  
- Used for **staff/doctor user lifecycle** (often alongside `create:admin` script in `package.json` for bootstrapping).

---

## 10. Developer and test-only pages

The repository includes routes such as **`/test-account`** and **`/test-payment`** for **connectivity and integration checks**. These are not part of the production patient journey; restrict or remove them in hardened deployments.

---

## 11. Security and operations notes

- **Secrets** live in environment variables (Supabase keys, Razorpay, Zoom, WAHA, SMTP).  
- **Public prescription links** should be treated as **capability URLs**—protect IDs and monitor access patterns.  
- **Client-side JWT in localStorage** is convenient but XSS-sensitive; follow standard hardening (CSP, dependency hygiene, minimal third-party scripts).  
- **Service role** keys must only run on the server (forgot-password flow uses service role for OTP persistence).

---

## 12. Summary feature checklist

| Area | Features |
|------|-----------|
| **Public** | Multi-path booking (services, packages, free consult); INR/USD display; slot search; Razorpay; funnel telemetry; geo currency hint |
| **Admin** | Dashboard analytics; patients; doctors + schedule + photo + signature; services; bookings/reschedules; calendar; payments + funnel; WhatsApp session; free leads; prescriptions; search; Zoom user helpers |
| **Doctor** | Scoped dashboard, bookings, calendar, patients, prescriptions; meeting links; reschedule visibility |
| **Integrations** | Supabase, Razorpay, Zoom, WhatsApp (WAHA), email, PDF |

---

*This document reflects the application structure and behavior found in the repository. Product names in the running app (metadata, logos, support emails) may still point at legacy branding until updated in code and assets.*
