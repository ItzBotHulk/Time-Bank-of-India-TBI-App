# Time Bank of India (TBI) — Manual Test Cases (v1.3)

This document specifies comprehensive manual test cases for the **Prototype v1.3 Quick Wins**:
- Impact stats, milestone badges, impact card generator, and Certificate of Service.
- Read Aloud text-to-speech accessibility and privacy allowlist.
- Post-visit thank-you notes, volunteer gratitude journal, and hide controls.
- Admin Community Impact Report, small-count suppression (`<5`), browser A4 print styling, and CSV dataset export.
- Single source of truth parity across operations console, impact reports, and time credit ledger.

---

## Test Execution Summary Matrix

| ID | Title | Priority | Category | Expected Result |
| :--- | :--- | :--- | :--- | :--- |
| **TC-V1.3-001** | Impact Stats Calculation & Hero Metrics | High | Mobile / Impact | Displays total hours (h & m), completed visits, elders helped, months active |
| **TC-V1.3-002** | Milestone Badges & Progress Hint | High | Mobile / Impact | Full-color earned badges; locked badges show progress hint; zero competitive ranking |
| **TC-V1.3-003** | Impact Card Generator & System Sharing | High | Mobile / Share | Clean card with first name only; never reveals senior identities; system share sheet |
| **TC-V1.3-004** | Certificate of Service Eligibility Gating | Critical | Mobile / Cert | Enabled for eligible volunteers (>=10h); disabled with explanation for new volunteers |
| **TC-V1.3-005** | Printable A4 Certificate & Disclaimers | High | Mobile / Cert | TBI letterhead, sample disclaimer, signatory placeholder text, Save as PDF & Share |
| **TC-V1.3-006** | Read Aloud Senior Screen Announcement | High | Accessibility | Speaker button (≥48dp) reads safe screen content in English & Hindi; stops on exit |
| **TC-V1.3-007** | Read Aloud Security Allowlist Filtering | Critical | Privacy | Rejects codes, OTPs, PINs, PAN, Aadhaar, phone numbers, and street addresses |
| **TC-V1.3-008** | Voice Settings Speed & Missing Voice Warning | Medium | Accessibility | Speed toggle (Normal 1.0x, Slow 0.75x); friendly hint and button hidden if Hindi voice missing |
| **TC-V1.3-009** | Post-Visit Thank-You Note Submission | High | Senior / Gratitude | 4 preset messages, 200 character custom limit, 1 note per visit rule enforced |
| **TC-V1.3-010** | Volunteer Thank-You Inbox & Hide Control | High | Volunteer / Profile | Volunteer receives note; can hide note from impact view; warm empty state |
| **TC-V1.3-011** | Admin Impact Report Filters & URL Sync | High | Admin Web | Segmented date range and unit scoping persist in URL query parameters |
| **TC-V1.3-012** | Admin Impact KPI Tiles & Rule Summary | High | Admin Web | 5 KPI tiles with delta indicators; deterministic rule-based summary paragraph |
| **TC-V1.3-013** | Monthly Trend SVG Chart & Service Share | Medium | Admin Web | Pure SVG bar chart and service breakdown progress bars without heavy dependencies |
| **TC-V1.3-014** | Unmet Needs Table & Dual Text+Color Badges | High | Admin Web | Pincode gap indicators use text AND color (High Gap, Balanced, Surplus) |
| **TC-V1.3-015** | Privacy by Design Small-Count Suppression | Critical | Privacy | Any metric count between 1 and 4 is strictly masked as `<5` |
| **TC-V1.3-016** | Zero-Dependency A4 Browser Print & CSV | High | Admin Web | Clean A4 print layout via `@media print`; multi-section CSV dataset export |
| **TC-V1.3-017** | Single Source of Truth Parity Check | Critical | Parity / Ledger | Impact report hours/visits match dashboard summary and volunteer wallet balances |
| **TC-V1.3-018** | Demo Reset Baseline Restoration | High | Ops / Admin | `POST /admin/reset-demo` restores baseline seeds, verifications, and lockouts |

---

## Detailed Test Specifications

### TC-V1.3-001: Impact Stats Calculation & Hero Metrics
- **Screen**: Volunteer Profile > "My impact" (`ImpactScreen.tsx`)
- **Preconditions**: Logged in as Riya Sharma (`u-vol-1`, 18 completed hours).
- **Steps**:
  1. Open Profile tab and tap the **"My impact"** row (or tap "View impact" in Wallet).
  2. Observe the Impact Screen Hero section.
  3. Change app language to Hindi in Profile and reopen Impact screen.
- **Expected Result**:
  - Hero displays 18 hours (18 h 0 m), 6 completed visits, 4 distinct elders helped, and 3 months active.
  - In Hindi, labels correctly display: कुल घंटे (18 घं 0 मि), पूरी की गई यात्राएं (6), बुजुर्गों की मदद की (4), सक्रिय महीने (3).
  - No text clipping occurs at 1.3x font scale or 360x640 resolution.

