# Time Bank of India (TBI) Prototype Documentation

**Document Version:** 1.2.0  
**Application:** Time Bank of India (TBI) Mobile & Admin Platform  
**Target Flow:** Volunteer Arrival & OTP Verification Sequence  
**Last Updated:** October 2026  

---

## 1. Project Overview

The **Time Bank of India (TBI)** is a community mutual-aid platform built to support India's aging population through reciprocity and social connection. Rooted in the global concept of "time banking," TBI replaces monetary currency with time credits: **one hour of service volunteered equals one time credit earned**.

### Core Value Proposition
- **Elder Care Support:** Senior citizens and their families can request assistance for daily essentials—companionship, digital literacy (smartphone help, pension apps), medical accompaniment, and grocery errands.
- **Time Banking Ledger:** Volunteers bank time credits in an immutable digital passbook. These credits can be redeemed later for personal care or transferred/gifted to parents and family members.
- **Safety & Trust by Design:** Features role-based verification, strict OTP-based handshakes at visit arrival, emergency SOS mechanisms, and compliance with India’s Digital Personal Data Protection (DPDP) Act.

### System Architecture
The prototype is built as a three-tier system:
1. **Mobile Application (`tbi-app/frontend/mobile`):** Cross-platform React Native / Expo application targeting Android, iOS, and Web. Supports distinct experiences for **Volunteers**, **Senior Citizens**, and **Family Members**.
2. **Admin Portal (`tbi-app/frontend/admin`):** React + Vite dashboard tailored for Unit and Trust Admins to review safety alerts, verify volunteer KYC, monitor hours served, and manage credit allocations.
3. **Backend Service (`tbi-app/backend`):** Node.js + Express TypeScript service managing visit state machines, check-in OTP validation, atomic credit transactions, and role-based access control (RBAC).

---

## 2. Updated Volunteer Journey

The volunteer visit execution flow implements a strict, sequential 5-step journey:

```mermaid
flowchart LR
    A[Volunteer Dashboard] --> B[On the Way]
    B --> C[I've Arrived]
    C --> D[Enter OTP]
    D --> E[Visit in Progress]
```

### Step-by-Step Flow:
1. **Volunteer Dashboard:**
   - The volunteer logs into their account (e.g., *Priya Sharma*).
   - Under **Today's Active Visit**, an accepted visit is displayed with an `accepted` status badge and an **“On the Way”** primary button.
2. **On the Way (`accepted` → `on_the_way`):**
   - The volunteer taps the visit card or the **“On the Way”** button to open the visit route details (`MapScreen`).
   - Tapping **“On the Way”** invokes `handleStartRoute`, communicating with the backend (`POST /visits/:id/start-route`) and updating local state to `on_the_way`.
   - The primary action immediately transitions to **“I've Arrived”**.
3. **I've Arrived (`on_the_way` → `arrived`):**
   - When reaching the senior's premises, the volunteer taps **“I've Arrived”**.
   - `handleArrive` triggers `POST /visits/:id/arrive`, shifting the visit status to `arrived`.
   - The application automatically opens the arrival verification screen (`ArrivalScreen`).
4. **Enter OTP (`arrived` → validation):**
   - Screen displays the heading **“Verify Your Arrival”** with clear guidance: *"Enter the 4-digit check-in OTP provided by the senior citizen."*
   - Accessible 4-digit input interface with auto-focus and backspace handling.
   - **Validation Rules:**
     - *Incomplete OTP:* Displays error if fewer than 4 digits are entered.
     - *Invalid OTP:* Compares with the active visit OTP generated for the senior. Mismatches trigger a clear error banner and prompt retry.
     - *Security Locks:* Enforces rate-limiting and prevents brute-force attempts.
5. **Visit in Progress (`arrived` → `in_progress`):**
   - Upon successful verification, visit status shifts to `in_progress` with an exact check-in timestamp.
   - Application navigates to `VisitScreen` displaying:
     - Senior citizen profile (*Asha Devi*), address, and scheduled tasks.
     - Active elapsed time counter (restart-resilient).
     - Role-based actions: **“Check Out and Save Hours”** is visible only to the volunteer.

---

## 3. Screen Documentation

