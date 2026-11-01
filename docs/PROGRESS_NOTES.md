# Time Bank of India (TBI) - Stage 8C Architecture & Progress Notes

## 1. Overview
Stage 8C completes the volunteer visit lifecycle for the Time Bank of India (TBI) prototype:
1. Privacy-masked nearby request discovery.
2. Visit acceptance and simulated Jaipur map navigation.
3. Destination arrival, visit reference code check, and doorstep OTP verification.
4. Senior Simple Mode OTP display and family DPDP consent gating.
5. Restart-resilient elapsed visit timer and conditional in-visit SOS trigger.
6. Check-out with atomic credit ledger updates and 1:1 unit admin dashboard synchronization.

---

## 2. Visit State Machine

### 2.1 State Transition Diagram
```mermaid
stateDiagram-v2
    [*] --> pending : Senior or Family creates request
    pending --> accepted : Volunteer taps Accept
    accepted --> on_the_way : Volunteer begins transit
    accepted --> cancelled : Volunteer cancels (pre-visit)
    on_the_way --> arrived : Volunteer arrives at destination
    on_the_way --> cancelled : Volunteer cancels (in-transit)
    arrived --> in_progress : Visit Code verified + OTP verified
    arrived --> cancelled : Volunteer cancels (at door)
    in_progress --> completed : Volunteer checks out
    cancelled --> [*] : Request reverts to pending; Senior notified
    completed --> [*] : Atomic credit award to volunteer wallet
```

### 2.2 State Definitions & Transitions
| State | Trigger / Action | Allowed Next States | System Effects & Business Rules |
| :--- | :--- | :--- | :--- |
| **`pending`** | Help request submitted by senior or family | `accepted` | Coarse neighborhood & approximate distance visible to nearby volunteers. Exact address and coordinates masked. |
| **`accepted`** | Volunteer commits to request via `visitFlowService.accept` | `on_the_way`, `arrived`, `cancelled` | Exact address and contact details revealed. Visit reference code (`TBI-4821`) attached. Double-taps prevented in UI. |
| **`on_the_way`** | Volunteer starts journey via `visitFlowService.startTransit` | `arrived`, `cancelled` | Live transit status indicated to senior and family. Navigation view active. |
| **`arrived`** | Volunteer reaches doorstep via `POST /visits/:id/arrive` | `in_progress`, `cancelled` | Address confirmed. OTP generated with 15-minute validity and 3-attempt lockout. OTP displayed to senior in Simple Mode. |
| **`in_progress`** | Volunteer submits valid reference code and OTP via `POST /visits/:id/verify-otp` | `completed` | Exact `checkInAt` timestamp recorded. Drift-free timer begins. **SOS emergency trigger unlocks**. **Cancellation is permanently locked out**. |
| **`completed`** | Volunteer checks out via `POST /visits/:id/checkout` | Terminal | `checkOutAt` timestamp recorded. Atomic ledger entry generated (`earned`). Volunteer wallet credited and unit admin dashboard updated in 1:1 sync. |
| **`cancelled`** | Volunteer cancels via `POST /visits/:id/cancel` | Terminal | Permitted **strictly before `in_progress`**. Visit marked `cancelled`. Parent request restored to `pending`. Senior dispatched mock notification. |

### 2.3 Transition Guards & Security Rules
- **No Skipping**: A visit cannot transition directly from `accepted` to `in_progress` without arrival and OTP verification.
- **No Reversals**: A visit in `in_progress` or `completed` cannot be reverted to earlier states.
- **Strict Cancellation Boundary**: Cancellation is disallowed once the state reaches `in_progress`. Any cancellation before `in_progress` requires an audit reason and releases the request back to the community pool.

---

## 3. Arrival and Doorstep OTP Flow

```
[Volunteer Device]                 [TBI Backend / Store]                [Senior / Family Device]
        |                                    |                                    |
  1. Arrives at Door                         |                                    |
        |--- POST /visits/:id/arrive ------->|                                    |
        |                                    |-- Generates 4-digit OTP (4817) --->|
        |                                    |   (15 min expiry, 3 max attempts)  |
        |                                    |                                    |-- Senior sees code in Simple Mode
        |                                    |                                    |   (42pt digits, safety instructions)
        |                                    |                                    |-- Family sees code ONLY if senior
        |                                    |                                    |   has granted DPDP consent
  2. Confirms Address &                      |                                    |
     Enters Visit Code ("TBI-4821")          |                                    |
        |                                    |                                    |
  3. Senior verbally shares OTP              |                                    |
     Volunteer enters 4 digits               |                                    |
        |--- POST /visits/:id/verify-otp --->|                                    |
        |<-- Success (200 OK) ---------------|                                    |
        |                                    |                                    |
  4. Haptic Confirmation                     |                                    |
     Timer starts (checkInAt)                |                                    |
     SOS Button activates                    |                                    |
```

### 3.1 Step-by-Step Flow
1. **Destination Address Confirmation**:
   - The volunteer verifies the physical door number (`14-B, Doctors Colony, Bapu Nagar, Jaipur`) against their arrival screen.
2. **Visit Reference Code Validation**:
   - Prevents wrong-household errors. The volunteer enters the reference code assigned to this visit (`TBI-4821`). The app normalizes input (trims whitespace, case-insensitive) and validates against the active visit record before allowing OTP entry.
3. **Senior Doorstep Security OTP**:
   - Designed for senior safety: *"Share this only with the volunteer at your door."*
   - Displayed in **Senior Simple Mode** using high-contrast, large-format $42\,\text{pt}$ typography cards (`#1B365D` text on `#F3F4F6` rounded tiles).
   - Displayed to faraway family members strictly if the senior has active consent enabled under the Digital Personal Data Protection (DPDP) Act 2023. If consent is revoked, family members receive a clear privacy shield explanation.
   - Volunteers cannot view the senior's OTP via the UI or the backend API (backend enforces role-based authorization; `GET /visits/:id/otp` rejects the `volunteer` role with `403 Forbidden`).
