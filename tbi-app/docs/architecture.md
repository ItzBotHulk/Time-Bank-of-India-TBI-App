# Time Bank of India (TBI) — System Architecture & Technical Design

> **Status:** Draft Architectural Design — **To be confirmed with TBI Trust**  
> **Target Environment:** Expo Managed Workflow (React Native 0.88 / Expo SDK 58) & Express.js Backend

---

## 1. System Overview & Multi-Tier Architecture

The Time Bank of India prototype is organized into three decoupled layers:
1. **Frontend Mobile Client (`frontend/mobile`)**: Multi-persona mobile application built with React Native and Expo managed workflow, targeting Android and iOS devices.
2. **Frontend Admin Web Portal (`frontend/admin`)**: Single-page administrative dashboard built with React 19, TypeScript, and Vite.
3. **Backend Service (`backend`)**: RESTful API service built with Node.js, Express, and TypeScript, featuring a deterministic in-memory transactional data store.

```
+---------------------------------------------------------------------------------+
|                                 CLIENT APPLICATIONS                             |
|                                                                                 |
|   [Senior / Volunteer / Family]                           [Unit Administrator] |
|        React Native (Expo Go)                             React + Vite Web App  |
|      - Senior Simple Mode                                 - Members Directory   |
|      - Doorstep Verification OTP                          - Batch CSV Engine    |
|      - Time Credit Wallet                                 - Hours Transacted    |
|      - Drift-Free Timer                                   - Monthly Reports     |
+---------------------------------------------------------------------------------+
                                      | (REST / JSON)
                                      v
+---------------------------------------------------------------------------------+
|                                  BACKEND API                                    |
|                                                                                 |
|                          Express.js + TypeScript Engine                         |
|     +-------------------------+------------------------+---------------------+  |
|     |  Auth & Role Middleware |  Visit Flow Controller |  Credit Controller  |  |
|     |  (requireRole, DPDP)    |  (State Machine & OTP) |  (Atomic Ledger)    |  |
|     +-------------------------+------------------------+---------------------+  |
+---------------------------------------------------------------------------------+
                                      |
                                      v
+---------------------------------------------------------------------------------+
|                                DATA ACCESS LAYER                                |
|                                                                                 |
|                      Thread-Safe In-Memory Store (Prototype)                    |
|                        [Future Target: PostgreSQL + ACID]                       |
|     +-------------------+--------------------+------------------+------------+  |
|     | Users & Contacts  | Requests & Visits  |  Credit Entries  | Donations  |  |
|     +-------------------+--------------------+------------------+------------+  |
+---------------------------------------------------------------------------------+
```

---

## 2. Directory Structure & Module Boundaries

```text
d:/TBI/tbi-app/
├── backend/                       # REST API Backend
│   ├── src/
│   │   ├── controllers/          # HTTP request handlers
│   │   ├── data/                 # In-memory store & seed datasets
│   │   ├── middleware/           # Auth, role-checks, error handlers
│   │   ├── models/               # TypeScript interfaces & domain types
│   │   ├── routes/               # Express route declarations
│   │   └── services/             # Business logic (CreditLedger, VisitFlow)
│   └── tests/                    # Jest automated test suites
├── frontend/
│   ├── admin/                    # Unit Admin Web Portal (React 19 + Vite)
│   │   └── src/
│   │       ├── components/       # Navigation, SVG Icons, Metric Cards
│   │       ├── pages/            # Members, Reports, Dashboard
│   │       └── services/         # API integration & CSV parser
│   └── mobile/                   # Expo Mobile Application
│       ├── src/
│       │   ├── components/       # Shared UI components (Button, Card, Timer)
│       │   │   └── screens/      # Screen views (Senior, Volunteer, Family)
│       │   ├── i18n/             # Bilingual dictionaries (en.json, hi.json)
│       │   ├── services/         # Mobile API client & mock store
│       │   ├── store/            # Zustand global application state
│       │   └── theme/            # Theme tokens, spacing, radii, typography
└── docs/                         # Specifications, guidelines & documentation
```

---

## 3. Data Models & Relational Schema

### 3.1 Core Entity Schemas