### TC-V1.3-002: Milestone Badges & Progress Hint
- **Screen**: Impact Screen (`ImpactScreen.tsx`)
- **Preconditions**: User has 18 hours completed.
- **Steps**:
  1. Scroll down to the **"Milestone Badges"** grid.
  2. Inspect earned badges and locked badges.
  3. Inspect the **"Next Milestone"** banner.
- **Expected Result**:
  - Earned badges (First Visit, Bronze 10h) render in full color with gold/bronze badges and checkmarks.
  - Locked badge (Silver 25h) renders muted with a progress indicator: *"7 h to go"*.
  - Next milestone card highlights: *"Next: Silver 25h (72% complete)"*.
  - **Zero Leaderboards**: No volunteer rankings, percentiles, or comparisons with other volunteers exist on the screen.

### TC-V1.3-003: Impact Card Generator & System Sharing
- **Screen**: Impact Screen (`ImpactScreen.tsx`)
- **Preconditions**: Volunteer on Impact screen.
- **Steps**:
  1. Tap the **"Share my impact"** button.
  2. Observe the generated impact card preview.
  3. Tap **"Share Card"** to trigger the system share sheet.
- **Expected Result**:
  - Generated card features the official TBI Trust logo, volunteer's first name only (*Riya*), 18 hours, 6 visits, 4 elders helped, and the tagline: *"Time given with care"* (*"स्नेह से दिया गया समय"* in Hindi).
  - Footer displays the prototype notice: *"Sample data • Timebank India prototype"*.
  - Senior names, street addresses, and phone numbers are completely omitted.
  - Native OS share sheet opens with the card image/PDF.

### TC-V1.3-004: Certificate of Service Eligibility Gating
- **Screen**: Impact Screen (`ImpactScreen.tsx`)
- **Preconditions**: Test as Riya Sharma (18h) and test as a new volunteer (0h).
- **Steps**:
  1. Open Impact screen as Riya Sharma.
  2. Observe the **"Certificate of service"** button state.
  3. Switch to a new volunteer with 0 completed visits.
  4. Observe the button state.
- **Expected Result**:
  - For Riya Sharma (≥10 hours): Button is active and enabled.
  - For new volunteer (<10 hours): Button is disabled with helper explanation: *"Available after 10 hours"* (*"10 घंटे पूरे होने के बाद उपलब्ध"*).

### TC-V1.3-005: Printable A4 Certificate & Disclaimers
- **Screen**: Impact Screen > Certificate Modal (`ImpactScreen.tsx`)
- **Preconditions**: Eligible volunteer (Riya Sharma).
- **Steps**:
  1. Tap **"Certificate of service"**.
  2. Observe the A4 certificate layout and typography.
  3. Tap **"Save as PDF"** / **"Share Certificate"**.
- **Expected Result**:
  - Displays TBI letterhead, volunteer name, verified hours (18 hours), service period (Aug 2026 – Oct 2026), local unit (Jaipur Central Unit), issue date, and sample certificate number (`TBI-CERT-2026-0001`).
  - Contains mandatory signatory placeholder: `[Authorised signatory: to be added by TBI]`.
  - Prominently displays legal disclaimer: *"Sample certificate: not official until approved by TBI"*.
  - `expo-print` generates standard printable A4 document.

### TC-V1.3-006: Read Aloud Senior Screen Accessibility
- **Screen**: Senior Simple Home, Ask for Help, Request Status, Visit Details, Volunteer Details, SOS Explanation
- **Preconditions**: Senior active role, app language in Hindi and English.
- **Steps**:
  1. Navigate to Senior Simple Home.
  2. Locate the **"Listen / सुनें"** button in the header (≥48dp touch target with speaker icon).
  3. Tap **"Listen"**.
  4. Tap **"Stop"** while audio is playing.
  5. Tap **"Listen"** and immediately navigate to another screen.
- **Expected Result**:
  - Tapping **"Listen"** reads the screen's key title and primary instructions aloud via `expo-speech` in the selected language.
  - While speaking, button toggles to **"Stop / रोकें"** with stop square icon.
  - Tapping **"Stop"** halts speech immediately.
  - Leaving the screen automatically cancels speech playback without hanging the audio engine.

### TC-V1.3-007: Read Aloud Security Allowlist Filtering
- **Screen**: Read Aloud Service (`readAloudAllowlist.ts`)
- **Preconditions**: Backend and mobile security test suite.
- **Steps**:
  1. Pass strings containing visit code (`TBI-4821`), OTP (`123456`), quick login PIN (`1234`), PAN (`ABCDE1234F`), Aadhaar (`1234 5678 9012`), phone number (`+91 98765 43210`), or house address (`House No. 14-B, Doctors Colony`).
  2. Pass safe screen guidance strings in English and Hindi.