4. **Volunteer 4-Digit Entry**:
   - Rendered with 4 large digit boxes ($\ge 56\,\text{dp}$ touch target per box), auto-advance on typing, backspace auto-rewind, and full clipboard paste support.
5. **Safeguards & Edge Cases**:
   - **Expiration Window**: 15-minute countdown displayed dynamically. Expired OTP returns a clear error.
   - **Lockout Mechanism**: Maximum 3 incorrect attempts. Exceeding 3 attempts disables input and displays a lockout warning.
   - **Resend Invalidation**: Tapping "Resend Code" immediately invalidates the prior code, resets failed attempts, and triggers a new code.
   - **Network/Offline Handling**: Network disconnect displays a clear offline indicator banner rather than silently failing.
6. **Verification & Haptic Transition**:
   - Successful verification triggers a haptic confirmation (`Haptics.notificationAsync`), transitions state to `in_progress`, stores the exact `checkInAt` start timestamp, launches the drift-free visit timer, and reveals the emergency SOS button.

---

## 4. What is Mocked in this Flow
Per Standing Rules, all external hardware and telecom interfaces are simulated in mock mode:

| Feature | Mock Implementation | Production Requirement | Clear UI Label Applied |
| :--- | :--- | :--- | :--- |
| **Route** | Simulated SVG straight-line vector route on mobile canvas between fixed Jaipur sample coordinates (Civil Lines: `26.9050, 75.7875` $\to$ Bapu Nagar: `26.8920, 75.8050`). | Turn-by-turn routing via OpenRouteService, Mapbox Navigation, or Google Directions API. | `"Demo map (mock route)"` / `"डेमो मैप (मॉक रूट)"` |
| **ETA** | Deterministic mathematical calculation from coordinate delta at average urban speed ($2.4\,\text{km} \to 12\,\text{min}$). | Dynamic live-traffic ETA engine (e.g. Google Distance Matrix API). | `"12 min (mock)"` / `"12 मिनट (मॉक)"` |
| **Location** | Fixed sample coordinates for senior and volunteer. Optional live GPS toggle uses `expo-location` strictly for rendering the blue dot in volatile local component state. Never logged, never persisted, never transmitted. | Backend geofencing service verifying volunteer is within $100\,\text{m}$ of senior residence upon arrival. | Transparency notice: *"Location is used only during an active visit."* |
| **OTP Delivery** | Deterministic in-memory code generation (`4817`) delivered locally via state store to senior screen and authorized family screen. No telecom carrier or SMS provider invoked. | Telecom-grade transactional SMS via CDAC / DLT-registered gateway or automated IVR outbound call. | `"Demo OTP (mock)"` / `"डेमो ओटीपी (मॉक)"` |

---

## 5. Google Maps API Key and Billing Needs for Store Release

### 5.1 Why Keys are Kept Out of the Repo
- **Security & Secret Hygiene**: Hardcoding API keys into source repositories causes severe credential leaks and violates zero-secret repository principles.
- **Zero-Cost External Linking**: The current implementation uses mobile OS deep links:
  ```typescript
  Linking.openURL('https://www.google.com/maps/dir/?api=1&destination=26.8920,75.8050');
  ```
  This opens the user's native Google Maps or Apple Maps application. It requires **no API key**, **no billing account**, and incurs **$0.00 cost**, keeping the app fully functional in Expo Go.

### 5.2 Store Release Architecture (If Embedded Native Maps Are Required)
If an embedded interactive native map view (`react-native-maps`) is built for Google Play Store and Apple App Store production releases, the following setup is required:

1. **Google Cloud Platform (GCP) Project & Billing**:
   - Create a dedicated GCP project (e.g. `tbi-mobile-production`).
   - Enable billing with a registered organizational credit card.
   - Google provides a **$200 recurring monthly credit** for Google Maps Platform.
   - Pricing benchmark:
     - *Maps SDK for Android / iOS*: **Free and unlimited** for native mobile dynamic map loads under current Google pricing models.
     - *Directions API / Places API*: ~$5.00 to $7.00 per 1,000 requests after the $200 free monthly credit is consumed (~28,500 requests/month free).

2. **Key Security & Restriction Standards (Mandatory)**:
   - **Environment Variable Isolation**: Never commit keys to Git. Inject keys during cloud builds using EAS Secrets (`eas secret:create --name GOOGLE_MAPS_API_KEY`) or `.env` files added to `.gitignore`.
   - **Application Fingerprint Restrictions**:
     - *Android*: Restrict key exclusively to the app's package name (`org.timebankofindia.app`) and the SHA-1 signing certificate fingerprint from Google Play Console / release keystore.
     - *iOS*: Restrict key exclusively to the iOS Bundle Identifier (`org.timebankofindia.app`).
   - **API Restrictions**: In the GCP Console, restrict the key so it can call **only** "Maps SDK for Android" and "Maps SDK for iOS". Even if decompiled from an APK, an attacker cannot use the key for billable Places or Geocoding web APIs.
   - **Budget Alerts & Quota Caps**: Set strict GCP billing alerts (e.g., $10 notification threshold) and set maximum daily request limits to prevent unexpected billing spikes.

---

## 6. Location Privacy Approach (DPDP Act 2023 & Progressive Disclosure)

```
[Nearby Browse Stage]             [Acceptance Stage]                [Active Visit Stage]             [Completion]
  Only Approximate Area             Exact Street Address              Optional Live Nav Dot            Zero Trace Retained
  "2.4 km, Malviya Nagar"    --->   "14-B, Doctors Colony..."  --->   (Local UI State Only)     --->   All coordinates
  (Coordinates Hidden)              (Coordinates in Memory)           (Never Sent to Server)           cleared from memory
```

### 6.1 Progressive Disclosure
1. **Browse Phase (Pre-Acceptance)**:
   - Volunteers browsing nearby requests see only the coarse neighborhood name (e.g., `"Malviya Nagar"`) and approximate distance (`"2.4 km"`).
   - House numbers, apartment details, senior phone numbers, and exact GPS coordinates are completely withheld.
