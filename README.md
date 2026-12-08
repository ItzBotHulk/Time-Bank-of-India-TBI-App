# Time Bank of India (TBI) Prototype

> **Notice:** This repository contains the reference demonstration prototype for the **Time Bank of India (TBI)** initiative. All policy configurations, legal terms, and operational thresholds in this document and prototype are draft proposals **to be confirmed with TBI Trust**. Do not assume legal compliance or final organizational policy.

---

## 1. Quick Start & Setup Guide (Windows)

### 1.1 Prerequisites
- **Node.js**: `v20.x` or `v22.x` (LTS recommended)
- **Package Manager**: `npm` (bundled with Node.js)
- **Terminal**: Windows PowerShell or Command Prompt
- **Mobile Device Testing**: **Expo Go** app installed from Google Play Store or Apple App Store on your physical device, connected to the same Wi-Fi network as your laptop.
  > **Demo Setup Note (Expo Go Overlay)**: By default, Expo Go places a floating developer menu button in the top-right corner of the screen, which can overlap the top-right profile avatar. Before running a live demonstration on a physical device, drag the floating Expo button down to the lower edge, or shake the device and tap *Hide Developer Menu* in Expo Go settings so it does not obstruct the avatar.

---

### 1.2 Finding Your Laptop's IP & Configuring Mobile API URL
When testing on a physical phone via Expo Go, the phone cannot reach `http://localhost:4000`. It must connect to your laptop's local LAN IP address.

1. Open PowerShell and find your IPv4 address:
   ```powershell
   ipconfig
   ```
   Look for the active adapter (e.g., `Wireless LAN adapter Wi-Fi`):
   ```text
   IPv4 Address. . . . . . . . . . . : 192.168.1.3
   ```
2. Set the environment variable in `frontend/mobile/.env` (or copy from `.env.example`):
   ```env
   EXPO_PUBLIC_API_URL=http://192.168.1.3:4000
   ```
   *(Replace `192.168.1.3` with your actual laptop IP address. If testing purely inside an Android/iOS emulator on the same PC, `http://10.0.2.2:4000` or `http://localhost:4000` can be used).*

---

### 1.3 Running the Application

Open 3 separate PowerShell terminals in `d:\TBI\tbi-app`:

