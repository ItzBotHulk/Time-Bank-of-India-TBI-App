# Time Bank of India (TBI) — Functional & System Requirements Specification

> **Status:** Draft Proposal — **To be confirmed with TBI Trust**  
> **Applicability:** Pilot Phase (Jaipur Community Unit) & National Scaled Prototype  
> **Notice:** All operational metrics, role permissions, and service thresholds contained in this document are draft recommendations subject to formal adoption by TBI Trust leadership.

---

## 1. Executive Summary & Vision
The **Time Bank of India (TBI)** is a national non-profit social reciprocal eldercare initiative established under the principle that **one hour of human service equals one time credit**, irrespective of the nature of the service. 

The primary objective is to empower India’s growing senior citizen demographic to live with dignity, social connection, and community support in their own homes, while mobilizing India’s youth through a verifiable, banked social capital system.

---

## 2. User Personas

### 2.1 Persona A: The Independent Senior Citizen
- **Name:** Asha Devi (Age 72, Resident of Bapu Nagar, Jaipur)
- **Living Situation:** Lives independently; children reside in other cities.
- **Needs:** Companionship for reading/tea, accompaniment to SMS Hospital for check-ups, assistance with utility bill payments.
- **Tech Literacy:** Uses WhatsApp and basic smartphone features. Prefers voice input, large Devanagari text, high contrast, and minimal menus.
- **App Mode:** **Senior Simple Mode** (high-contrast, large touch targets $\ge 56\,\text{dp}$, simplified 1-tap actions).

### 2.2 Persona B: The Community Volunteer
- **Name:** Riya Sharma (Age 22, University Student in Civil Lines, Jaipur)
- **Motivation:** Wishes to give back to the community, develop social empathy, and bank time credits for her own family’s future care.
- **Needs:** Discovery of nearby, safe, flexible elder assistance requests that fit between college classes.
- **Tech Literacy:** Digital native; expects instantaneous maps, clean typography, haptic confirmations, and a clear time-credit wallet.

### 2.3 Persona C: The Long-Distance Family Member ("Kavach")
- **Name:** Vikram Sharma (Age 47, Software Architect residing in Bengaluru; Son of Asha Devi)
- **Motivation:** Wants visibility into his mother’s daily well-being without infringing on her autonomy.
- **Needs:** Proxy request creation, real-time visit status alerts, and doorstep OTP verification access gated strictly by his mother’s statutory consent.

### 2.4 Persona D: The Community Unit Administrator
- **Name:** Suresh Mehta (Age 54, Resident Welfare Association Secretary & TBI Jaipur Unit Head)
- **Responsibilities:** Onboarding local seniors, verifying volunteer credentials, monitoring aggregate community hours, handling reported concerns.
- **Needs:** Web portal for batch CSV member imports, real-time unit health metrics, and automated monthly reporting.

---

## 3. Functional Requirements

### 3.1 Authentication & Identity (Draft — To be confirmed with TBI)
- **FR-AUTH-1:** Mobile user authentication via 10-digit Indian mobile number (`+91`).
- **FR-AUTH-2:** Transactional One-Time Password (OTP) verification with 15-minute validity and 3-attempt lockout.
- **FR-AUTH-3:** Seamless role switching in prototype mode (`senior`, `volunteer`, `family`, `unit_admin`) to facilitate multi-role demonstration.
- **FR-AUTH-4:** Permanent local session persistence until explicit user sign-out.

### 3.2 Accessibility & Senior-Centric Design
- **FR-ACC-1:** Comprehensive bilingual language support (Devanagari Hindi & Indian English) with 100% key parity.
- **FR-ACC-2:** Dynamic text scaling support (1.0x default, 1.25x large, 1.5x extra-large) without text clipping or layout overlap.
- **FR-ACC-3:** Minimum touch target size of **$56\,\text{dp} \times 56\,\text{dp}$** for all critical senior interactions.
- **FR-ACC-4:** Speech-to-text assistance for senior request drafting in Hindi and English.