2. **Committed Phase (Post-Acceptance)**:
   - Full street address and navigation coordinates are revealed only after a verified volunteer taps "Accept" and creates a binding visit record.

### 6.2 Ephemeral In-Memory Processing
- **No Disk Persistence**: GPS coordinates are never written to SQLite, AsyncStorage, or offline storage.
- **No Network Transmission**: In the current architecture, volunteer coordinates are never transmitted to the backend server.
- **No Console Logging**: The application strictly prohibits logging coordinates, phone numbers, or OTP codes in terminal or log streams.
- **Explicit In-App Disclosure**: Whenever location permissions are requested, the app displays: *"Location is used only during an active visit."*
- **Immediate Unmount Termination**: When the volunteer leaves `MapScreen.tsx`, location watchers and subscribers are cleanly garbage collected.

---

## 7. Production Solutions for Seniors Without Smartphones

### 7.1 The Reality of the Indian Digital Divide
A significant proportion of Indian senior citizens, particularly in low-income or rural demographics, do not own smartphones, rely on 2G feature phones (e.g. basic keypad phones, JioPhone), or experience visual/motor limitations that prevent mobile app usage.

### 7.2 Production Solutions Architecture

```
                                  +---------------------------------------+
                                  | Senior Citizen (Feature Phone / Land) |
                                  +---------------------------------------+
                                                      |
                  +-----------------------------------+-----------------------------------+
                  |                                   |                                   |
                  v                                   v                                   v
       [A. Automated IVR Call]             [B. DLT Transactional SMS]          [C. Family Proxy ("Kavach")]
       - Toll-free inbound call            - CDAC / Telecom registered         - Adult child creates request
       - System speaks OTP in              - 4-digit code sent via             - Relays details over call
         Hindi or regional dialect           SMS within 5 seconds              - Monitors visit remotely
                  |                                   |                                   |
                  +-----------------------------------+-----------------------------------+
                                                      |
                                                      v
                                  +---------------------------------------+
                                  | D. Community Trust Unit Coordinator   |
                                  | - Local Anganwadi / RWA Hub Desk      |
                                  | - Physical pre-printed visit tokens   |
                                  | - Verified volunteer photo badge ID   |
                                  +---------------------------------------+
```

1. **Automated Outbound IVR (Interactive Voice Response)**:
   - When a volunteer marks arrival, the backend triggers an automated voice call via telecom API (e.g. Exotel / Twilio / Tata Teleservices) to the senior's landline or feature phone.
   - The IVR speaks clearly in Hindi or the senior's configured regional language:
     > *"नमस्ते। टाइम बैंक ऑफ इंडिया के स्वयंसेवक आपके द्वार पर हैं। आपका विज़िट कोड है चार - आठ - एक - सात।"*
   - Senior listens and reads the 4 digits to the volunteer at the door.

2. **High-Priority Transactional SMS (DLT / CDAC Route)**:
   - For 2G feature phones, integrate with TRAI-approved Distributed Ledger Technology (DLT) transactional SMS templates.
   - Instant SMS dispatch:
     > `[TBI] Your visit verification OTP is 4817 for volunteer Amit. Share this only at your doorstep. Do not share over call.`

3. **Family / Guardian Proxy ("Kavach" Model)**:
   - A son, daughter, or trusted guardian installs the TBI app on their smartphone in another city or household.
   - The family member creates the help request on behalf of the senior parent.
   - Upon volunteer arrival, the OTP appears on the family member's screen (enabled via the senior's DPDP consent). The family member can call the senior or confirm directly with the volunteer.

4. **Community Trust Unit Admin / RWA / Anganwadi Desks**:
   - In neighborhood units, local Resident Welfare Associations (RWAs) or community centers act as physical TBI desks.
   - Seniors without phones register in person. The desk issues pre-printed, tamper-evident physical token cards or coordinates verified volunteers equipped with photo identity badges.

5. **Reverse Volunteer Verification**:
   - Even without an OTP, the senior's safety is protected by requiring the volunteer to wear an official TBI photo ID badge with a scannable QR verification link. The senior or a neighbor can visually confirm the volunteer's identity before opening the door.

---

## 8. Verification & Audit Results

### 8.1 Automated Test Execution
- **Backend Test Suite**: `38 passed, 38 total` across 5 test suites (`fullE2EFlow.test.ts`, `visitFlow.test.ts`, `creditLedger.test.ts`, `endpoints.test.ts`, `placeholder.test.ts`).
- **Backend TypeScript Compilation**: `npm run build` completed with 0 errors.
- **Frontend Expo Diagnostics**: `npx expo-doctor` passed 20/20 checks.
- **Frontend TypeScript Validation**: `npx tsc --noEmit` completed with 0 errors.

### 8.2 Dependency Security Audits (`npm audit`)
- **`backend`**: 0 vulnerabilities found.
- **`frontend/admin`**: 0 vulnerabilities found.
- **`frontend/mobile`**: 3 high-severity vulnerabilities identified in nested transitive dependency (`zod` < 4.6.6 via `@expo/cli` in Expo 58 canary). Running `npm audit fix --force` would downgrade to Expo 54, breaking current Expo SDK 58 compatibility. Retained as an upstream framework limitation documented below.

---

## 9. Manual Test Checklist for Reviewer