- **Expected Result**:
  - All sensitive codes, credentials, phone numbers, and addresses are rejected with `allowed: false` and violation logged.
  - Safe screen instructions pass with `allowed: true`.
  - Tested and verified in automated suite `tests/readAloudAllowlist.test.ts`.

### TC-V1.3-008: Voice Settings Speed & Missing Voice Warning
- **Screen**: Profile > "Voice & Read Aloud" (`VoiceSettingsScreen.tsx`)
- **Preconditions**: Logged into mobile app.
- **Steps**:
  1. Navigate to Profile > Voice & Read Aloud.
  2. Switch between **Normal Speed (1.0x)** and **Slow Speed (0.75x)**.
  3. Tap **"Test Voice"** to hear sample announcement.
  4. If device lacks Hindi TTS voice data, inspect the warning card.
- **Expected Result**:
  - Slow speed is clearly described as recommended for senior elders for clearer cadence.
  - Testing voice plays sample greeting at the configured speed.
  - If Hindi voice is missing, app displays friendly guidance in English and Hindi on how to install Hindi voice in phone settings, and safely hides the Hindi Read Aloud button to prevent garbled English-voice synthesis.

### TC-V1.3-009: Post-Visit Thank-You Note Submission
- **Screen**: Visit History / Visit Completion Screen
- **Preconditions**: Completed visit between senior (Asha Devi) and volunteer (Riya Sharma).
- **Steps**:
  1. As senior, open completed visit details.
  2. Tap **"Say thank you / धन्यवाद कहें"**.
  3. In bottom sheet, select one of the 4 preset messages or type a custom note.
  4. Type over 200 characters to verify counter gating.
  5. Tap **"Send Thank-You Note"**.
  6. Attempt to send a second note for the same visit.
- **Expected Result**:
  - Bottom sheet displays 4 presets in English and Hindi with character counter `(X/200)`.
  - Text input prevents or blocks input exceeding 200 characters.
  - Tapping send dispatches note, displays confirmation toast, and notifies the volunteer.
  - Attempting to send a second note is rejected by backend (HTTP 400: *"A thank-you note has already been submitted for this visit"*).

### TC-V1.3-010: Volunteer Thank-You Inbox & Hide Control
- **Screen**: Impact Screen > Thank-You Notes Section (`ImpactScreen.tsx`)
- **Preconditions**: Logged in as volunteer Riya Sharma.
- **Steps**:
  1. Open Impact Screen.
  2. Scroll to the **"Heartfelt Thank-You Notes"** section.
  3. Tap the **"Hide note"** toggle on a note.
  4. Verify the note is removed from the visible impact view.
- **Expected Result**:
  - Received thank-you notes display with senior first name, visit date, and warm text.
  - Tapping **"Hide note"** updates the note status via `PATCH /thank-you/:id/hide` and removes it from the volunteer's public impact view.
  - If volunteer has no notes, a warm empty state appears.
  - **Admin Privacy**: Admin web portal never displays thank-you note messages; only aggregate counts are exposed.

### TC-V1.3-011: Admin Impact Report Filters & URL Sync
- **Screen**: Admin Operations Console > "Impact Report" (`ImpactPage.tsx`)
- **Preconditions**: Admin portal running at `http://localhost:5173`.
- **Steps**:
  1. Click **"Impact Report"** in the sidebar navigation.
  2. Select period: **"Last 3 Months"**.
  3. As Trust Admin, select unit: **"Delhi South Unit"**.
  4. Refresh the browser.
- **Expected Result**:
  - URL updates dynamically to `http://localhost:5173/?tab=impact&range=last_3_months&unit=unit-delhi-1`.
  - On page reload, the selected filters are restored exactly from the URL parameters without losing state.

### TC-V1.3-012: Admin Impact KPI Tiles & Rule Summary
- **Screen**: Impact Report (`ImpactPage.tsx`)
- **Preconditions**: Viewing Jaipur Central Unit.
- **Steps**:
  1. Inspect the 5 KPI tiles: Hours Served, Completed Visits, Seniors Helped, Active Volunteers, Median Match Time.
  2. Read the executive summary paragraph directly below the filters.
- **Expected Result**:
  - KPI tiles show: 138 Hours, 64 Visits, 42 Seniors Helped, 28 Active Volunteers, 24m Median Match Time.
  - Each tile displays period delta badge (e.g. `↑ +18.5%`).
  - Executive summary is deterministic and rule-based: *"Over the specified period, the Jaipur Central Unit delivered 138 hours of voluntary assistance across 64 completed visits, directly supporting 42 senior citizens with the care of 28 verified community volunteers..."*. Zero ungrounded AI claims.

