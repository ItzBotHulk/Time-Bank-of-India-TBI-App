# Time Bank of India (TBI) Prototype

> **Notice:** This repository contains the reference demonstration prototype for the **Time Bank of India (TBI)** initiative. All policy configurations, legal terms, and operational thresholds in this document and prototype are draft proposals **to be confirmed with TBI Trust**. Do not assume legal compliance or final organizational policy.

---

## 1. Quick Start & Setup Guide (Windows)

### 1.1 Prerequisites
- **Node.js**: `v20.x` or `v22.x` (LTS recommended)
- **Package Manager**: `npm` (bundled with Node.js)
- **Terminal**: Windows PowerShell or Command Prompt
- **Mobile Device Testing**: **Expo Go** app installed from Google Play Store or Apple App Store on your physical device, connected to the same Wi-Fi network as your laptop.

---

### 1.2 Finding Your Laptop's IP & Configuring Mobile API URL
When testing on a physical phone via Expo Go, the phone cannot reach `http://localhost:3000`. It must connect to your laptop's local LAN IP address.

1. Open PowerShell and find your IPv4 address:
   ```powershell
   ipconfig
   ```
   Look for the active adapter (e.g., `Wireless LAN adapter Wi-Fi`):
   ```text
   IPv4 Address. . . . . . . . . . . : 192.168.1.15
   ```
2. Set the environment variable in `frontend/mobile/.env` (or copy from `.env.example`):
   ```env
   EXPO_PUBLIC_API_URL=http://192.168.1.15:3000
   ```
   *(Replace `192.168.1.15` with your actual laptop IP address. If testing purely inside an Android/iOS emulator on the same PC, `http://10.0.2.2:3000` or `http://localhost:3000` can be used).*

---

### 1.3 Running the Application

Open 3 separate PowerShell terminals in `d:\TBI\tbi-app`:

#### Terminal 1: Backend API (Port 3000)
```powershell
cd d:\TBI\tbi-app\backend
npm install
npm run dev
```
*Health check URL: `http://localhost:3000/health`*

#### Terminal 2: Mobile App (Expo Metro Bundler - Port 8081)
```powershell
cd d:\TBI\tbi-app\frontend\mobile
npm install
npm start
```
*Press `w` in terminal to preview in web browser, or scan the displayed QR code using the Expo Go camera on Android or iOS Camera app.*

#### Terminal 3: Admin Web Portal (Vite - Port 5173)
```powershell
cd d:\TBI\tbi-app\frontend\admin
npm install
npm run dev
```
*Open `http://localhost:5173` in your web browser.*

---

### 1.4 How to Reset Demo Data
The prototype runs on an in-memory data store with deterministic Jaipur seed data. You can reset the state back to the clean initial demo baseline at any time:
1. **From Tests**: The automated test suite calls `dataStore.reset()` before each scenario.
2. **From Admin Web Portal**: In the "Members" tab, click the **Reset to Sample** button to reload standard demo records.
3. **From Backend Process**: Restarting the backend server (`Ctrl + C` then `npm run dev` in Terminal 1) immediately restores initial in-memory seed records.

---

### 1.5 How to Run Verification Checks
Always run these checks to verify code health:

```powershell
# 1. Frontend Mobile Expo Doctor (Dependencies & SDK Health)
cd d:\TBI\tbi-app\frontend\mobile
npx expo-doctor

# 2. Frontend Mobile TypeScript Compilation
cd d:\TBI\tbi-app\frontend\mobile
npx tsc --noEmit

# 3. Frontend Mobile i18n Translation Key Parity
cd d:\TBI\tbi-app\frontend\mobile
npm run check-i18n

# 4. Admin Web TypeScript & Production Build
cd d:\TBI\tbi-app\frontend\admin
npm run build

# 5. Backend Unit, State Machine & E2E Test Suite
cd d:\TBI\tbi-app\backend
npm test
```

---

## 2. Real vs. Mocked Architecture Table

The prototype is engineered to deliver a realistic user experience in Expo Go without incurring cloud infrastructure bills or requiring third-party API credentials:

| Capability | Current Prototype (Mocked) | Production Target | Status / Notes |
| :--- | :--- | :--- | :--- |
| **Login & OTP** | Instant mock verification; any 10-digit number accepted; preset test OTP `123456` or `4817`. | CDAC / Indian telecom SMS gateway with DLT registration and rate-limiting. | Real UI flow, deterministic mock auth backend. |
| **Roles & Permissions** | Instant role switching in mobile UI (`volunteer`, `senior`, `family`, `unit_admin`). | Cryptographic JWT tokens with server-side role-based access control (RBAC). | Backend checks enforce role gating in controllers. |
| **SMS Delivery** | In-app notification cards and volatile state updates. No SMS sent. | TRAI-registered transactional SMS headers (e.g., `VM-TBIND`). | Avoids per-SMS messaging charges during evaluation. |
| **Push Notifications** | In-app notification inbox with read/unread tracking. | Apple Push Notification Service (APNs) and Firebase Cloud Messaging (FCM). | Expo push notification service ready for production configuration. |
| **Maps & Canvas** | Crisp SVG vector map canvas depicting Jaipur landmarks and straight-line mock route. | Google Maps SDK / Mapbox SDK native embedded tiles. | Avoids Google Maps billing and keeps full Expo Go compatibility. |
| **Route & ETA** | Mathematical calculation based on coordinate delta ($2.4\,\text{km} \to 12\,\text{min}$). | Google Directions API / Mapbox live traffic navigation engine. | Clearly badged in UI as *"Demo map (mock route)"*. |
| **Live Location** | Sample Jaipur coordinates. Optional "Use my real location" toggle strictly modifies local in-memory blue dot. | Continuous background geofencing service ($100\,\text{m}$ proximity trigger). | Coordinates are never logged, stored, or sent to server. |
| **Donations & 80G Receipt** | Instant mock transaction; generates official-styled Form 10BE tax exemption receipt. | Razorpay / Cashfree Indian payment gateway with automated Form 10BE filing. | 50% deduction calculated accurately under Indian IT Act. |
| **PAN Handling** | Masked with show/hide toggle; omitted from receipt; never logged or saved. | Encrypted PAN vault complying with Income Tax Department IT security guidelines. | Strict privacy: zero persistent storage or console logs. |
| **Voice Input** | Web Speech API in web browser; simulated conversational fallback in mobile. | Custom Hindi / English ASR (e.g. OpenAI Whisper or Bhashini ASR via dev build). | Zero audio stored; microphone permission prompt required. |
| **Data Storage** | Thread-safe, deep-cloned in-memory data store with deterministic Jaipur seed data. | PostgreSQL database with ACID transactions, Row-Level Security, and Prisma/TypeORM. | Instant reset capability; restart clears ephemeral data. |
| **CSV Import** | Client-side PapaParse engine with real-time error validation and row feedback. | Asynchronous background worker (BullMQ/Redis) with audit trails and batch rollbacks. | Supports multi-row import with instant error highlighting. |
| **Data Source** | Sample Jaipur volunteer and senior citizen directory. | Verified resident database integrated with local community units and RWAs. | Privacy-preserving synthetic profiles. |

---

## 3. 3-Minute Live Demo Script

Follow this script to demonstrate the complete Time Bank of India visit cycle in 3 minutes.

### ⏱️ Minute 0:00 – 0:30: Senior Creates a Help Request
- **Screen**: Senior Simple Home (`SeniorSimpleHomeScreen.tsx`)
- **Action**: Tap **"Request Volunteer Help"** (or use the voice mic button). Select **"Company / साथ बिताएँ"**, date **"Tomorrow, 10:00 AM"**, add note: *"Chai and poetry discussion"*. Tap Submit.
- **What to say**:
  > *"We begin in Senior Simple Mode, designed specifically for Indian seniors with 42pt high-contrast text, Hindi support, and simplified layouts. Asha Devi needs companionship for an hour tomorrow. Notice how easily she can post a request without confusing forms."*

### ⏱️ Minute 0:30 – 1:00: Volunteer Discovers & Accepts Request
- **Screen**: Volunteer Home (`VolunteerHomeScreen.tsx` / `NearbyRequestsScreen.tsx`)
- **Action**: Switch role to **Volunteer** (Riya Sharma). Browse nearby open requests. Notice the card displays *"2.4 km • Malviya Nagar"* without exposing the senior's house number. Tap **"Accept Request"**.
- **What to say**:
  > *"Now switching to volunteer Riya Sharma. Under DPDP Act privacy guidelines, Asha Devi's exact door number and phone number remain completely hidden until a verified volunteer commits to helping. Riya taps Accept—notice the immediate button lock that prevents double acceptance."*

### ⏱️ Minute 1:00 – 1:45: Transit, Map & Arrival
- **Screen**: Map Screen (`MapScreen.tsx`)
- **Action**: Show the vector map with straight-line route from Civil Lines to Bapu Nagar. Tap **"Open in Google Maps"** (demonstrates native deep linking without API keys). Tap **"I've arrived"**.
- **What to say**:
  > *"The map displays the route and ETA. Volunteers can tap 'Open in Google Maps' to get turn-by-turn directions using their phone's native GPS app with zero API billing costs. Upon reaching Asha Devi's house, Riya taps 'I've arrived', which transitions the visit state and dispatches the doorstep security code."*