| # | Step | Role | Expected Action / Behavior |
| :--- | :--- | :--- | :--- |
| 1 | **Create Request** | Senior / Family | Senior or family posts a help request (e.g. "Doctor appointment companion"). Status shows `pending`. |
| 2 | **Browse Requests** | Volunteer | Open Volunteer home. Verify nearby card shows only `"2.4 km, Malviya Nagar"`. Exact address is masked. |
| 3 | **Accept Request** | Volunteer | Tap "Accept". Button disables immediately to prevent double submission. Map screen opens. |
| 4 | **View Map** | Volunteer | Notice `"Demo map (mock route)"` label. Review straight-line route and "Open in Google Maps" link. |
| 5 | **Arrival** | Volunteer | Tap "I've arrived". State moves to `arrived`. Address confirmation and visit code prompt appear. |
| 6 | **Check Senior OTP** | Senior | Switch to Senior role (`SeniorSimpleHomeScreen`). Verify large $42\,\text{pt}$ OTP card with safety instructions is visible. |
| 7 | **Check Family Consent** | Family | Switch to Family role. If consent is ON, OTP shows. If consent is toggled OFF in senior settings, DPDP privacy notice appears. |
| 8 | **Enter OTP** | Volunteer | Enter visit code (`TBI-4821`) then OTP (`4817`). Verify haptic feedback, transit to `in_progress`, and timer start. |
| 9 | **Test Resilient Timer** | Volunteer | Background the app or lock screen for 30 seconds. Reopen app: timer reflects actual elapsed time without loss. |
| 10 | **Verify SOS Access** | Volunteer / Senior | Verify Red SOS button is active during `in_progress`. "Report a concern" remains separate and non-urgent. |
| 11 | **Check-Out & Ledger** | Volunteer | Tap "Complete Visit". Wallet balance increases by visit hours. Admin summary dashboard reflects identical hours. |
| 12 | **Pre-visit Cancel** | Volunteer | Accept a request, then tap "Can't make it" on the map screen. Verify request reverts to `pending` and senior receives notification. |

---

## 10. Known Limitations & Out-of-Scope Items
1. **Upstream Expo CLI Zod Advisory**: 3 high-severity vulnerabilities in nested `@expo/cli` zod dependency (GHSA-mrhx-c7xc-m3w5). Awaiting upstream Expo patch for Expo 58. Running `npm audit fix --force` would downgrade to Expo 54, breaking current Expo SDK 58 compatibility.
2. **Mock GPS & Turn-by-Turn**: Turn-by-turn spoken navigation and live GPS geofencing are mocked for Expo Go compatibility. Real routing requires Google Directions or Mapbox native SDKs.
3. **Telecom SMS Gateway**: Doorstep OTP is mocked in application state; production telecom SMS/IVR integration requires registered DLT sender IDs in India.

---

## 11. Stage 9F: Whole-App Polish & Quality Pass

### 11.1 Problem Audit & Root Cause Analysis

| Screen / Area | Identified Issue | Root Cause | Fix Applied |
| :--- | :--- | :--- | :--- |
| **All Mobile Screens** | Bottom action buttons partially occluded by 3-button navigation bar on Android devices | Hardcoded `paddingBottom: 110` or `paddingBottom: 40` that ignored dynamic system insets (the system navigation bar is ~48dp) | Implemented dynamic bottom padding using `insets.bottom + TAB_BAR_HEIGHT + spacing.md` via `useSafeAreaInsets()` across every screen |
| **DonateScreen** | PAN field was unmasked; PAN was printed on thank-you receipt modal; hardcoded hex colors | Unmasked `TextInput` and inclusion of PAN data in modal receipt state; ad-hoc hex styling | Added `secureTextEntry={!showPan}` with an eye toggle button; completely removed PAN row from receipt card; replaced hardcoded colors with `colors.dangerLight`, `colors.dangerBorder`, `colors.danger`, `colors.primary` |
| **Admin Web** | Emoji icons in sidebar (`📊`, `👥`, `📋`, `🤝`, `📑`, `💝`) and table action buttons (`📥`, `📁`, `📤`, `🧪`, `↺`) gave an AI-generated look | Quick prototype scaffolding using unicode emoji characters | Replaced all emoji icons with crisp inline SVG stroke icons; polished action button typography |
| **LoginScreen** | Country code box and role selector tap targets were `< 56dp`; hardcoded mock auth chip color | Default component sizing without explicit minimum height constraints | Added `minHeight: 56` to country code box, text input, and role option chips; replaced `#FEF3C7` / `#92400E` with theme tokens |
| **ProfileSettingsScreen** | Language/text size pill buttons and delete account link had tap targets `< 48dp`; hardcoded Switch track color | Compact styling in nested setting rows | Enforced `minHeight: 48` on pill options and link targets; bound Switch track colors to `colors.cardBorder` |
| **WalletScreen** | Missing dedicated empty state when ledger had 0 entries; recipient chips had touch targets `< 48dp` | Edge case overlooked in initial prototype | Added `EmptyState` component with localized guidance; set `minHeight: 48` on recipient chips with accessibility roles |
| **NotificationsScreen** | Content overlapped system navigation bar on small devices; hardcoded `#F4FBF9` highlight | Static padding and un-tokenized light tint | Added dynamic `insets.bottom` safe area padding; bound unread background to `colors.primarySubtle` |
| **SosScreen** | Advisory alert box used hardcoded `#92400E` | Direct CSS string copy | Mapped warning text color to `colors.textSecondary` |
| **LanguageSelectScreen** | Language cards could clip on 360x640 screens at 1.3x text scale; missing `minHeight: 56` | Rigid vertical layout without ScrollView fallback | Wrapped layout in a safe area `ScrollView` and set `minHeight: 56` on `langOption` |
| **VisitScreen** | Emergency Call 112 button had `minHeight: 44`; SOS button used hardcoded `#FEF2F2` / `#EF4444` / `#DC2626` | Incomplete design system tokenization | Raised Call 112 button to `minHeight: 56`; replaced hex colors with `colors.dangerLight`, `colors.dangerBorder`, `colors.danger` |

### 11.2 PAN Privacy Compliance Verification
- **Masking**: The PAN field in `DonateScreen.tsx` is masked by default with `secureTextEntry={!showPan}`. A show/hide eye toggle button with clear accessibility labels allows donors to verify their entry.
- **Thank-You Screen**: The Form 10BE / 80G tax receipt card and thank-you view omit the donor's PAN entirely (displaying only Donor Name, Receipt No, Amount, and 50% 80G Exemption).
- **Zero Logging & Zero Storage**: Static code analysis confirms `panNumber` is never passed to `console.log`, never sent in network payloads, and never persisted to local storage or databases.

