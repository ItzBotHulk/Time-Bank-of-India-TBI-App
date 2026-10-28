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