### 3.3 Request Management & Privacy Masking
- **FR-REQ-1:** Seniors or authorized family members can submit help requests categorized by service type:
  - Companionship / Conversation (`company`)
  - Hospital & Clinic Accompaniment (`hospital_visit`)
  - Tech & Smartphone Help (`tech_help`)
  - Daily Errands & Groceries (`errands`)
- **FR-REQ-2 (Privacy Masking):** In open public feeds, help requests display **strictly coarse approximate locality** (e.g., *"2.4 km • Malviya Nagar"*). Exact door numbers and senior phone numbers remain masked until accepted.
- **FR-REQ-3:** Double-tap prevention: Volunteer tap on "Accept" immediately locks the UI button and transitions status atomically.

### 3.4 Destination Navigation & Doorstep Verification
- **FR-NAV-1:** Map screen displays straight-line route between volunteer location and senior destination, labeled *"Demo map (mock route)"*.
- **FR-NAV-2:** Zero-cost native navigation launch via deep linking to Google Maps / Apple Maps without embedded API billing keys.
- **FR-NAV-3 (Visit Reference Code):** Upon arrival, volunteer validates the household with a unique 4-digit alphanumeric code (e.g., `TBI-4821`).
- **FR-NAV-4 (Senior Doorstep OTP):** A single-use 4-digit verification code is generated upon volunteer arrival, displayed exclusively on the senior's screen (and authorized family screen).
- **FR-NAV-5:** Volunteers cannot view the senior's OTP; entry of the code transitions the visit state to `in_progress`.

### 3.5 Visit Execution, Timer & Safety
- **FR-VIS-1:** Exact `checkInAt` ISO timestamp recorded upon successful OTP validation.
- **FR-VIS-2:** Running visit timer computed mathematically from `checkInAt`, resilient to app restarts, backgrounding, and phone lockouts.
- **FR-VIS-3 (Emergency SOS):** High-priority red SOS button unlocks during active visits, providing instant 3-second countdown broadcast and direct 1-tap dialing to India's National Emergency Number (`112`).
- **FR-VIS-4:** Separate non-urgent concern reporting channel to notify the community unit administrator without triggering emergency dispatches.

### 3.6 Time Credit Ledger & Check-Out
- **FR-LED-1:** Check-out records duration, star rating (1–5), and volunteer visit notes.
- **FR-LED-2:** Atomic credit award: 1 hour of validated visit service awards 1 Time Credit to the volunteer’s wallet.
- **FR-LED-3:** Peer-to-peer credit gifting: Members can transfer banked hours to relatives or neighbors.
- **FR-LED-4:** 1:1 Dashboard Synchronization: Total unit hours served on the admin dashboard must match the sum of credits transacted.

### 3.7 Donations & Tax Exemption
- **FR-DON-1:** Donors can contribute Indian Rupees (`₹500`, `₹1000`, `₹2500`, `₹5000`, or custom).
- **FR-DON-2:** Automatic Form 10BE compliant 80G tax receipt generation calculating 50% deduction under the Indian Income Tax Act.
- **FR-DON-3 (PAN Privacy):** Donor PAN field must be masked with a show/hide toggle; PAN must never appear on thank-you receipts, console logs, or persistent disk storage.

---

## 4. Non-Functional Requirements

| Metric | Target Requirement | Prototype Realization |
| :--- | :--- | :--- |
| **Framework Compatibility** | Full Expo Go compatibility on Android and iOS | Pure React Native + Expo managed modules; zero native build requirements. |
| **Minimum Device Profile** | 360 × 640 dp Android phone at 1.3x font scaling | Dynamic safe area insets; responsive flex layouts; no static height clipping. |
| **Data Privacy** | Compliance with India's Digital Personal Data Protection (DPDP) Act 2023 | Zero coordinate persistence; explicit family consent toggling; client-side PAN masking. |
| **Response Latency** | $< 200\,\text{ms}$ local UI transitions | Optimistic store updates and sub-second React state propagation. |
| **Accessibility Compliance** | WCAG 2.1 Level AA color contrast ($\ge 4.5:1$) | Tailored palette: Navy (`#1B365D`), Forest Green (`#0D5C3A`), Charcoal text (`#1F2937`). |

---

*Document Draft — Subject to formal review and adoption by Time Bank of India Trust.*
