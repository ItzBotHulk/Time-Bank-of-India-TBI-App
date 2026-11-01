# Time Bank of India (TBI) — Manual Test Cases (v1.2)

This document specifies manual test cases for the **Verification Foundation & Multi-Role Architecture (Prototype v1.2)**.

---

## Test Execution Summary Matrix

| ID | Title | Priority | Category | Expected Result |
| :--- | :--- | :--- | :--- | :--- |
| **TC-V1.2-001** | Pincode Lookup & Unit Assignment | High | Signup | Locality dropdown populated; unit auto-resolved |
| **TC-V1.2-002** | Multi-Role Signup Selection | Critical | Signup | Multi-select checkboxes work without color reliance |
| **TC-V1.2-003** | Optional PIN Setup at Registration | Medium | Security | 4-digit PIN configured or skipped |
| **TC-V1.2-004** | Quick PIN Login & Mask Toggle | High | Auth | Logs in with 4-digit PIN; eye toggle unmasks digits |
| **TC-V1.2-005** | 5-Attempt PIN Lockout & Countdown | Critical | Security | 5th failure triggers 15-min lock with live timer |
| **TC-V1.2-006** | Forgot PIN OTP Fallback | High | Auth | Switches to OTP tab; verifies with SMS OTP |
| **TC-V1.2-007** | Profile Security PIN Management | Medium | Security | Change and remove PIN with confirmation |
| **TC-V1.2-008** | Header Role Switcher & Bottom Sheet | Critical | Roles | Instant role switch updates Home and tabs without logout |
| **TC-V1.2-009** | Role Switch Blocked During Visit | Critical | Gating | Alert blocks role change when visit is in progress |
| **TC-V1.2-010** | Profile > My Roles Management | High | Roles | Add role; remove role; last role cannot be removed |
| **TC-V1.2-011** | DigiLocker Simulated Verification | High | Verification | Simulated consent banner; auto-verifies; no gov logo |
| **TC-V1.2-012** | Manual ID Document Upload | High | Verification | Front/back upload; format & size checks; last 4 digits |
| **TC-V1.2-013** | Assisted Verification Request | Medium | Inclusion | Phone/in-person request logged for unit coordinator |
| **TC-V1.2-014** | Volunteer Acceptance Gating | Critical | Gating | Unverified volunteer blocked with "Verify Now" sheet |
| **TC-V1.2-015** | Senior Request Awaiting Verification | High | Gating | Senior request marked awaiting verification and hidden |
| **TC-V1.2-016** | Admin Verification Queue & Chips | High | Admin Web | Queue lists records with waiting-time chips (>24h amber, >48h red) |
| **TC-V1.2-017** | Admin Document Reveal & Audit Reason | Critical | Privacy | Reason mandatory; DocumentAccessLog records view |
| **TC-V1.2-018** | Document Viewer Watermark & Auto-Hide | High | Privacy | Watermark with admin name/time; 60s idle auto-hide; no download |
| **TC-V1.2-019** | Admin Checklist & Approval | Critical | Admin Web | All 4 points required; instantly unlocks volunteer mobile |
| **TC-V1.2-020** | Resubmission Request Loop | High | Verification | Admin reason banner shown on mobile; allows re-upload |
| **TC-V1.2-021** | Admin Rejection with Mandatory Reason | Medium | Admin Web | Reason required; status rejected; applicant notified |
| **TC-V1.2-022** | Unit Admin Scoping | Critical | Security | Jaipur admin sees only Jaipur records; Delhi blocked |
| **TC-V1.2-023** | Trust Admin Global View | High | Admin Web | Trust admin sees all units with unit column |
| **TC-V1.2-024** | Demo Reset Restores Seeds & Lockouts | High | Ops | All seeds, verification states, and lockouts reset |
| **TC-V1.2-025** | Trusted Circle 10-Person Maximum Limit | Critical | Inclusion | Adding 10 contacts succeeds; 11th blocked with clear full message |
| **TC-V1.2-026** | Trusted Circle Toggles & Senior Consent | High | Privacy | SOS alert toggle default ON; Visit status blocked without senior consent |
| **TC-V1.2-027** | SOS Circle Dispatch & Admin Privacy | Critical | Safety | SOS alerts trusted circle; Admin sees only count, never contact details |

---

## Detailed Manual Test Cases