| Screen Component | File Path | Role & Responsibilities | Navigation In / Out |
| :--- | :--- | :--- | :--- |
| **`VolunteerHomeScreen`** | `tbi-app/frontend/mobile/src/components/screens/VolunteerHomeScreen.tsx` | Main volunteer dashboard. Displays wallet balance summary, available requests, and the upcoming visit card with dynamic badges (`accepted`, `on_the_way`, `arrived`, `in_progress`). | **In:** Initial volunteer tab.<br>**Out:** Tapping card opens `MapScreen`. |
| **`MapScreen`** | `tbi-app/frontend/mobile/src/components/screens/MapScreen.tsx` | Route navigation screen. Displays route map, senior's address, call shortcut, and sequential action buttons (**“On the Way”** → **“I've Arrived”**). | **In:** From `VolunteerHomeScreen`.<br>**Out:** Back to Home or forward to `ArrivalScreen`. |
| **`ArrivalScreen`** | `tbi-app/frontend/mobile/src/components/screens/ArrivalScreen.tsx` | OTP verification screen. Title: **“Verify Your Arrival”**. Accessible 4-box OTP input, validation error messages, demo autofill helper, and **“Verify OTP & Start Visit”** button. | **In:** From `MapScreen` on arrival.<br>**Out:** On success, transitions to `VisitScreen`. |
| **`VisitScreen`** | `tbi-app/frontend/mobile/src/components/screens/VisitScreen.tsx` | Active visit monitoring screen. Features real-time elapsed timer, emergency call trigger, task checklist, and role-guarded checkout modal. | **In:** After OTP verification.<br>**Out:** Check-out navigates to `WalletScreen` or Home. |
| **`SeniorHomeScreen`** | `tbi-app/frontend/mobile/src/components/screens/SeniorHomeScreen.tsx` | Senior citizen dashboard. Displays active helper card and reveals the 4-digit check-in OTP for the senior to read out upon volunteer arrival. | **In:** Senior citizen login.<br>**Out:** Service request modal or profile. |
| **`WalletScreen`** | `tbi-app/frontend/mobile/src/components/screens/WalletScreen.tsx` | Time-credit wallet. Shows banked hours, transaction history ledger, and options to gift hours to parents or family. | **In:** Bottom navigation tab or post-checkout. |

---

## 4. Functions and Handlers

### Mobile Frontend (`tbi-app/frontend/mobile`)