### 11.3 Verification & Quality Gate Results
- **Expo Doctor**: `20/20 checks passed` with no issues detected (`npx expo-doctor`).
- **Mobile TypeScript**: `0 errors` (`npx tsc --noEmit` in `frontend/mobile`).
- **Admin Web Build**: `0 errors` (`npm run build` in `frontend/admin`).
- **Backend Tests**: `40/40 tests passed` across 5 suites (`npm test` in `backend`).
- **i18n Parity**: `100% parity` across all 276 keys in both English (`en.json`) and Hindi (`hi.json`).
- **Full E2E Flow**: Executed all 10 steps end-to-end matching backend automated tests (`tests/fullE2EFlow.test.ts`).

---

## 12. Stage 12: Verification Foundation, Admin Review & Multi-Role Architecture (Prototype v1.2)

### 12.1 Overview & Scope
Prototype v1.2 establishes trust, identity verification, and multi-role operational integrity across the Time Bank of India ecosystem without compromising privacy or breaking Expo Go compatibility:
1. **Verification Foundation (Stage 12-1)**: Formal verification state machine (`not_started`, `in_review`, `verified`, `needs_resubmission`, `rejected`), synthetic document handling, last-4 ID digit retention, audit logging (`DocumentAccessLog`), and Pincode directory lookup.
2. **Mobile Verification Experience (Stage 12-2)**: 6-digit pincode lookup at registration, 3 verification methods (DigiLocker simulation, manual upload with expo-image-picker/expo-document-picker, assisted verification request), status cards on Home/Profile, and gating UI.
3. **Admin Verification Portal (Stage 12-3)**: Verification queue table with waiting-time chips (>24h amber, >48h red), unit-scoped visibility, blurred thumbnails, reveal modal with mandatory audit reason, watermark viewer with 60-second idle auto-hide, 4-point checklist, and decision workflows (Approve, Resubmission, Reject, Assisted).
4. **Quick PIN Login & Multi-Role Accounts (Stage 12-4)**: Multi-select signup roles, header active-role switcher chip with bottom sheet, in-progress visit switching prevention, Quick PIN 4-box masked login with 5-attempt/15-minute lockout, and Profile security controls.
5. **Regression & Polish (Stage 12-5)**: Comprehensive end-to-end regression across v1.0 and v1.2 flows, privacy audit, dependency audit, test cases specification, and demo reset verification.

### 12.2 Verification State Machine Transitions
```mermaid
stateDiagram-v2
    [*] --> not_started
    not_started --> in_review : Submit manual / assisted
    not_started --> verified : Complete DigiLocker (auto-verify enabled)
    in_review --> verified : Admin approves / records assisted
    in_review --> needs_resubmission : Admin requests clearer docs
    in_review --> rejected : Admin rejects (reason required)
    needs_resubmission --> in_review : Applicant resubmits updated docs
    rejected --> in_review : Re-application submitted
    verified --> [*] : Full community privileges active
```

- **Strict Gating Rules**:
  - **Volunteer Acceptance**: Unverified volunteers cannot accept open requests (`403 VERIFICATION_REQUIRED`). Mobile presents an explanatory bottom sheet with a direct "Verify Now" link.
  - **Senior Request Posting**: Unverified seniors can draft requests, but they remain flagged as `awaiting_verification` and hidden from the volunteer discovery feed until verified by their local unit coordinator.

### 12.3 Privacy by Design & Zero-Retention Audit
- **Zero Sensitive Data Logging**: Static code analysis confirms that no PINs, full ID numbers, OTPs, phone numbers, or document binary contents are ever passed to `console.log`, backend loggers, or query parameters.
- **Last-4 ID Retention**: Only the last 4 numeric digits (`idLast4`) of government IDs are persisted for identity disambiguation.
- **Document Access Auditing**: Document reveals in Admin Web require an explicit audit reason (*"Identity check"*, *"Re-check"*, *"Dispute"*) which writes a permanent `DocumentAccessLog` record (admin ID, timestamp, reason, IP).
- **Watermark & Screen Protection**: Document viewer renders a dynamic translucent watermark with administrator name and viewing timestamp, omits download buttons, and re-blurs automatically after 60 seconds of inactivity.

### 12.4 Multi-Role & Quick PIN Security Architecture
- **Multi-Role Accounts**: Users can hold multiple roles (`senior`, `volunteer`, `family`). The active role can be switched instantly from the mobile header chip. Switching is blocked during an active visit to maintain state integrity. The last remaining role cannot be deleted.
- **PIN Security & Cryptography**: 4-digit PINs are hashed using Node.js `crypto.scryptSync` with random 16-byte cryptographic salts. Failed attempts trigger temporary account lockouts (5 failed attempts = 15-minute lock). Lockout responses return generic errors to prevent credential enumeration.
- **Production Guidance**: A 4-digit PIN is weak on its own; production deployment requires hardware-backed device binding (Secure Enclave / Android Keystore), biometric authentication, rate limiting, and Phone OTP fallback (*TBI to confirm*).

### 12.5 Verification & Quality Gate Results (Stage 12-5)
- **Full Regression Test Suite (`tests/fullRegressionStage12.ts`)**: `18/18 checks passed (100%)` covering:
  1. Complete v1.0 visit cycle (request, accept, transit, doorstep arrival, doorstep OTP, drift-free timer, check-out, wallet credit, 1:1 admin sync).
  2. DigiLocker simulated consent and auto-verification.
  3. Manual upload format/size validation and `in_review` transition.
  4. Assisted verification request workflow.
  5. Volunteer and senior verification gating enforcement.
  6. Admin queue scoping, reveal audit reason requirement, watermark viewer, 4-point checklist, and instant volunteer task unlock.
  7. Admin resubmission loop with reason banner on mobile.
  8. Quick PIN login, generic errors, and 5-attempt / 15-minute lockout.
  9. Dual-role switching, role addition, removal, and last-role protection.
  10. `POST /admin/reset-demo` restoring all seed states, verification statuses, and clearing lockouts.