### TC-V1.3-013: Monthly Trend SVG Chart & Service Share
- **Screen**: Impact Report (`ImpactPage.tsx`)
- **Preconditions**: Impact report loaded.
- **Steps**:
  1. Inspect the Monthly Trends panel.
  2. Inspect the Visits by Service Category panel.
- **Expected Result**:
  - Pure SVG monthly trend bar chart renders 3 months (August: 32h / 14v, September: 48h / 22v, October: 58h / 28v).
  - Service breakdown progress bars show: Companionship (31 visits, 48%), Errands (18 visits, 28%), Hospital Visits (9 visits, 14%), Tech Help (6 visits, 9%).
  - Total visits across services equals 64 visits (100% mathematical consistency).

### TC-V1.3-014: Unmet Needs Table & Dual Text+Color Badges
- **Screen**: Impact Report (`ImpactPage.tsx`)
- **Preconditions**: Impact report loaded.
- **Steps**:
  1. Scroll down to the **"Unmet Needs by Pincode"** table.
  2. Inspect the Gap Status column.
- **Expected Result**:
  - Table lists pincodes (302015 Bapu Nagar, 302017 Malviya Nagar, 302004 Adarsh Nagar, 302020 Mansarovar).
  - Gap indicators use **both clear text and accessible colors** (never color alone):
    - `⚠️ High Gap: More volunteers needed` (Amber border, warning icon).
    - `✓ Balanced: Adequate coverage` (Green border, check icon).
    - `ℹ️ Volunteer Surplus` (Blue border, info icon).

### TC-V1.3-015: Privacy by Design Small-Count Suppression
- **Screen**: Impact Report (`ImpactPage.tsx`) & API endpoint `GET /admin/impact`
- **Preconditions**: Data store with counts between 1 and 4.
- **Steps**:
  1. Inspect open requests and volunteer counts in the Unmet Needs table.
  2. Inspect unassigned requests count.
- **Expected Result**:
  - Any count between 1 and 4 is strictly masked and rendered as `"<5"`.
  - A prominent Privacy by Design notice appears: *"🔒 Privacy by Design: Counts under 5 are masked as <5 for privacy protection (TBI Privacy by Design)"*.
  - Prevents deductive re-identification of elders in small localities.

### TC-V1.3-016: Zero-Dependency A4 Browser Print & CSV
- **Screen**: Impact Report (`ImpactPage.tsx`)
- **Preconditions**: Desktop web browser.
- **Steps**:
  1. Click **"Save as PDF / Print"**.
  2. Inspect the browser print preview modal.
  3. Close print preview and click **"Export CSV"**.
- **Expected Result**:
  - Print preview removes sidebar, header search, filter buttons, and action buttons.
  - Page displays formal TBI Trust header, scope, generation timestamp, prepared-by text, bordered tables, and confidential footer: *"Time Bank of India Trust (REGD) • Confidential Operational Audit • Prototype report using sample data"*.
  - Export CSV downloads `tbi-impact-report-[unit]-[timestamp].csv` containing structured sections for KPIs, Monthly Trends, Service Shares, and Pincode Gaps.

### TC-V1.3-017: Single Source of Truth Parity Check
- **Screen**: Admin Dashboard vs. Impact Report vs. Volunteer Wallets
- **Preconditions**: Test automated parity suite `backend/tests/impactParity.test.ts`.
- **Steps**:
  1. Compare Jaipur unit hoursServed and visitsThisMonth in `dataStore.getAdminSummary('unit-jaipur-1')` with `AdminImpactService.getAdminImpactReport()`.
  2. Complete an active visit in dataStore and re-query both endpoints.
- **Expected Result**:
  - Baseline: Dashboard `hoursServed` (138) equals Impact Report `totalHours` (138).
  - Baseline: Dashboard `visitsThisMonth` (64) equals Impact Report `totalVisits` (64).
  - After completing a 2-hour visit: Dashboard `hoursServed` increments to 140, Impact Report `totalHours` increments to 140, volunteer wallet increments by +2 hours.
  - Zero divergence across all three representations.

### TC-V1.3-018: Demo Reset Baseline Restoration
- **Screen**: Admin Operations Console / API
- **Preconditions**: Any test mutations, checked out visits, or locked PIN accounts.
- **Steps**:
  1. Send `POST /admin/reset-demo` or click "Reset Demo Data" in admin console.
  2. Inspect verification queues, PIN failure counters, and impact totals.
- **Expected Result**:
  - Endpoint returns HTTP 200 with `{ success: true, message: "Demo data reset successfully" }`.
  - Jaipur totals reset cleanly to 138 hours and 64 visits.
  - Riya Sharma's stats reset to 18 hours across 6 visits with 4 distinct seniors.
  - All security lockout counters are cleared.