#### 1. `MapScreen.tsx`
- **`handleStartRoute()`**:
  - *Location:* [MapScreen.tsx](file:///d:/TBI/tbi-app/frontend/mobile/src/components/screens/MapScreen.tsx)
  - *Purpose:* Calls `visitFlowService.startRoute(visitId, visit)`. Updates visit state from `accepted` to `on_the_way`, updating the UI action button from "On the Way" to "I've Arrived".
- **`handleArrive()`**:
  - *Location:* [MapScreen.tsx](file:///d:/TBI/tbi-app/frontend/mobile/src/components/screens/MapScreen.tsx)
  - *Purpose:* Calls `visitFlowService.arrive(visitId, visit)`. Transitions visit to `arrived` and invokes `onArrived(updatedVisit)`, triggering navigation to `ArrivalScreen`.

#### 2. `ArrivalScreen.tsx`
- **`handleVerifyOtp()`**:
  - *Location:* [ArrivalScreen.tsx](file:///d:/TBI/tbi-app/frontend/mobile/src/components/screens/ArrivalScreen.tsx)
  - *Purpose:* Checks that all 4 digits are present. If incomplete, sets `errorMessage("Please enter all 4 digits of the OTP")`. Calls `visitFlowService.verifyOtp(visitId, otpCode, role, visit)`. On success, invokes `onVerified(updatedVisit)`.
- **`handleOtpChange(index, value)`**:
  - *Location:* [ArrivalScreen.tsx](file:///d:/TBI/tbi-app/frontend/mobile/src/components/screens/ArrivalScreen.tsx)
  - *Purpose:* Handles single-digit text inputs, automatic forward focus movement, and backspace handling.

#### 3. `VisitScreen.tsx`
- **`handleConfirmCheckout()`**:
  - *Location:* [VisitScreen.tsx](file:///d:/TBI/tbi-app/frontend/mobile/src/components/screens/VisitScreen.tsx)
  - *Purpose:* Role-gated check-out handler. Only volunteers can invoke this function to complete the visit, calculate elapsed hours, trigger backend checkout, and credit the wallet.
- **`handleCancelVisit()` & `handleReportVisit()`**:
  - *Location:* [VisitScreen.tsx](file:///d:/TBI/tbi-app/frontend/mobile/src/components/screens/VisitScreen.tsx)
  - *Purpose:* Exposed to Senior Citizens and Family Members to safely cancel an unstarted visit with confirmation or submit a safety report.

#### 4. `visitFlowService.ts`
- **`startRoute(visitId, localVisit)`**: Sends `POST /visits/:id/start-route` or updates `localMockStore`.
- **`arrive(visitId, localVisit)`**: Sends `POST /visits/:id/arrive` or updates `localMockStore`.
- **`verifyOtp(visitId, code, role, localVisit)`**: Sends `POST /visits/:id/verify-otp`. Verifies code, marks `status: 'in_progress'`, and sets `checkInTime`.

### Backend Controller (`tbi-app/backend/src/controllers/visitFlowController.ts`)
- **`startRoute(req, res)`**: Validates `volunteer` / admin role, verifies visit is in `accepted` status, transitions visit to `on_the_way`.
- **`arrive(req, res)`**: Validates visit is in `on_the_way` status, transitions visit to `arrived`, ensures visit check-in OTP is generated.
- **`verifyOtp(req, res)`**: Enforces rate limiting on failed attempts, matches submitted OTP against stored hash/code, sets `in_progress` status and `checkInTime`.
- **`checkout(req, res)`**: Enforces `volunteer` role check (rejects senior/family roles with `403 Forbidden`), atomically computes credit hours, and appends to the credit ledger.

---

## 5. Feature Documentation

### Authentication & Role-Based Access Control (RBAC)
- **Roles:** `volunteer`, `senior_citizen`, `family_member`, `unit_admin`, `trust_admin`.
- Mobile users select or authenticate into their designated persona. Backend middleware (`requireRole(...)`) protects endpoints:
  - `POST /visits/:id/checkout` is strictly limited to volunteers.
  - `GET /visits/:id/otp` is accessible only by the senior citizen and consented family members—volunteers receive `403 Forbidden` if attempting to fetch the OTP via API.

### Service Requests & Matching
- Seniors create requests specifying category (companionship, tech help, healthcare escort), time slot, and location.
- Volunteers browse nearby requests and accept assignments matching their schedule and skills.

### Check-In OTP Verification
- Generated dynamically per visit.
- 4-digit numerical code valid for the arrival window.
- Single-use: once verified, cannot be reused.
- Automatically locked after repeated failed attempts to safeguard the senior citizen.

### Atomic Check-Out & Credit Ledger
- When the volunteer completes the visit, the backend calculates duration.
- Credit award rule: 1 hour = 1 time credit.
- Atomic execution: Updates visit status to `completed`, updates request to `completed`, and records positive entry in `credit_ledger`.

### Emergency & Safety
- Persistent SOS button on active visit screens.
- Pre-configured emergency contacts for local police, family members, and TBI trust safety desk.

---

## 6. Folder Structure

```
d:/TBI/
├── docs/                                # Project documentation
│   └── TBI_Prototype_Documentation.md  # Complete system & flow reference
├── tbi-app/
│   ├── backend/                         # Express.js TypeScript Backend
│   │   ├── src/
│   │   │   ├── controllers/
│   │   │   │   ├── visitFlowController.ts # Visit status transitions & OTP
│   │   │   │   ├── authController.ts      # Authentication & OTP login
│   │   │   │   └── creditController.ts    # Wallet & credit ledger
│   │   │   ├── routes/index.ts            # API route definitions
│   │   │   └── services/                  # Business logic services
│   │   └── tests/
│   │       ├── visitFlow.test.ts          # State machine & RBAC tests
│   │       ├── creditLedger.test.ts       # Wallet balance & atomic checkout
│   │       └── fullE2EFlow.test.ts        # 10-stage end-to-end integration
│   │
│   ├── frontend/
│   │   ├── mobile/                      # React Native / Expo Mobile App
│   │   │   ├── src/
│   │   │   │   ├── app/index.tsx        # Root router & screen navigator
│   │   │   │   ├── components/
│   │   │   │   │   ├── screens/
│   │   │   │   │   │   ├── VolunteerHomeScreen.tsx # Volunteer dashboard
│   │   │   │   │   │   ├── MapScreen.tsx           # Route & arrival controls
│   │   │   │   │   │   ├── ArrivalScreen.tsx       # "Verify Your Arrival" OTP
│   │   │   │   │   │   ├── VisitScreen.tsx         # Active timer & checkout
│   │   │   │   │   │   ├── SeniorHomeScreen.tsx    # Senior dashboard & OTP
│   │   │   │   │   │   └── WalletScreen.tsx        # Time credit wallet
│   │   │   │   │   └── Button.tsx, Card.tsx, etc.
│   │   │   │   └── services/
│   │   │   │       ├── visitFlowService.ts         # Flow orchestration service
│   │   │   │       ├── localMockStore.ts           # Client mock state store
│   │   │   │       └── tbiApi.ts                   # Axios API client
│   │   │
│   │   └── admin/                       # React / Vite Admin Portal
│   │       ├── src/
│   │       │   ├── App.tsx              # Admin dashboard layout
│   │       │   └── pages/               # Analytics, safety, KYC review
│   │       └── vite.config.ts
```

---

## 7. API and Backend Integration

| Method | Endpoint | Authorized Roles | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/visits/:id/start-route` | `volunteer`, `unit_admin`, `trust_admin` | Moves visit status from `accepted` to `on_the_way`. |
| `POST` | `/visits/:id/arrive` | `volunteer`, `unit_admin`, `trust_admin` | Moves visit status from `on_the_way` to `arrived`. Generates check-in OTP. |
| `GET` | `/visits/:id/otp` | `senior_citizen`, `family_member` | Retrieves active 4-digit check-in code. Returns `403` to volunteers. |
| `POST` | `/visits/:id/verify-otp` | `volunteer`, `unit_admin`, `trust_admin` | Validates submitted 4-digit OTP. On match, sets status to `in_progress`. |
| `POST` | `/visits/:id/checkout` | `volunteer` only | Completes active visit, records duration, and credits volunteer wallet. |
| `POST` | `/visits/:id/cancel` | All authorized roles | Cancels visit prior to `in_progress`. |
| `GET` | `/credits` | Authenticated users | Retrieves balance and ledger transaction history. |
| `GET` | `/admin/summary` | `unit_admin`, `trust_admin` | Aggregates system metrics (volunteers active, hours served, open alerts). |

---

## 8. State and Status Transitions

The lifecycle of a Time Bank visit is governed by a finite state machine:

| From State | Allowed Action / Trigger | Role Allowed | To State | Side Effects |
| :--- | :--- | :--- | :--- | :--- |
| `pending` | Accept Request | Volunteer | `accepted` | Assigns volunteer; reveals approximate location. |
| `accepted` | Taps **“On the Way”** | Volunteer | `on_the_way` | Unlocks precise address; alerts senior. |
| `on_the_way` | Taps **“I've Arrived”** | Volunteer | `arrived` | Generates 4-digit OTP for senior; prompts volunteer verification screen. |
| `arrived` | Enters valid 4-digit OTP | Volunteer | `in_progress` | Sets `checkInTime`; starts active visit timer; locks OTP. |
| `in_progress` | Taps **“Check Out and Save Hours”** | Volunteer | `completed` | Records elapsed time; deposits hours into credit ledger. |
| `accepted` / `on_the_way` / `arrived` | Taps **“Cancel Visit”** | Senior / Volunteer | `cancelled` | Reverts request to pool or archives visit. |

---

## 9. Configuration Requirements

The following environment variables are required across the workspace. **Never commit secret values to version control.**

### Backend (`tbi-app/backend/.env`)
- `PORT`: HTTP port for Express server (Default: `3000`).
- `NODE_ENV`: Runtime environment (`development`, `test`, `production`).
- `MOCK_MODE`: Flag enabling in-memory mock repositories (`true` / `false`).
- `JWT_SECRET`: Secret key used for signing session tokens.
- `DATABASE_URL`: Connection URI for PostgreSQL database (when running in production).

### Mobile App (`tbi-app/frontend/mobile/.env`)
- `EXPO_PUBLIC_API_URL`: Backend base URL (e.g. `http://localhost:3000`).
- `EXPO_PUBLIC_MOCK_MODE`: Enables offline/mock store mode when backend is unreachable.

### Admin Portal (`tbi-app/frontend/admin/.env`)
- `VITE_API_URL`: Backend base URL for admin REST requests (e.g. `http://localhost:3000`).

---

## 10. Testing Instructions

### 1. Running Automated Tests
```powershell
# Run backend Jest test suites (visit flow, state machine, atomic ledger)
cd d:\TBI\tbi-app\backend
npm test

# Run mobile TypeScript type checks
cd d:\TBI\tbi-app\frontend\mobile
npx tsc --noEmit

# Run admin production build test
cd d:\TBI\tbi-app\frontend\admin
npm run build
```

### 2. Manual Verification of Volunteer Flow
1. Ensure the development servers are running:
   - Backend on `http://localhost:3000`
   - Mobile app on `http://localhost:8081`
2. Open `http://localhost:8081` in your browser.
3. Switch role to **Volunteer (Priya Sharma)**.
4. On the **Volunteer Home** dashboard, locate the card for **Asha Devi** (*Reading & Technology Assistance*).
5. Verify button shows **“On the Way”**. Click it to open the route map.
6. On the map screen, tap **“On the Way”**. The button changes to **“I've Arrived”**.
7. Tap **“I've Arrived”**. Notice immediate navigation to the screen titled **“Verify Your Arrival”**.
8. **Test Incomplete OTP:** Tap **“Verify OTP & Start Visit”** with empty boxes. Verify the validation notice: *"Please enter all 4 digits of the OTP"*.
9. **Test Invalid OTP:** Type `1234` and submit. Verify error banner: *"Invalid OTP. Please ask Asha Devi for the 4-digit code shown on her app."*
10. **Test Valid OTP:** Enter code `4817` (or click *Autofill Code*). Tap **“Verify OTP & Start Visit”**.
11. Confirm immediate navigation to **Visit in Progress** with live timer, senior details, and the volunteer-only **“Check Out and Save Hours”** button.

---

## 11. Change Summary

| File | Change Description |
| :--- | :--- |
| `tbi-app/frontend/mobile/src/components/screens/ArrivalScreen.tsx` | Updated screen heading to **“Verify Your Arrival”**, improved accessible OTP input state handling, added strict incomplete OTP validation, and standardized error and success alerts. |
| `tbi-app/frontend/mobile/src/components/screens/MapScreen.tsx` | Added sequential status tracking (`accepted` → `on_the_way` → `arrived`). Updated primary button to display **“On the Way”** and subsequently **“I've Arrived”**, triggering `startRoute` and `arrive` handlers. |
| `tbi-app/frontend/mobile/src/components/screens/VolunteerHomeScreen.tsx` | Updated upcoming visit card action button to dynamically reflect status: `accepted` ("On the Way"), `on_the_way` ("I've Arrived"), `arrived` ("Enter OTP"), and `in_progress` ("View Visit"). |
| `tbi-app/frontend/mobile/src/services/visitFlowService.ts` | Added `startRoute` service method to sync route start status to backend or local mock store. Updated arrival and OTP verification logic. |
| `tbi-app/frontend/mobile/src/services/localMockStore.ts` | Initialized default visit with `status: 'accepted'` to allow testing the full sequence from start to finish. Maintained synchronized visit state transitions. |
| `tbi-app/frontend/mobile/src/services/tbiApi.ts` | Added `startRoute(visitId, volunteerId)` client API endpoint. |
| `tbi-app/backend/src/controllers/visitFlowController.ts` | Added `startRoute` endpoint handler with role authorization and state transition validation. |
| `tbi-app/backend/src/routes/index.ts` | Registered `POST /visits/:id/start-route` with `requireRole(['volunteer', 'unit_admin', 'trust_admin'])`. |
| `tbi-app/backend/tests/visitFlow.test.ts` | Added test case validating `POST /visits/:id/start-route` transition from `accepted` to `on_the_way`. |
| `docs/TBI_Prototype_Documentation.md` | Created comprehensive documentation covering architecture, journeys, screens, functions, APIs, and testing procedures. |

---

## 12. Known Limitations

1. **Simulated Geolocation:** Route directions and ETAs on `MapScreen` use pre-computed polyline mock coordinates rather than real-time GPS hardware telemetry.
2. **SMS Gateway Simulation:** In production, the 4-digit check-in OTP would be dispatched via SMS/WhatsApp gateway (e.g., Twilio / Gupshup). In this prototype, it is generated in-memory and viewable on the senior citizen's screen or via the demo autofill button.
3. **In-Memory Mock Persistence:** When running without PostgreSQL, state transitions are retained in memory (`localMockStore`). Hard refreshing the Expo web page resets mock visits to their initial seeds.