### ⏱️ Minute 1:45 – 2:15: Doorstep Visit Reference Code & OTP Verification
- **Screen**: Arrival Screen (`ArrivalScreen.tsx`) & Senior Simple Home
- **Action**:
  1. Volunteer enters visit code `TBI-4821`.
  2. Switch to Senior screen: Asha Devi sees large digits `4817` with safety text: *"Share this only with the volunteer at your door"*.
  3. Volunteer enters `4817`. App vibrates with haptic feedback; visit status turns green: **In Progress**.
- **What to say**:
  > *"For mutual senior safety, two checks occur at the door. First, the volunteer verifies the visit code TBI-4821. Second, Asha Devi reads the 4-digit code 4817 directly from her screen. Notice that volunteers cannot see this code—it is delivered only to the senior and consenting family members. As soon as Riya enters 4817, the visit officially begins."*

### ⏱️ Minute 2:15 – 2:40: Active Visit, Drift-Free Timer & Check-Out
- **Screen**: Active Visit Screen (`VisitScreen.tsx`)
- **Action**: Point out the live running timer. Show the Emergency SOS button (which unlocks only during an active visit). Tap **"Complete Visit"**, select 5-star rating, enter note: *"Wonderful conversation"*, and confirm check-out.
- **What to say**:
  > *"During the visit, an elapsed timer counts up from the exact check-in timestamp. If the volunteer closes the app or restarts their phone, the timer never loses a second. The emergency SOS button is also live. Upon finishing, Riya taps Complete Visit, rates the interaction, and checks out."*

### ⏱️ Minute 2:40 – 3:00: Time Credit Wallet & Unit Admin Sync
- **Screen**: Wallet Screen (`WalletScreen.tsx`) & Admin Web (`http://localhost:5173`)
- **Action**: Show Riya's wallet balance incremented by **+1 Hour** (from 12 to 13 hours). Switch to the Admin Web Portal to show `hoursServed` incremented in 1:1 agreement.
- **What to say**:
  > *"Instantly, 1 Time Credit is deposited atomically into Riya's wallet. She can bank these credits for her own future care or gift them to elderly relatives. Over on the Unit Admin dashboard, the total hours served has incremented in exact 1:1 sync. That is the complete cycle of trust in Time Bank of India."*

---

## 4. Visit Flow State Machine & Security Architecture

### 4.1 State Machine Transition Rules
```mermaid
stateDiagram-v2
    [*] --> pending : Help request submitted
    pending --> accepted : Volunteer taps Accept
    accepted --> on_the_way : Volunteer begins transit
    accepted --> cancelled : Cancelled before transit
    on_the_way --> arrived : Volunteer taps I've Arrived
    on_the_way --> cancelled : Cancelled during transit
    arrived --> in_progress : Visit Code + Doorstep OTP verified
    arrived --> cancelled : Cancelled at doorstep
    in_progress --> completed : Volunteer checks out
    cancelled --> [*] : Request restored to pending; Senior notified
    completed --> [*] : Atomic credit award to volunteer wallet
```

- **Strict Pre-Visit Cancellation Boundary**: Cancellation is permitted **only** in `accepted`, `on_the_way`, and `arrived` states. Once OTP verification succeeds and the visit enters `in_progress`, cancellation is permanently locked out to prevent ghosting or safety compromises.
- **Single-Use OTP**: Check-in codes expire in 15 minutes and lock out after 3 incorrect attempts. Resending generates a fresh code and clears previous attempt counters.

### 4.2 Location Privacy Strategy
- **Coarse Aggregation**: Before a request is accepted, volunteers see only coarse distance (`2.4 km`) and general locality (`Malviya Nagar`). Exact street addresses and latitude/longitude coordinates are never exposed in community feeds.
- **Zero Coordinate Storage**: When the optional *"Use my real location"* toggle is enabled, GPS coordinates stay in ephemeral React component memory to place the blue user pin. They are never transmitted over the network, written to logs, or persisted in databases.

### 4.3 Google Maps Store Release Architecture
- **Current Zero-Cost Approach**: The prototype launches native turn-by-turn navigation via standard OS deep links (`Linking.openURL('https://www.google.com/maps/dir/?api=1&destination=...')`). This requires **no Google Maps API key**, **no billing account**, and incurs **$0.00 infrastructure cost**.
- **Store Release Strategy**: When publishing native apps to the Play Store or App Store, Google Maps API keys must **never be checked into the source repository**. Keys must be injected via secure CI/CD build secrets (`app.config.js` via EAS Secrets) with strict package name and SHA-1 certificate fingerprint restrictions in the Google Cloud Console.