### TC-V1.2-001: Pincode Lookup & Unit Assignment at Signup
- **Preconditions**: User is on registration Details step (`RegisterScreen.tsx`).
- **Steps**:
  1. Enter 6-digit Jaipur pincode `302015`.
  2. Observe locality field and unit indicator.
  3. Change pincode to Delhi `110017`.
- **Expected Result**:
  - For `302015`, locality dropdown shows *"Bapu Nagar, Bajaj Nagar, Gandhi Nagar"* and displays *"Your unit: Jaipur Central Unit (sample)"*.
  - For `110017`, locality shows *"Hauz Khas, Malviya Nagar"* and unit updates to *"South Delhi Unit"*.
  - Invalid pincodes show friendly error *"Pincode must be 6 digits"*.

---

### TC-V1.2-002: Multi-Role Signup Selection
- **Preconditions**: User is on registration Roles step.
- **Steps**:
  1. Tap **Senior Citizen**. Observe checkbox.
  2. Tap **Volunteer**.
  3. Tap **Family Member**.
  4. Attempt to proceed with 0 roles selected.
- **Expected Result**:
  - Checkbox state shows explicit `✓ Selected` tag and checkmark icon, not relying on color alone.
  - Multiple roles can be selected simultaneously.
  - "Continue" button is disabled if 0 roles are selected.
  - Admin role is never offered.

---

### TC-V1.2-003: Optional Quick PIN Setup at Registration
- **Preconditions**: User reaches registration Finish step.
- **Steps**:
  1. Observe the "Set up Quick PIN (Optional)" card.
  2. Enter 4-digit PIN `5678` and confirm `5678`.
  3. Tap "Save PIN & Finish".
  4. Alternatively, tap "Skip for now".
- **Expected Result**:
  - Entering mismatching PINs displays *"PINs do not match"*.
  - Non-numeric or `< 4` digits are rejected.
  - Successfully saving sets `hasPin = true` on the account.
  - Skipping proceeds to Home without setting a PIN.

---

### TC-V1.2-004: Quick PIN Login & Mask Toggle
- **Preconditions**: User is on sign-in screen (`LoginScreen.tsx`).
- **Steps**:
  1. Tap the **Quick PIN** segmented control tab.
  2. Enter registered phone number `+91 98333 44556` (Kailash Chand).
  3. Enter 4-digit PIN `1234` across the 4 box inputs.
  4. Tap the eye icon to toggle show/hide.
  5. Tap "Sign In with PIN".
- **Expected Result**:
  - Digits mask by default (`●●●●`). Tapping the eye reveals digits (`1234`).
  - Input auto-advances between boxes.
  - User is authenticated immediately and lands on Home.
  - Zero PIN characters are printed in terminal logs.

---

### TC-V1.2-005: 5-Attempt PIN Lockout & Countdown
- **Preconditions**: User is on Quick PIN login tab.
- **Steps**:
  1. Enter phone `+91 98333 44556` and incorrect PIN `0000`. Tap Sign In.
  2. Repeat incorrect PIN entry 4 more times (5 total attempts).
  3. Observe error message after 5th attempt.
  4. Attempt a 6th login with correct PIN `1234`.
- **Expected Result**:
  - Attempts 1–4 show generic error: *"Incorrect PIN or phone number not found"*.
  - 5th attempt locks the account for 15 minutes.
  - Displays countdown banner: *"Account temporarily locked. Try again in {seconds}s or use OTP."*
  - Subsequent attempts are rejected with lockout notice until timer expires or OTP is used.

---

### TC-V1.2-006: Forgot PIN OTP Fallback
- **Preconditions**: User is on Quick PIN login tab or locked out.
- **Steps**:
  1. Tap **"Forgot PIN? Use OTP"** link.
  2. Enter OTP `123456`.
- **Expected Result**:
  - Segmented control switches to Phone OTP tab.
  - User logs in successfully via OTP bypassing PIN lockout.

---

### TC-V1.2-007: Profile Security PIN Management
- **Preconditions**: User is logged in; navigates to Profile > Settings > Security & Quick PIN.
- **Steps**:
  1. If PIN is set, tap "Change PIN". Enter old PIN `1234`, new PIN `5678`, confirm `5678`.
  2. Tap "Remove PIN". Confirm deletion in alert dialog.
- **Expected Result**:
  - Changing PIN updates hash and salt.
  - Removing PIN clears stored credentials and sets status to "Not configured".
  - Subsequent PIN login attempts for this user return generic 401.

---

