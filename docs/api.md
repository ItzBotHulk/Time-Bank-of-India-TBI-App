# Time Bank of India (TBI) — REST API Specification

> **Base URL:** `http://localhost:3000` (or `http://<LAN_IP>:3000` for physical mobile testing)  
> **Protocol:** HTTP / JSON  
> **Authentication:** Header `x-user-id: <USER_ID>` and `x-user-role: <ROLE>` (Mock Auth for Prototype Evaluation)  
> **Status:** Draft API Specification — **To be confirmed with TBI Trust**

---

## 1. System & Health Endpoints

### 1.1 `GET /health`
Returns service uptime, port, environment, and prototype mock indicator.
- **Access:** Public
- **Response (200 OK):**
  ```json
  {
    "status": "ok",
    "uptime": 1420.5,
    "port": 3000,
    "environment": "development",
    "mockMode": true,
    "timestamp": "2026-10-28T14:30:00.000Z"
  }
  ```

### 1.2 `GET /info`
Returns API metadata and documentation links.
- **Access:** Public

---

## 2. Authentication & Profile

### 2.1 `POST /auth/otp`
Initiates mobile verification. Generates a mock OTP for any valid 10-digit Indian phone number.
- **Request Body:**
  ```json
  {
    "phone": "+91 98765 43210"
  }
  ```
- **Response (200 OK):**
  ```json
  {
    "success": true,
    "data": {
      "message": "Mock OTP dispatched successfully",
      "phone": "+91 98765 43210",
      "mockOtp": "123456"
    }
  }
  ```

### 2.2 `POST /auth/verify`
Validates the submitted OTP and returns user profile data with mock session token.
- **Request Body:**
  ```json
  {
    "phone": "+91 98765 43210",
    "otp": "123456",
    "role": "volunteer"
  }
  ```
- **Response (200 OK):**
  ```json
  {
    "success": true,
    "data": {
      "token": "mock-jwt-token-vol-1",
      "user": {
        "id": "u-vol-1",
        "name": "Riya Sharma",
        "role": "volunteer",
        "language": "en",
        "unitId": "unit-jaipur-1",
        "status": "active"
      }
    }
  }
  ```

### 2.3 `GET /me`
Retrieves currently authenticated user profile.
- **Headers:** `x-user-id: u-vol-1`
- **Response (200 OK):** User object.

---

## 3. Help Requests

### 3.1 `GET /requests`
Returns list of help requests. Supports filtering by query parameters `status` and `seniorId`.
- **Query Params:** `?status=pending` (optional)
- **Response (200 OK):**
  ```json
  {
    "success": true,
    "data": [
      {
        "id": "req-1",
        "seniorId": "u-sen-1",
        "seniorName": "Asha Devi",
        "service": "company",
        "date": "Tomorrow, 10:00 AM",
        "time": "10:00 AM",
        "location": "14-B, Doctors Colony, Bapu Nagar, Jaipur",
        "distanceKm": 2.4,
        "status": "pending",
        "notes": "Chai and poetry discussion",
        "createdAt": "2026-10-28T09:00:00.000Z"
      }
    ]
  }
  ```

### 3.2 `POST /requests`
Creates a new elder help request.
- **Access:** Roles `senior`, `family`, `unit_admin`, `trust_admin`
- **Request Body:**
  ```json
  {
    "service": "hospital_visit",
    "date": "Friday, 9:00 AM",
    "time": "9:00 AM",
    "location": "SMS Hospital OPD, Jaipur",
    "notes": "Accompaniment for routine cardiac checkup"
  }
  ```
- **Response (201 Created):** Created `HelpRequest` object.

### 3.3 `POST /requests/:id/accept`
Commits a volunteer to fulfill a pending request. Atomically transitions request status to `matched` and generates an `accepted` visit record.
- **Access:** Roles `volunteer`, `unit_admin`, `trust_admin`
- **Response (200 OK):**
  ```json
  {
    "success": true,
    "data": {
      "request": { "id": "req-1", "status": "matched" },
      "visit": {
        "id": "vis-1",
        "requestId": "req-1",
        "status": "accepted",
        "visitCode": "TBI-4821"
      }
    }
  }
  ```

### 3.4 `POST /requests/:id/cancel`
Cancels an open or matched request.
- **Request Body:** `{ "reason": "Senior recovered / plans changed" }`

---

## 4. Visit Lifecycle & State Machine

### 4.1 `POST /visits/:id/arrive`
Marks volunteer arrival at the senior's destination. Generates a per-visit 4-digit check-in OTP with a 15-minute expiration window.
- **Access:** Roles `volunteer`, `unit_admin`, `trust_admin`
- **Response (200 OK):**
  ```json
  {
    "success": true,
    "data": {
      "id": "vis-1",
      "status": "arrived",
      "arrivedAt": "2026-10-28T14:32:00.000Z",
      "otpExpiresAt": "2026-10-28T14:47:00.000Z",
      "message": "Arrival recorded. Verification code dispatched to senior."
    }
  }
  ```