- **Backend Jest Test Suite**: `76/76 tests passed (100%)` across 6 test suites (`npm test` in `tbi-app/backend`).
- **Expo Diagnostics (`npx expo-doctor`)**: `20/20 checks passed` with 0 issues detected in `tbi-app/frontend/mobile`.
- **TypeScript Compilation**:
  - `tbi-app/backend`: `0 errors` (`npx tsc --noEmit`).
  - `tbi-app/frontend/mobile`: `0 errors` (`npx tsc --noEmit`).
  - `tbi-app/frontend/admin`: `0 errors` (`npm run build`).
- **i18n Translation Key Parity**: `100% parity` across all 410 keys in both English (`en.json`) and Hindi (`hi.json`).
- **Dependency Security Audits (`npm audit`)**:
  - `backend`: 21 vulnerabilities (4 low, 17 moderate) restricted to devDependencies (Jest test runner).
  - `admin`: 0 vulnerabilities.
  - `mobile`: 12 moderate vulnerabilities restricted to upstream Expo SDK 58 CLI build tools (`glob`/`minimatch`).
- **Manual Test Specifications**: Documented in [`docs/test-cases-v1.2.md`](../docs/test-cases-v1.2.md) with 24 formal manual test cases.

### 12.6 Trusted Circle Architecture (Stage 12-6)
- **Concept & Screen Renaming**: The emergency contacts feature has been promoted to **Trusted Circle** (*विश्वसनीय घेरा* in Hindi) across the application.
- **Maximum 10-Person Limit**: Enforces a strict maximum of 10 trusted contacts per user. When full, the UI displays a clear amber banner and disables further additions; the backend rejects overflow with HTTP 400 `CIRCLE_LIMIT_REACHED`.
- **Contact Attributes**: Name, phone number (masked display), and relationship (`family`, `neighbour`, `friend`).
- **Granular Per-Person Toggles**:
  - `Receive SOS Alerts`: Enabled by default (`true`). When SOS is triggered, all opted-in contacts receive emergency notifications.
  - `See Visit Status`: Disabled by default (`false`). Strictly gated behind the senior citizen's consent under Privacy & Consent (DPDP compliance); enabling it when senior consent is disabled is rejected with HTTP 403 `SENIOR_CONSENT_REQUIRED`.
  - `Invite State`: Mock `pending` or `accepted` state with toggle capability.
  - `Removal`: Protected by an explicit confirmation dialog with Cancel and Confirm buttons.
- **SOS Flow Integration**: SOS alerts use the circle as the recipient list, creating mock notifications for registered users, while preserving existing family consent links.
- **Admin Privacy Boundary**: Admins see ONLY the aggregate count of trusted contacts (`trustedCircleCount`). Personal contact details (names, phone numbers, relations) are strictly stripped from all admin endpoints (`GET /admin/members`).
- **Quality Gates & Regression**:
  - Full regression suite (`fullRegressionStage12.ts`): 19/19 checks passed (100%).
  - Backend Jest test suite (`npm test`): 84/84 tests passed across 7 test suites.
  - Expo Diagnostics (`expo-doctor`): 20/20 checks passed with 0 issues.
  - Mobile TypeScript (`tsc --noEmit`): 0 errors.
  - i18n Translation Key Parity: 100% match across 446 keys in `en.json` and `hi.json`.
  - Admin Web build (`npm run build`): 0 errors.

---

## 13. Stage 13: Prototype v1.3 Quick Wins

### 13.1 Backend Foundation & Data Services (Stage 13-1)
- **Impact Stats Service**: `ImpactService.getUserImpactStats(userId)` computes derived metrics directly from completed visits and credit ledger without creating a new source of truth: `totalHours` (stored as minutes), `visitCount`, `distinctSeniorsHelped`, `monthsActive`, `firstVisitDate`, and `lastVisitDate`.
- **Milestone Badges**: Configured thresholds (First Visit, Bronze 10h, Silver 25h, Gold 50h) marked *"TBI to confirm"*. Endpoint `GET /me/badges` returns earned badges and next milestone with progress hint. Strict prohibition of competitive ranking, leaderboards, or volunteer comparisons.
- **Certificate Data**: `GET /me/certificate` returns volunteer name, verified hours, service period, local unit, sample certificate number (`TBI-CERT-2026-XXXX`), minimum hours required (10h, marked *"TBI to confirm"*), sample flag (`sample: true`), signatory placeholder text `[Authorised signatory: to be added by TBI]`, and legal disclaimer.
- **Thank-You Notes Model**: Synthetic gratitude model with schema (`id`, `visitId`, `fromSeniorId`, `toVolunteerId`, `text` up to 200 chars, `presetKey`, `createdAt`, `hiddenByVolunteer`). Endpoints: `POST /visits/:id/thank-you` (strictly limited to 1 note per completed visit by senior or approved family member), `GET /me/thank-you` (volunteer inbox), and `PATCH /thank-you/:id/hide`.
- **Admin Impact Report Service**: `AdminImpactService.getAdminImpactReport()` returns aggregated unit metrics, monthly trend, service breakdown, and unmet needs by pincode. Enforces **Privacy by Design**: any count between 1 and 4 is strictly masked as `"<5"`. Scoped so unit admins can only access their assigned unit.
- **Updated Seed Data**: Seeded volunteer Riya Sharma (`u-vol-1`) with 18 hours across 6 completed visits with 4 distinct senior citizens, 2 thank-you notes, and a spread of dates over 3 months (August, September, October 2026).