### TC-V1.2-008: Header Role Switcher & Bottom Sheet
- **Preconditions**: Dual-role user Kailash Chand logged in (roles: Senior, Volunteer).
- **Steps**:
  1. Observe Header active role chip: shows *"Senior"* and swap icon.
  2. Tap the role chip.
  3. Observe bottom sheet: lists *"Senior (active ✓)"* and *"Volunteer"*.
  4. Tap **Volunteer**.
- **Expected Result**:
  - Bottom sheet closes.
  - Header updates to *"Volunteer"*.
  - Tab navigation and Home layout switch to Volunteer mode immediately without logout.
  - Active role preference persists across reloads.

---

### TC-V1.2-009: Role Switch Blocked During Visit
- **Preconditions**: Volunteer is on active visit (`in_progress` or transit).
- **Steps**:
  1. Tap the header role switch chip while visit is ongoing.
- **Expected Result**:
  - Role switching is blocked.
  - Toast/alert displays: *"Cannot switch roles while a visit is in progress. Please complete or cancel the active visit first."*

---

### TC-V1.2-010: Profile > My Roles Management
- **Preconditions**: User is on Profile > Settings > My Roles.
- **Steps**:
  1. Tap "+ Add Role" and select **Family Member**.
  2. Observe role list: now shows Senior, Volunteer, Family Member.
  3. Tap trash icon on Family Member. Confirm removal.
  4. Attempt to remove remaining roles down to 0.
- **Expected Result**:
  - Adding Volunteer prompts verification flow if unverified.
  - Family Member is added and removed cleanly.
  - Attempting to remove the last role is blocked with message: *"At least one role is required. The last role cannot be removed."*

---

### TC-V1.2-011: DigiLocker Simulated Verification
- **Preconditions**: User opens Verification screen; selects "Verify with DigiLocker".
- **Steps**:
  1. Review the consent screen.
  2. Check for simulation banner: *"Simulated: no connection to DigiLocker"*.
  3. Verify that NO official government or DigiLocker logos appear.
  4. Tap "Allow".
  5. Observe loading indicator, then success view.
- **Expected Result**:
  - Consent screen lists shared data, purpose, and validity in TBI design tokens.
  - 1.5-second simulated loading state completes.
  - Status transitions to `verified`.
  - Volunteer task acceptance unlocks.

---

### TC-V1.2-012: Manual ID Document Upload & Validation
- **Preconditions**: User selects "Upload ID photos".
- **Steps**:
  1. Select ID Type: Aadhaar.
  2. Enter last 4 digits `7890`.
  3. Upload front side using camera or sample gallery image.
  4. Try uploading a `.exe` or file `> 5MB`.
  5. Try uploading two "front" sides.
  6. Upload back side. Tap Submit.
- **Expected Result**:
  - Non-numeric or `< 4` digits in last-4 field shows error.
  - Invalid mime types or files `> 5MB` rejected with clear error.
  - Duplicate document sides rejected.
  - Valid front and back thumbnails display with "View", "Replace", and "Remove".
  - Submission moves record status to `in_review`.

---

### TC-V1.2-013: Assisted Verification Request
- **Preconditions**: Member without smartphone or documents selects "Get help from my unit admin".
- **Steps**:
  1. Select Assistance Mode: "In-Person Visit" or "Phone Call".
  2. Select Preferred Time: "Morning", "Afternoon", or "Evening".
  3. Add optional note: *"Landmark: Near Shiva Temple"*.
  4. Tap "Submit Request".
- **Expected Result**:
  - Request logged with method `assisted_by_admin` and status `in_review`.
  - Toast confirms submission and notifies that the unit coordinator will reach out.
  - Record appears in admin verification queue.

---

### TC-V1.2-014: Volunteer Acceptance Gating
- **Preconditions**: Volunteer Ravi Verma (`u-vol-ravi`, status: unverified/resubmission) logged in.
- **Steps**:
  1. Open Nearby Requests.
  2. Tap **"Accept Request"** on any open request.
- **Expected Result**:
  - Request is NOT accepted (button is not dead).
  - Bottom sheet opens with title *"Identity Verification Required"*.
  - Explains: *"Volunteers must complete identity verification before accepting visits to ensure elder safety."*
  - Has a visible *"Verify Now"* button that deep-links directly to the Verification flow.

---

### TC-V1.2-015: Senior Request Awaiting Verification
- **Preconditions**: Senior Meena Sharma (`u-sen-meena`, status: `in_review`) logged in.
- **Steps**:
  1. Post a new companionship help request.
  2. Switch to verified volunteer Riya Sharma (`u-vol-1`).
  3. Check open requests feed.