#### Terminal 1: Backend API (Port 4000)
```powershell
cd d:\TBI\tbi-app\backend
npm install
npm run dev
```
*Health check URL: `http://localhost:4000/health`*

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
| **DigiLocker Verification** | **Simulated** mock consent screen in TBI visual style with "Simulated: no connection to DigiLocker" ribbon; synthetic identity verification. | Official NeGD / Digital India Corporation DigiLocker Requester Organization integration with OAuth 2.0 and PKI XML verification. | Zero real Aadhaar or DigiLocker API calls; fully Expo Go compatible. |
| **ID Storage & Privacy** | **Temporary, in-memory** ephemeral store with synthetic sample files; strictly retains only the last 4 digits (`idLast4`). | Hardware-encrypted blob storage (S3/GCS with AES-256-GCM) with automated TTL deletion and DPDP Act audit logging. | Zero full ID numbers, PINs, OTPs, or document contents ever written to logs or storage. |
| **Quick PIN Authentication** | **Demo** 4-digit PIN hashed using Node/crypto `scrypt` with random cryptographic salt; 5-attempt / 15-minute lockout with live countdown. | Hardware-backed device binding (Secure Enclave / Android Keystore), biometric authentication (FaceID/Biometrics), rate limiting, and OTP reset fallback. | 4-digit PIN is weak for production; production architecture requirements documented (*TBI to confirm*). |
| **Pincode Geo Directory** | **Sample** offline directory mapping sample pincodes in Jaipur (302015, 302017, 302004, 302021) and Delhi (110017) to localities and operational units. | Integration with Department of Posts National Pincode Directory API and spatial GIS unit boundaries. | Instant locality resolution and automatic unit assignment during signup. |
| **Assisted Verification** | **Demo workflow** allowing members without smartphones or physical documents to request phone or in-person verification by local unit admin. | Coordinated field visits by Anganwadi workers, RWA trust desks, and accredited TBI community coordinators. | Ensures universal digital inclusion for non-tech-savvy elders. |
| **Certificate of Service** | **Sample, not official** demo certificate with synthetic certificate number (`TBI-CERT-2026-XXXX`), placeholder signatory `[Authorised signatory: to be added by TBI]`, and disclaimer line *"Sample certificate: not official until approved by TBI"*. | Digitally signed verifiable credential (PKI / W3C Verifiable Credential standard) issued by accredited TBI Trust trustees. | Minimum 10 hours eligibility marked *"TBI to confirm"*; offers Save as PDF and Share via `expo-print` and `expo-sharing`. |
| **Impact Card** | **Real calculation, sample data** derived strictly from volunteer's completed visits and credit ledger. Generates clean shareable card with TBI branding, first name, and aggregate metrics. | Verifiable digital badge on social profiles with dynamic QR verification link. | Never displays senior names, addresses, or sensitive locations; English and Hindi text rendering. |
| **Read Aloud (TTS)** | **Device voice engines** via `expo-speech` with speech rate toggle (Normal 1.0x, Slow 0.75x) and language-specific voice fallback. | Neural cloud TTS (e.g. Bhashini / Indian regional AI voices) with regional accents. | Strict security allowlist: NEVER reads visit codes, OTPs, PINs, PAN, Aadhaar, phone numbers, or addresses of other people. |
| **Thank-You Notes** | **Demo storage** in thread-safe in-memory store; limited strictly to 1 note per completed visit by the senior or approved family member; volunteer can hide notes from impact view. | Permanent encrypted gratitude journal with optional audio clips stored in cloud object storage. | Privacy by design: Admin sees only aggregate counts, never individual note text. |
| **Admin Impact Report** | **Sample data** for Jaipur and Delhi units with period filtering (This Month, Last 3 Months, Custom Range) and single-source-of-truth parity with volunteer wallets and dashboard. | Multi-unit data warehouse (ClickHouse / Snowflake) with automated statutory audit reports. | Small counts (<5) masked as `"<5"` to prevent elder re-identification; zero heavy charting libraries; clean A4 browser print styling. |
| **Data Storage** | Thread-safe, deep-cloned in-memory data store with deterministic Jaipur seed data. | PostgreSQL database with ACID transactions, Row-Level Security, and Prisma/TypeORM. | Instant reset capability; restart clears ephemeral data. |
| **CSV Import** | Client-side PapaParse engine with real-time error validation and row feedback. | Asynchronous background worker (BullMQ/Redis) with audit trails and batch rollbacks. | Supports multi-row import with instant error highlighting. |
| **Data Source** | Sample Jaipur volunteer and senior citizen directory. | Verified resident database integrated with local community units and RWAs. | Privacy-preserving synthetic profiles. |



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

> [!WARNING]
> **Demo Backend & Auth Notice:** The backend API in this repository is a reference demonstration server. The mock authentication system (OTP, mock JWT tokens, and simulated PIN verification) is intended solely for local testing and presentation, and **is not secure for production use**. Real deployments must use production-grade auth providers, cryptographic session signing, rate limiters, and transport security.
>
> **DigiLocker Integration Notice:** The DigiLocker flow in this prototype is **purely simulated** for UX and workflow demonstration. No actual connections or API calls are made to DigiLocker or UIDAI. Real DigiLocker integration requires TBI Trust to formally register as a Requester Organization with the National e-Governance Division (NeGD) / Digital India Corporation, sign an MOU, and complete technical onboarding with production OAuth 2.0 credentials and HMAC-SHA256 signatures.

To transition from this demonstration prototype to a nationwide production deployment, the following components must be built:

1. **Official DigiLocker Onboarding (TODO)**: Formally onboard TBI Trust as an authorized Requester Organization through the official DigiLocker / NeGD onboarding process, integrate production DigiLocker API gateways, and handle cryptographic document verification.
2. **Relational Database**: Transition from the in-memory JavaScript store to PostgreSQL with strict foreign key constraints, connection pooling (PgBouncer), and automated point-in-time recovery.
3. **Authentication & RBAC**: Replace mock OTP with telecom-grade SMS OTP via CDAC / Karvy / ValueFirst, backed by JWT sessions and database-enforced Role-Based Access Control.
4. **DPDP Act 2023 Compliance**: Formal consent manager for senior data sharing, verifiable parent/guardian consent mechanisms, and automated data deletion workflows (*to be confirmed with TBI legal counsel*).
5. **TRAI DLT Registration**: Register TBI Trust as a Principal Entity under Telecom Regulatory Authority of India (TRAI) guidelines with approved SMS sender IDs and pre-registered message templates.
6. **Income Tax Section 80G Registration**: Obtain valid 80G approval from the Indian Income Tax Department and link automated Form 10BE filing for all donor receipts.
7. **Encrypted PAN Vault**: If PAN is collected for tax exemption, store it in an AES-256 encrypted database column with access restricted to authorized finance personnel.
8. **Production Speech Recognition**: Build an Expo Development Build integrating native microphone permissions and a Hindi/regional acoustic model (e.g., Bhashini API or OpenAI Whisper) with strict zero-audio-retention policies.
9. **Navigation Directions API**: Integrate Google Directions API or OpenRouteService via a rate-limited backend proxy for in-app turn-by-turn routing.
10. **Cloud Infrastructure**: Deploy backend services on containerized Kubernetes or AWS ECS with automated daily backups, SSL termination, and CloudWatch / Sentry monitoring.
11. **Offline Fallback for Non-Smartphone Seniors**: Implement an Interactive Voice Response (IVR) telephone gateway and physical community Anganwadi/RWA trust desks equipped with photo ID badges.

---

## 6. TBI Policy Decisions to Confirm

The following operational rules are currently implemented as prototype defaults and **must be reviewed and confirmed by TBI Trust leadership**:

1. **DigiLocker Auto-Verification**: Should verified DigiLocker credentials automatically grant active volunteer status, or is a secondary in-person unit admin review mandatory? *(Default in demo: Auto-verify ON — TBI to confirm)*.
2. **Senior Verification Gating**: Are unverified seniors permitted to post requests that remain marked "awaiting verification" and hidden from volunteers until verified? *(Default in demo: ON — TBI to confirm)*.
3. **Volunteer Verification Gating**: Is identity verification mandatory before a volunteer can accept any doorstep visit? *(Default in demo: ON with code VERIFICATION_REQUIRED — TBI to confirm)*.
4. **PIN Lockout & Security Thresholds**: Should incorrect PIN attempts lock the account after 5 tries for 15 minutes, or should an SMS OTP reset be triggered immediately? *(Default in demo: 5 attempts, 15 min lock — TBI to confirm)*.
5. **Quick PIN Security & Production Requirements**: A 4-digit PIN is weak on its own and inherently vulnerable to brute-force attacks if stored or transmitted insecurely. Production deployment strictly requires hardware-backed device binding (Secure Enclave / Android Keystore), cryptographic rate-limiting with exponential backoff, and a mandatory Phone OTP fallback when device binding changes or lockout triggers. *(TBI to confirm)*.
6. **Credit Expiry**: Do banked time credits expire after a certain number of months/years, or do they roll over indefinitely as social capital?
7. **Minimum Balance & Overdraft**: Are seniors allowed to request help if their credit balance is zero (negative balance allowance or social safety net)?
8. **Senior Credit Requirement**: Does a senior citizen need to *earn* time credits to receive help, or is elder assistance freely gifted by the community?
9. **Volunteer Vetting & Verification**: What background check level is mandatory before a volunteer can accept visits (Aadhaar e-KYC, police verification certificate, in-person unit admin interview)?
10. **Time Rounding**: Are volunteer visit hours rounded to the nearest 15 minutes, 30 minutes, or full hours when calculating ledger credits?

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