### 13.2 Impact Screen, Badges Grid & Certificate Export (Stage 13-2)
- **Navigation & Entry Points**: Added a **"My impact"** row in `ProfileSettingsScreen.tsx` with a distinct ribbon icon circle, and added a small **"View impact"** link in `WalletScreen.tsx` without changing existing wallet content.
- **Impact Screen Hero & Badges**: Created `ImpactScreen.tsx` with hero section displaying total hours (`h` and `m`), completed visits, elders helped, and months active. Badges grid renders earned milestones in full color with gold/bronze badges and locked milestones in muted grey with remaining progress hints (*"7 h to go"*).
- **Shareable Impact Card**: Designed clean, shareable card featuring TBI branding, volunteer first name only (*Riya*), aggregate hours, completed visits, elders helped, tagline (*"Time given with care"*), and sample data footer. Powered by `expo-sharing` with native share sheet fallback. Strictly protects senior privacy by omitting elder names and addresses.
- **Printable A4 Certificate of Service**: Integrated modal displaying formal A4 certificate. Enabled for volunteers with ≥10 hours; disabled with clear explanation for new volunteers (*"Available after 10 hours"*). Exportable via `expo-print` (with HTML preview and print dialog) and `expo-sharing` (PDF save and share). Tested with long names and bilingual typography.

### 13.3 Read Aloud Accessibility & Thank-You Notes (Stage 13-3)
- **Read Aloud Text-to-Speech**: Integrated `expo-speech` with device voice detection (`Speech.getAvailableVoicesAsync()`). Added accessible **"Listen / सुनें"** speaker button (≥48dp touch target) to 6 senior screens: Home, Ask for Help, Request Status, Visit Details, Volunteer Details, and SOS Explanation. Button toggles to **"Stop / रोकें"** during speech and stops cleanly upon screen unmount.
- **Voice Settings Screen**: Created `VoiceSettingsScreen.tsx` in Profile with speech rate selector (Normal 1.0x vs. Slow 0.75x recommended for elders) and sample voice test button. If no Hindi voice is detected on the device, displays friendly bilingual instructions on phone settings and hides the Hindi button to prevent garbled English-voice synthesis.
- **Security Allowlist**: Implemented `readAloudAllowlist.ts` with strict regex and token filters. **NEVER reads aloud**: 4-digit visit codes, OTPs, Quick Login PINs, PAN numbers, 12-digit Aadhaar numbers, phone numbers, or street addresses of other people. Validated in automated test suite.
- **Thank-You Note Bottom Sheet**: Created `ThankYouBottomSheet.tsx` appearing post-completion and in visit history. Offers 4 warm preset messages in English and Hindi, an optional 200-character custom text counter, and a voice input demo mock. Sending creates an in-app notification for the volunteer and updates the impact screen gratitude journal.

### 13.4 Admin Community Impact Report (Stage 13-4)
- **Sidebar Integration**: Added **Impact Report** navigation item to `Sidebar.tsx` under financial & audit navigation.
- **Filters & State Persistence**: Segmented date range filter (*This Month*, *Last 3 Months*, *Custom Range*) and unit scoping (Trust Admin can toggle all units; Unit Admin locked to Jaipur). All filter states sync to URL query parameters (`?tab=impact&range=...&unit=...`).
- **Visualizations & Unmet Needs**:
  - 5 KPI tiles (Hours Served, Completed Visits, Seniors Helped, Active Volunteers, Median Match Time) with period delta badges.
  - Pure SVG monthly trend bar chart (zero heavy dependencies).
  - Visits by service category progress bars.
  - **Unmet Needs by Pincode Table**: Open requests vs. verified volunteers nearby with accessible **dual text + color gap badges** (`⚠️ High Gap`, `✓ Balanced`, `ℹ️ Volunteer Surplus`).
- **Small-Count Privacy**: All counts between 1 and 4 masked strictly as `"<5"` to prevent deductive elder re-identification.
- **Rule-Based Summary**: Deterministic, rule-based executive summary paragraph derived directly from numbers without ungrounded AI claims.
- **Zero-Dependency A4 Print Stylesheet**: Added `@media print` CSS rules in `index.css` hiding sidebars, search bars, and interactive buttons; formats tables and cards for clean A4 printing with official TBI letterhead, generation metadata, and confidential prototype disclaimer.
- **CSV Dataset Export**: One-click multi-section CSV file export of all KPI totals, trends, service shares, and pincode gaps.
- **Single Source of Truth Parity**: Derived directly from `dataStore` and credit ledger. Added automated parity test suite `impactParity.test.ts` proving exact mathematical agreement between Dashboard Summary, Impact Report, and volunteer wallet balances.

### 13.5 Regression & Documentation Quality Gate (Stage 13-5)
- **Comprehensive Regression Suite (`fullRegressionStage13.ts`)**:
  - Executed all 18 end-to-end checks covering v1.0, v1.2, and v1.3 flows: **18/18 checks passed (100%)**.
  - Part 1: Request, accept, transit, arrival doorstep OTP, code verification, drift-free timer, check-out, wallet +1h, and admin sync.
  - Part 2: DigiLocker simulation, PIN login & 5-attempt lockout, multi-role switching & gating, Trusted Circle 10-person limit & admin privacy.
  - Part 3: Impact stats calculation, milestone badges & progress hint, certificate eligibility & disclaimer, read-aloud allowlist filtering in English & Hindi, thank-you note flow & volunteer hide control, admin impact report & `<5` privacy suppression, single-source-of-truth parity, and `POST /admin/reset-demo` seed restoration.
- **Backend Jest Test Suite**: `121/121 tests passed (100%)` across 10 test suites (`npm test` in `tbi-app/backend`).
- **Expo Diagnostics (`npx expo-doctor`)**: `20/20 checks passed` with 0 issues detected in `tbi-app/frontend/mobile`.
- **TypeScript Compilation**:
  - `tbi-app/backend`: `0 errors` (`npx tsc --noEmit`).
  - `tbi-app/frontend/mobile`: `0 errors` (`npx tsc --noEmit`).
  - `tbi-app/frontend/admin`: `0 errors` (`npm run build`).
- **i18n Translation Key Parity**: `100% parity` across all 532 keys in both English (`en.json`) and Hindi (`hi.json`).
- **Logging & Privacy Audit**: Audited all console outputs across the codebase. Zero names, phone numbers, notes, document contents, PINs, OTPs, or visit codes are logged.
- **Dependency Security Audits (`npm audit`)**:
  - `backend`: 21 vulnerabilities (4 low, 17 moderate) restricted to devDependencies (Jest test runner).
  - `admin`: 0 vulnerabilities.
  - `mobile`: 13 moderate vulnerabilities restricted to upstream Expo SDK 58 CLI build tools (`glob`/`minimatch`).