- **Expected Result**:
  - Request status is created as `awaiting_verification`.
  - Senior sees banner: *"Your request has been posted. It will reach volunteers after your unit coordinator verifies your identity."*
  - Request is hidden from volunteer open pool until Meena is verified.

---

### TC-V1.2-016: Admin Verification Queue & Chips
- **Preconditions**: Logged into Admin Web (`http://localhost:5173`) as Unit Admin (`u-adm-1`).
- **Steps**:
  1. Click **"Verification"** in the sidebar (badge shows pending count).
  2. Review queue table columns: Person, Roles, Pincode & Locality, Method, Submitted, Waiting Time, Status.
  3. Apply filters by Status, Role, and Method.
- **Expected Result**:
  - Waiting time chip displays:
    - `< 24 hours`: Gray chip with exact hours.
    - `24–48 hours`: Amber chip with warning icon and text.
    - `> 48 hours`: Red chip with alert icon and text.
  - Queue shows empty state when no matching records found.

---

### TC-V1.2-017: Admin Document Reveal & Audit Reason
- **Preconditions**: Admin clicks a queue row to open the detail drawer.
- **Steps**:
  1. Inspect the Documents section. Observe blurred thumbnails.
  2. Click **"Reveal"**.
  3. In the modal, leave reason empty and click Confirm.
  4. Select reason *"Identity check"* and confirm.
- **Expected Result**:
  - Thumbnails are heavily blurred (`filter: blur(10px)`) before reveal.
  - Reveal modal requires selecting/entering an audit reason (*"Identity check"*, *"Re-check"*, *"Dispute"*).
  - Confirming without reason is blocked.
  - Confirming writes a `DocumentAccessLog` entry capturing admin ID, timestamp, and reason.

---

### TC-V1.2-018: Document Viewer Watermark & Auto-Hide
- **Preconditions**: Document revealed in Admin Web drawer.
- **Steps**:
  1. Observe the document viewer overlay.
  2. Check for download button.
  3. Leave screen idle for 60 seconds.
- **Expected Result**:
  - Viewer displays translucent watermark diagonally: `{Admin Name} • {Timestamp}`.
  - Small honest note is present: *"Note: Screenshots cannot be fully prevented by web browsers."*
  - No download button is rendered.
  - After 60 seconds of inactivity, document re-blurs automatically.

---

### TC-V1.2-019: Admin Checklist & Approval
- **Preconditions**: Admin is reviewing an `in_review` record in the drawer.
- **Steps**:
  1. Check the 4 verification checklist items:
     - Name matches profile
     - Photo is clear
     - Document not expired
     - Details legible
  2. Click **"Approve"**.
  3. On applicant's mobile app, observe status card.
- **Expected Result**:
  - Approving requires all 4 checklist items ticked or an override note.
  - Decision updates record status to `verified`.
  - Applicant receives in-app notification.
  - Applicant's mobile screen reflects verified status on next 10-second poll or pull-to-refresh.
  - Volunteer task acceptance unlocks immediately.

---

### TC-V1.2-020: Resubmission Request Loop
- **Preconditions**: Admin is reviewing a record with blurry photos.
- **Steps**:
  1. In Decision section, click **"Request Resubmission"**.
  2. Select reason chip *"Photo is blurry"* and add note *"Please capture in bright daylight"*.
  3. Click Submit.
  4. Open applicant's mobile app.
- **Expected Result**:
  - Status moves to `needs_resubmission`.
  - Applicant's Home and Profile verification cards turn amber: *"Needs Resubmission"*.
  - Tapping card opens upload screen with admin's reason shown at the top.
  - Re-uploading returns record to `in_review` queue.

---

### TC-V1.2-021: Admin Rejection with Mandatory Reason
- **Preconditions**: Admin reviews fraudulent or non-compliant submission.
- **Steps**:
  1. Click **"Reject"**.
  2. Attempt to submit with empty reason.
  3. Enter reason: *"Document does not match applicant identity"*. Click Submit.
- **Expected Result**:
  - Rejection requires non-empty reason.
  - Status moves to `rejected`.
  - Applicant sees clear rejection status and next-step contact guidance.

---

### TC-V1.2-022: Unit Admin Scoping
- **Preconditions**: Logged in as Jaipur Central Unit Admin (`u-adm-1`, unit: `unit-jaipur-1`).
- **Steps**:
  1. View the Verification Queue.
  2. Search for Delhi user Pooja Malhotra (`u-vol-delhi-1`).
  3. Attempt to access Delhi document via API `POST /admin/verification/ver-delhi-1/document/.../reveal`.