---

## 5. Production Readiness & Known Limitations

To transition from this demonstration prototype to a nationwide production deployment, the following components must be built:

1. **Relational Database**: Transition from the in-memory JavaScript store to PostgreSQL with strict foreign key constraints, connection pooling (PgBouncer), and automated point-in-time recovery.
2. **Authentication & RBAC**: Replace mock OTP with telecom-grade SMS OTP via CDAC / Karvy / ValueFirst, backed by JWT sessions and database-enforced Role-Based Access Control.
3. **DPDP Act 2023 Compliance**: Formal consent manager for senior data sharing, verifiable parent/guardian consent mechanisms, and automated data deletion workflows (*to be confirmed with TBI legal counsel*).
4. **TRAI DLT Registration**: Register TBI Trust as a Principal Entity under Telecom Regulatory Authority of India (TRAI) guidelines with approved SMS sender IDs and pre-registered message templates.
5. **Income Tax Section 80G Registration**: Obtain valid 80G approval from the Indian Income Tax Department and link automated Form 10BE filing for all donor receipts.
6. **Encrypted PAN Vault**: If PAN is collected for tax exemption, store it in an AES-256 encrypted database column with access restricted to authorized finance personnel.
7. **Production Speech Recognition**: Build an Expo Development Build integrating native microphone permissions and a Hindi/regional acoustic model (e.g., Bhashini API or OpenAI Whisper) with strict zero-audio-retention policies.
8. **Navigation Directions API**: Integrate Google Directions API or OpenRouteService via a rate-limited backend proxy for in-app turn-by-turn routing.
9. **Cloud Infrastructure**: Deploy backend services on containerized Kubernetes or AWS ECS with automated daily backups, SSL termination, and CloudWatch / Sentry monitoring.
10. **Offline Fallback for Non-Smartphone Seniors**: Implement an Interactive Voice Response (IVR) telephone gateway and physical community Anganwadi/RWA trust desks equipped with photo ID badges.

---

## 6. TBI Policy Decisions to Confirm

The following operational rules are currently implemented as prototype defaults and **must be reviewed and confirmed by TBI Trust leadership**:

1. **Credit Expiry**: Do banked time credits expire after a certain number of months/years, or do they roll over indefinitely as social capital?
2. **Minimum Balance & Overdraft**: Are seniors allowed to request help if their credit balance is zero (negative balance allowance or social safety net)?
3. **Senior Credit Requirement**: Does a senior citizen need to *earn* time credits to receive help, or is elder assistance freely gifted by the community?
4. **Volunteer Vetting & Verification**: What background check level is mandatory before a volunteer can accept visits (Aadhaar e-KYC, police verification certificate, in-person unit admin interview)?
5. **Time Rounding**: Are volunteer visit hours rounded to the nearest 15 minutes, 30 minutes, or full hours when calculating ledger credits?

---

## 7. Documentation Index (`docs/`)

Comprehensive technical and policy specifications are located in the [`docs/`](./docs) directory:

| Document | Purpose |
| :--- | :--- |
| [**`requirements.md`**](./docs/requirements.md) | Functional requirements, personas, and acceptance criteria. *(To be confirmed with TBI)* |
| [**`architecture.md`**](./docs/architecture.md) | Technical architecture, data models, state machines, and security tiers. |
| [**`api.md`**](./docs/api.md) | Complete OpenAPI/REST specification of all backend endpoints. |
| [**`user-guide-hi.md`**](./docs/user-guide-hi.md) | सचित्र उपयोगकर्ता मार्गदर्शिका (Hindi User Guide for Seniors and Volunteers). |
| [**`tutorial-videos.md`**](./docs/tutorial-videos.md) | Script outlines for three 60-second onboarding video guides. |
| [**`privacy-policy.md`**](./docs/privacy-policy.md) | Privacy policy & DPDP Act consent framework. *(Legal review needed)* |
| [**`safety-policy.md`**](./docs/safety-policy.md) | Code of conduct, doorstep security, and emergency escalation. *(TBI to decide)* |
| [**`store-checklist.md`**](./docs/store-checklist.md) | Play Store & App Store compliance checklist and Apple nonprofit fee waiver guide. |
| [**`PROGRESS_NOTES.md`**](./docs/PROGRESS_NOTES.md) | Chronological development log, Stage 8A–9F audit history, and verification notes. |

---

*Time Bank of India Prototype • Built for India's Senior Citizens • Open Source Architecture*