- **Documentation Deliverables**:
  - `README.md`: Updated Section 2 architecture table (Certificate, Impact Card, Read Aloud, Thank-You Notes, Admin Report) and added 90-second v1.3 live demo script segment (Minute 5:00 – 6:30).
  - `docs/test-cases-v1.3.md`: Created specification with 18 formal manual test cases.

---

## 14. Stage 14: Polish & Human Craft Hardening (Stages 0 to 5)

### 14.1 Stage 0: Audit & Visual Tells Identification
- Comprehensive audit completed across all 15 mobile screens and 7 admin views; recorded in `docs/polish-audit.md`.
- Identified and triaged top visual and UX tells: stacked bilingual text (`"लॉगिन (Sign In)"`), raw/mixed emojis used in place of SVG icons, flat shadows, missing disabled/pressed button states, truncated Devanagari descenders, and terminology inconsistencies ("tasks" vs "requests/visits").

### 14.2 Stage 1: Design Tokens & Shared Component Upgrades
- Documented key architectural choices in `docs/design-decisions.md`.
- **Theme Tokens**: Refined `theme/index.ts` with standardized 4pt spacing scale, safe line heights for Devanagari (`>= 1.4x-1.57x`), single elevation level (`shadows.raised`), unified motion tokens (`150ms`, `200ms`, `250ms`, `cubic-bezier(0.16, 1, 0.3, 1)`), standard icon sizes, and accessible chart color variables in `index.css`.
- **Shared Components**: Upgraded `BackButton` (48x48dp touch target), `Button` (`secondary` variant, pressed opacity `0.82`, disabled `0.45`, loading spinner), `TextField` (`disabledWrap`, 1.5px focus outline), `Chip` (`disabled`, `icon`), `Badge` (`icon` paired with text), `ListRow` (`minHeight: 48`), `Card` (`shadows.raised`), `SectionHeader` (`minHeight: 36` + hitSlop), `Avatar` (`onPress`), `EmptyState` (`isHindi` support), `Skeleton` (`isReduceMotionEnabled` support), `BottomSheet` (48dp hitSlop, safe insets), `Toast` (200ms entrance/exit, live region), `ProgressSteps` (clean 2px active border), and `LanguageToggle` (pure English/हिन्दी segmented control).
- Purged all raw emojis from mobile codebase (`0 emojis in frontend/mobile/src`).

### 14.3 Stage 2: Mobile Screen Refinements
- **Stacked Bilingual Elimination**: Removed all `Label (English)` stacked bilingual strings across `WelcomeSplashScreen`, `LoginScreen`, `RegisterScreen`, `RoleSelectionScreen`, `RoleSwitcherModal`, `SeniorSimpleHomeScreen`, `VolunteerHomeScreen`, `VisitScreen`, `DonateScreen`, `ImpactScreen`, and `NotificationsScreen`. All screens now display pure Hindi or pure English according to active language state.
- **Tone & Copywriting**: Removed marketing slogans and artificial buzzwords ("impact journey", "Congratulations!").
- **Accessibility & Touch Targets**: Verified 48dp+ tap targets across all primary interactive controls. Verified layout integrity at 360x640 viewport and 1.3x font scale without text truncation or overlaps.

### 14.4 Stage 3: Admin Console Polish
- Replaced hardcoded multi-green chart colors with unified CSS custom properties (`--chart-primary`, `--chart-teal-light`, `--chart-teal-muted`, `--chart-accent`, `--chart-grid`).
- Upgraded tables and modals across `DashboardPage`, `DonationsPage`, `MembersPage`, `RequestsPage`, `ReportsPage`, `CertificatesPage`, and `VerificationPage`.
- Replaced raw emojis (📋, 🛡️, 🤝, 🪪, 👁, ⚡, ⚠️, 🔒) with clean vector SVG icons. Replaced `★` ratings with clear text/SVG pairing (`Rating 5.0/5.0`). Replaced dashed receipt border with crisp 1px solid border.
- Enforced single source of truth across all tables and drawers.

### 14.5 Stage 4: Content & Data Realism
- **Terminology Alignment**: Standardized on canonical terms: "Request" (not "Task"), "Visit" (not "Session/Appointment"), "Credits" (not "Tokens/Coins"), "Unit" (not "Branch/Chapter").
- **Culturally Plausible Indian Seeds**:
  - Locality names in Jaipur: Bapu Nagar, Malviya Nagar, C-Scheme, Vaishali Nagar, Mansarovar, Tilak Nagar, Raja Park.
  - Realistic pincodes: 302015, 302017, 302004, 302021.
  - Auspicious donation figures: ₹1,100, ₹2,500, ₹5,100, ₹11,000.
  - Authentic ratings distribution: mix of 4.8, 4.9, 5.0.
  - Devanagari phrasing review: verified 100% respectful tone (आप/आपका, zero informal तुम/तुम्हारा).

### 14.6 Stage 5: Engineering Hygiene & Verification Gates
- **Logging & Security Audit**: Audited all console outputs. Zero PII, phone numbers, addresses, PINs, OTPs, or visit codes are logged.
- **Seed Restoration**: Verified `POST /admin/reset-demo` and `dataStore.reset()` restore all initial seeds, verifications, visits, and wallets.
- **Build & Quality Gates**:
  - Backend tests: `141/141 passed (100%)` across 11 test suites.
  - Backend build: `npm run build` passed with 0 errors.
  - Frontend Mobile: `npx tsc --noEmit` passed with 0 errors.
  - Frontend Mobile Expo Doctor: `20/20 checks passed`.
  - Frontend Admin: `tsc -b && vite build` passed with 0 errors.
  - Dependency Audits: `npm audit` executed and documented across all packages.