- **Expected Result**:
  - Only Jaipur unit members appear in queue.
  - Delhi users do not appear.
  - Direct API access to another unit's documents returns `403 Forbidden: Access denied. Unit admins can only access documents from their own unit.`

---

### TC-V1.2-023: Trust Admin Global View
- **Preconditions**: Logged in as Trust Admin (`u-trust-1`, role: `trust_admin`).
- **Steps**:
  1. Navigate to Verification Queue.
  2. Observe table columns and filters.
- **Expected Result**:
  - Table includes a dedicated **Unit** column.
  - Queue displays verification records across all operational units (Jaipur, Delhi, etc.).
  - Can filter by specific unit or view all.

---

### TC-V1.2-024: Demo Reset Restores Seeds & Lockouts
- **Preconditions**: Multiple verifications submitted, approved, rejected, and accounts locked out.
- **Steps**:
  1. In Admin Web, click "Reset Demo Data" (or `POST /admin/reset-demo`).
  2. In mobile app, tap "Reset Demo Data".
  3. Check user verification states and PIN lockouts.
- **Expected Result**:
  - Seed records restored:
    - Ravi Verma: `needs_resubmission`
    - Meena Sharma: `in_review`
    - Riya Sharma: `verified`
    - Asha Devi: `verified`
    - Kailash Chand: `verified` (dual-role senior + volunteer, PIN `1234`)
  - All ephemeral uploaded files cleared.
  - PIN lockouts and attempt counters reset to 0.

---

### TC-V1.2-025: Trusted Circle 10-Person Maximum Limit Enforcement
- **Preconditions**: User logged in as Senior Citizen or Volunteer on mobile.
- **Steps**:
  1. Navigate to Profile > Trusted Circle (or tap *"Manage Trusted Circle"*).
  2. Observe the count badge (e.g. `1 / 10 contacts`).
  3. Add contacts until the count reaches 10.
  4. Attempt to add an 11th contact.
- **Expected Result**:
  - Contacts 1 through 10 are added successfully with Name, Phone, and Relationship.
  - Upon reaching 10, the *"Add Trusted Contact"* button is disabled and a prominent amber banner displays: *"Trusted circle is full (maximum 10 contacts). Remove a contact to add a new person."*
  - Backend returns HTTP 400 with `CIRCLE_LIMIT_REACHED` if attempted programmatically.

---

### TC-V1.2-026: Trusted Circle Toggles & Senior Consent Requirement
- **Preconditions**: Senior has configured Trusted Circle contacts.
- **Steps**:
  1. Open Trusted Circle screen.
  2. For a contact, observe *"Receive Emergency SOS Alerts"* (default ON) and toggle it off/on.
  3. Attempt to turn ON *"See Visit Status"* when Senior's visit sharing consent is OFF under Privacy & Consent.
  4. Enable visit sharing consent in Profile > Privacy & Consent, then return and toggle *"See Visit Status"*.
  5. Tap the invite status pill to toggle between *"Pending"* and *"Accepted"*.
  6. Tap *"Remove"* on a contact and observe the confirmation dialog.
- **Expected Result**:
  - SOS alerts toggle functions independently (default ON).
  - *"See Visit Status"* is blocked with a friendly warning toast when senior consent is not granted.
  - When senior consent is active, visit status sharing can be toggled ON.
  - Invite state displays *"Pending"* or *"Accepted"* badges.
  - Removing a contact requires explicit confirmation with Cancel and Confirm actions.

---

### TC-V1.2-027: SOS Circle Dispatch & Admin Privacy Protection
- **Preconditions**: Senior triggers SOS from the SOS screen; Admin opens Members page on web.
- **Steps**:
  1. In Mobile app, navigate to SOS screen and trigger Emergency Community SOS.
  2. Verify the recipients section on the SOS screen and check notification logs.
  3. Open Admin Web > Members and open the detail drawer for the senior.
  4. Check network payload of `GET /admin/members`.
- **Expected Result**:
  - SOS dispatches mock alerts to all circle members with *"Receive Emergency SOS Alerts"* enabled.
  - Family consent linking continues to alert family members.
  - Admin Web drawer shows *"Trusted Circle: X Contacts Registered"*.
  - Admin Web NEVER shows contact names, phone numbers, or relationships (payload contains `trustedCircleCount`, with `emergencyContacts` stripped).