```typescript
// 1. User Account
interface User {
  id: string;                      // e.g. "u-sen-1", "u-vol-1"
  name: string;                    // Full legal name
  phone: string;                   // E.164 formatted "+91 XXXXX XXXXX"
  role: 'senior' | 'volunteer' | 'family' | 'unit_admin' | 'trust_admin';
  language: 'en' | 'hi';
  unitId: string;                  // e.g. "unit-jaipur-1"
  status: 'pending' | 'active' | 'suspended';
  emergencyContacts: Array<{
    name: string;
    phone: string;
    relation: string;
  }>;
}

// 2. Help Request
interface HelpRequest {
  id: string;                      // e.g. "req-1"
  seniorId: string;
  seniorName: string;
  requestedBy: string;             // User ID of creator (senior or family)
  service: 'company' | 'hospital_visit' | 'tech_help' | 'errands';
  date: string;
  time: string;
  location: string;                // Exact address
  distanceKm: number;              // Approximate distance for nearby browsing
  status: 'pending' | 'matched' | 'completed' | 'cancelled';
  volunteerId?: string;
  volunteerName?: string;
  notes?: string;
  createdAt: string;
}

// 3. Visit Lifecycle Record
interface Visit {
  id: string;                      // e.g. "vis-1"
  requestId: string;
  volunteerId: string;
  seniorId: string;
  status: 'accepted' | 'on_the_way' | 'arrived' | 'in_progress' | 'completed' | 'cancelled';
  startedRouteAt?: string;
  arrivedAt?: string;
  checkInAt?: string;              // Crucial start timestamp for drift-free timer
  checkOutAt?: string;
  durationMinutes: number;
  visitCode: string;               // e.g. "TBI-4821"
  checkInCode?: string;            // Single-use 4-digit OTP (e.g. "4817")
  otpExpiresAt?: string;           // 15-minute countdown boundary
  otpAttempts?: number;            // Lockout counter (max 3)
  otpLocked?: boolean;
  notes?: string;
  rating?: number;                 // 1 to 5 stars
  cancellationReason?: string;
}

// 4. Time Credit Ledger Entry
interface CreditEntry {
  id: string;                      // e.g. "tx-101"
  userId: string;
  hours: number;                   // Positive for earned, negative for gifted
  type: 'earned' | 'gifted' | 'received';
  relatedVisitId?: string;
  timestamp: string;
  note: string;
}

// 5. 80G Tax Donation
interface Donation {
  id: string;
  donorName: string;
  amount: number;
  panMasked: string;               // Always masked (e.g. "ABCDE****F")
  paymentMethod: 'upi' | 'card' | 'netbanking';
  receiptNo: string;               // e.g. "TBI-80G-2026-9812"
  createdAt: string;
}
```

---

## 4. State Machine & Security Boundary Rules

```mermaid
stateDiagram-v2
    [*] --> pending : Help request posted
    pending --> accepted : Volunteer accepts request
    accepted --> on_the_way : Volunteer begins travel
    accepted --> cancelled : Cancelled prior to transit
    on_the_way --> arrived : Volunteer marks arrival
    on_the_way --> cancelled : Cancelled during transit
    arrived --> in_progress : Visit Code verified + OTP verified
    arrived --> cancelled : Cancelled at doorstep
    in_progress --> completed : Volunteer completes check-out
    cancelled --> [*] : Request reverts to pending; Senior notified
    completed --> [*] : Atomic credit added to volunteer wallet
```

### 4.1 Strict Security Rules
1. **Pre-Visit Cancellation Only**: Cancellation is permitted **strictly before `in_progress`**. Once the visit code and OTP are verified, cancellation is permanently locked out to prevent elder abandonment.
2. **Doorstep OTP Secrecy**: The 4-digit verification code is generated server-side upon arrival and dispatched **only to the senior** (and authorized family member). The backend endpoint `GET /visits/:id/otp` rejects volunteers with `403 Forbidden`.
3. **Drift-Free Restart Resilience**: The running timer does not rely on local `setInterval` counters. It computes `elapsed = Math.floor((now - checkInAt) / 1000)`, guaranteeing complete accuracy across app backgrounding, sleep mode, or phone reboots.
4. **1:1 Ledger Invariant**: `Wallet Balance = SUM(Credit Ledger Entries)`. Check-out operations execute atomically: marking the visit completed, updating the request, and creating the ledger credit in a single transactional step.

---

## 5. Privacy Architecture & DPDP Act 2023 Alignment

- **Coarse Aggregation**: Before acceptance, volunteers see only coarse distance (`2.4 km`) and general locality (`Bapu Nagar`). Exact house addresses are revealed only after committing to help.
- **Zero Coordinate Storage**: When the optional *"Use my real location"* toggle is enabled, GPS coordinates remain strictly in ephemeral React component memory to render the local blue dot. No coordinates are sent to the backend, written to logs, or persisted.
- **Family Proxy Consent ("Kavach")**: Family members can monitor visit progress and view check-in OTPs **only** if the senior has active DPDP consent enabled in their settings. If consent is revoked, family screens display a privacy shield.
- **Zero PAN Exposure**: The donor PAN input is masked with a show/hide toggle, omitted from the Form 10BE receipt modal, and never saved in persistent storage.

---

*Document Draft — Subject to formal review and adoption by Time Bank of India Trust.*