### 4.2 `GET /visits/:id/otp`
Retrieves the 4-digit check-in code for the visit.
- **Security Guard:** **Rejects volunteers with `403 Forbidden`**. Permitted strictly for `senior` (own visit) or `family` (if senior has granted DPDP consent).
- **Response (200 OK):**
  ```json
  {
    "success": true,
    "data": {
      "otp": "4817",
      "expiresAt": "2026-10-28T14:47:00.000Z",
      "attemptsRemaining": 3
    }
  }
  ```

### 4.3 `POST /visits/:id/verify-otp`
Volunteer submits the visit reference code and the senior's OTP. Transitions state to `in_progress` and records the exact start timestamp `checkInAt`.
- **Access:** Roles `volunteer`, `unit_admin`
- **Request Body:**
  ```json
  {
    "visitCode": "TBI-4821",
    "otp": "4817"
  }
  ```
- **Response (200 OK):**
  ```json
  {
    "success": true,
    "data": {
      "id": "vis-1",
      "status": "in_progress",
      "checkInAt": "2026-10-28T14:35:00.000Z"
    }
  }
  ```

### 4.4 `POST /visits/:id/cancel`
Permits cancellation **strictly before `in_progress`** (states `accepted`, `on_the_way`, `arrived`).
- **Request Body:** `{ "reason": "Volunteer vehicle breakdown" }`
- **Response (200 OK):** Transitions visit to `cancelled`, reverts parent request to `pending`, and notifies senior.

### 4.5 `POST /visits/:id/checkout`
Volunteer completes the visit. Atomically records check-out timestamp, logs duration, saves notes/rating, and creates a credit ledger entry.
- **Request Body:**
  ```json
  {
    "durationMinutes": 60,
    "rating": 5,
    "notes": "Pleasant conversation and assisted with evening tea"
  }
  ```
- **Response (200 OK):**
  ```json
  {
    "success": true,
    "data": {
      "visit": { "id": "vis-1", "status": "completed", "checkOutAt": "2026-10-28T15:35:00.000Z" },
      "creditsAwarded": 1,
      "newBalanceHours": 13
    }
  }
  ```

### 4.6 `POST /visits/:id/concern`
Submits a non-urgent eldercare observation to the unit administrator.
- **Request Body:** `{ "concern": "Senior mentioned feeling dizzy during the morning walk" }`

---

## 5. Time Credit Ledger

### 5.1 `GET /credits`
Retrieves wallet summary and chronological transaction ledger for authenticated user.
- **Response (200 OK):**
  ```json
  {
    "success": true,
    "data": {
      "balanceHours": 13,
      "earnedHours": 13,
      "giftedHours": 0,
      "receivedHours": 0,
      "entries": [
        {
          "id": "tx-1",
          "userId": "u-vol-1",
          "hours": 1,
          "type": "earned",
          "relatedVisitId": "vis-1",
          "timestamp": "2026-10-28T15:35:00.000Z",
          "note": "Completed company visit with Asha Devi"
        }
      ]
    }
  }
  ```

### 5.2 `POST /credits/gift`
Transfers banked time credits to another registered user.
- **Request Body:**
  ```json
  {
    "recipientPhone": "+91 98765 00001",
    "hours": 2,
    "note": "Gift for elderly aunt's care"
  }
  ```

---

## 6. Donations (80G Tax Exemption)

### 6.1 `POST /donations`
Processes a financial contribution and generates an official Form 10BE tax exemption receipt.
- **Request Body:**
  ```json
  {
    "donorName": "Rajesh Verma",
    "amount": 2500,
    "paymentMethod": "upi",
    "pan": "ABCDE1234F"
  }
  ```
- **Response (201 Created):**
  ```json
  {
    "success": true,
    "data": {
      "receiptNo": "TBI-80G-2026-5819",
      "donorName": "Rajesh Verma",
      "amount": 2500,
      "eligible80GExemption": 1250,
      "panMasked": "ABCDE****F",
      "createdAt": "2026-10-28T14:40:00.000Z"
    }
  }
  ```

---

## 7. Unit Admin Management

### 7.1 `GET /admin/summary`
Retrieves aggregate unit operational metrics.
- **Access:** Roles `unit_admin`, `trust_admin`
- **Response (200 OK):**
  ```json
  {
    "success": true,
    "data": {
      "unitId": "unit-jaipur-1",
      "unitName": "Jaipur Central Community Unit",
      "membersCount": 24,
      "hoursServed": 348,
      "visitsThisMonth": 42,
      "pendingRequests": 3
    }
  }
  ```

### 7.2 `GET /admin/members`
Lists all registered users in the unit.
- **Access:** Roles `unit_admin`, `trust_admin`

### 7.3 `POST /admin/members/batch`
Batch imports members from validated CSV records.
- **Access:** Roles `unit_admin`, `trust_admin`
- **Request Body:** `{ "members": [ ... ] }`

### 7.4 `PATCH /admin/members/:id/status`
Updates member status (`pending`, `active`, `suspended`).

---

*Document Draft — Subject to formal review and adoption by Time Bank of India Trust.*
