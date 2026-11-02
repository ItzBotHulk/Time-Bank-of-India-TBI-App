# TBI Comprehensive Quality Assurance Defect Catalog

**Generated**: Phase 1 QA Pass  
**Harness**: Automated Playwright + Local Chrome Harness (`scripts/capture-qa-screenshots.js`)  
**Evidence Base**:  
- Admin: 45 Screenshots (`1920x1080`, `1366x768`, `narrow_375x812`) in `docs/qa-screens/before/admin/`  
- Mobile: 84 Screenshots (`360x800` & `412x915`, EN & HI, text scales 1.0 & 1.3) in `docs/qa-screens/before/mobile/`  
- Guard Scripts: `scripts/check-i18n-usage.js`, `scripts/check-design-tokens.js`

---

## Executive Defect Summary Table

| Category | Defect Title | Severity | Affected Components / Screens | Screenshot Evidence |
|---|---|---|---|---|
| **Defect 1** | Inconsistent horizontal padding (< 20dp) | High | `Screen.tsx`, `VolunteerHomeScreen`, `SeniorSimpleHomeScreen`, `WalletScreen` | `mob_05_volunteer_home_360x800_en_scale1.0.png` |
| **Defect 2** | Cramped / truncated header with fighting icons & role pills | High | `Header.tsx`, `ScreenHeader.tsx`, `VolunteerHomeScreen`, `SeniorSimpleHomeScreen`, `FamilyHomeScreen` | `mob_05_volunteer_home_360x800_en_scale1.0.png`, `mob_10_senior_home_412x915_hi_scale1.3.png` |
| **Defect 3** | Multiple Listen buttons on single screen | Medium | `SeniorSimpleHomeScreen.tsx`, `ReadAloudButton.tsx` | `mob_10_senior_home_360x800_en_scale1.0.png` |
| **Defect 4** | Missing i18n keys falling back to dotted strings (`verification.verifiedByTbi`, `verification.gatingDesc`) | Critical | `VerificationScreen.tsx`, `NotificationsScreen.tsx`, `en.json`, `hi.json` | Guard output: `check-i18n-usage.js` |
| **Defect 5** | Contradicting visit status text ("Visit in progress" with "Not started" & "Checked in at 4:02 PM") | Critical | `VisitScreen.tsx`, `ArrivalScreen.tsx`, `MapScreen.tsx` | `mob_13_in_progress_visit_360x800_en_scale1.0.png` |
| **Defect 6** | Forbidden service names ("Phone help", "Request Call") & concept inconsistencies | High | `NearbyRequestsScreen.tsx`, `SeniorSimpleHomeScreen.tsx`, `VolunteerHomeScreen.tsx`, `DashboardPage.tsx` | `test_senior_home.png`, `admin_01_dashboard_1920x1080.png` |
| **Defect 7** | Pre-selected default user inputs looking like user selection | Medium | `LoginScreen.tsx` (hardcoded phone `9833344556`) | `mob_02_login_otp_360x800_en_scale1.0.png` |
| **Defect 8** | Tab bar floating/undocked covering bottom content | Critical | `NavigationTabBar.tsx`, `Screen.tsx`, all tab root screens | `mob_05_volunteer_home_360x800_en_scale1.0.png`, `mob_06_nearby_requests_360x800_en_scale1.0.png` |
| **Defect 9** | Truncated status badges and clipped action buttons | High | `Header.tsx`, `NearbyRequestsScreen.tsx`, `WalletScreen.tsx` | `mob_06_nearby_requests_360x800_en_scale1.0.png` |
| **Defect 10** | Redundant repetitive wording in title and badge | Low | `VerificationScreen.tsx` ("Recommended" badge + "Verify with DigiLocker (Recommended)") | `test_verification_screen.png` |
| **Defect 11** | Incomplete empty & loading states on filter zero results | Medium | `NearbyRequestsScreen.tsx`, `WalletScreen.tsx` | `mob_06_nearby_requests_360x800_en_scale1.0.png` |
| **Defect 12** | Input fields covered by software keyboard on small viewports | High | `Screen.tsx`, `LoginScreen.tsx`, `RegisterScreen.tsx` | `mob_02_login_otp_360x800_en_scale1.0.png` |
| **Defect 13** | Hindi text clipped under text scale 1.3 (`वरिष्ठ नागरिक...`, `सत्यापि...`) | High | `Header.tsx`, `SeniorSimpleHomeScreen.tsx`, `VolunteerHomeScreen.tsx` | `mob_10_senior_home_412x915_hi_scale1.3.png` |
| **Defect 14** | Tap targets under 48dp on action buttons & icon pills | Medium | `Header.tsx`, `ScreenHeader.tsx`, `ReadAloudButton.tsx` | `mob_05_volunteer_home_360x800_en_scale1.0.png` |
| **Defect 15** | Admin inconsistent service labels ("Errands & Groceries", "Tech & Phone Help") | High | `DashboardPage.tsx` | `admin_01_dashboard_1920x1080.png` |
| **Defect 16** | Live visits map data consistency & privacy masking verification | High | `LiveVisitsPage.tsx`, `LiveVisitDrawer.tsx` | `admin_02_live_visits_1920x1080.png`, `admin_03_live_visit_drawer_1920x1080.png` |

---

## Detailed Defect Breakdown

### Defect 1: Screen Content Horizontal Padding
- **Observed Behavior**: `Screen.tsx` sets `paddingHorizontal: spacing.md` (16dp). Requirements strictly demand 20dp horizontal padding (`spacing.lg = 20`) on all primary screens so content does not touch edges.
- **Root Cause**: `Screen.tsx` lines 116, 120, 123 use `spacing.md` (16) instead of `spacing.lg` (20).
- **Remediation**: Update `Screen.tsx` default horizontal padding to `spacing.lg` (20dp).

### Defect 2: Cramped & Truncated Header
- **Observed Behavior**: In `VolunteerHomeScreen`, `SeniorSimpleHomeScreen`, and `FamilyHomeScreen`, the top header displays the user greeting ("Namaste Riya Sharma"), user avatar ("R"), notification bell, language pill ("हिंदी"), role switch pill ("Volunteer"), and an inline verification badge. The verification badge is immediately truncated into `"Verif..."` in English and `"वरि..."` / `"सत्यापि..."` in Hindi!
- **Root Cause**: `Header.tsx` attempts to place 5 interactive controls across a 360dp width row without adequate space.
- **Remediation**:
  - Restructure `Header.tsx`: Tab roots use one clean `AppHeader` (greeting on the left, single 48dp Listen button, notification bell, and avatar button on the right).
  - Move Language switcher and Role switcher into the Profile/Settings sheet or tap on Avatar/Header role chip, leaving the header clean and un-cramped.
  - Pushed screens show only the Back button and Title, never a secondary greeting header.

### Defect 3: Multiple Listen Buttons on One Screen
- **Observed Behavior**: In `SeniorSimpleHomeScreen`, there are two separate "Listen" buttons visible simultaneously—one beside "What help do you need?" and a second beside "Choose Service".
- **Root Cause**: Hardcoded `<ReadAloudButton>` components placed inside multiple child sections in `SeniorSimpleHomeScreen.tsx`.
- **Remediation**: Remove secondary inline read-aloud buttons. Provide exactly one 48dp Listen icon button in the header actions with full `accessibilityLabel`.

### Defect 4: Missing i18n Translation Keys Falling Back to Dotted Strings
- **Observed Behavior**: `scripts/check-i18n-usage.js` caught:
  - `verification.verifiedByTbi` (used in `NotificationsScreen.tsx:47`)
  - `verification.gatingDesc` (used in `NotificationsScreen.tsx:48`)
  Both keys are missing from `en.json` and `hi.json`, causing raw dotted translation strings to render on screen.
- **Root Cause**: Incomplete i18n dictionaries for verification gate strings.
- **Remediation**: Add explicit English and Hindi strings to `en.json` and `hi.json`. Additionally, update `i18n/index.ts` so that in the event of any missing key, it never displays a raw dotted string to the user.

### Defect 5: Contradicting Visit Status Text
- **Observed Behavior**: In `VisitScreen`, the top banner shows "VISIT IN PROGRESS", the central timer container shows "Time so far: Not started", the senior code box shows "[4] [8] [1] [7]", and the subtitle says "Checked in at 4:02 PM".
- **Root Cause**: Status label, timer display, and timestamps are independently hardcoded or not derived from the visit state machine.
- **Remediation**: Implement a single centralized helper `getVisitDisplayState(visit)` that derives the status badge text, active timer calculation, and timestamps directly from `visit.status` ('on_the_way' | 'arrived' | 'in_progress' | 'completed' | 'cancelled').

### Defect 6: Forbidden Service Names & Inconsistent Terminology
- **Observed Behavior**:
  - `NearbyRequestsScreen.tsx`: uses `'Request Call'` and `'Phone help'`.
  - `SeniorSimpleHomeScreen.tsx`: 4th service card displays "कॉल का अनुरोध" ("Request Call") with a phone icon.
  - `DashboardPage.tsx`: Visits by Service widget lists "Errands & Groceries" and "Tech & Phone Help".
- **Requirement**: The four services across the entire app are strictly:
  1. `Company` (साथ बिताना / Company)
  2. `Errands` (दैनिक काम / Errands)
  3. `Hospital visit` (अस्पताल यात्रा / Hospital visit)
  4. `Tech help` (तकनीकी सहायता / Tech help)
- **Remediation**: Purge all occurrences of "Phone help", "Request Call", "Tech & Phone Help", "Errands & Groceries" across mobile and admin. Replace with the 4 canonical service identifiers and icons.

### Defect 7: Pre-Selected Defaults Looking Like User Choices
- **Observed Behavior**: `LoginScreen.tsx` initializes `phoneNumber` to `'9833344556'`, which looks like a user choice was already made.
- **Remediation**: Initialize `phoneNumber` to `''` with a placeholder `98765 43210`. Keep the "Demo test accounts" quick-fill helper clearly labeled as demo tools below the form.

### Defect 8: Docked Tab Bar Covering Content
- **Observed Behavior**: In `VolunteerHomeScreen`, `NearbyRequestsScreen`, `SeniorSimpleHomeScreen`, and `WalletScreen`, the floating tab bar overlaps the bottom scroll content, cutting cards in half (e.g. "Accept" button cut off in `NearbyRequestsScreen`).
- **Root Cause**: The tab bar is floating with absolute positioning without sufficient `paddingBottom` on `Screen` scroll content.
- **Remediation**: Ensure the tab bar is cleanly docked at the bottom of the viewport, with `Screen.tsx` enforcing a calculated `paddingBottom` of `TAB_BAR_HEIGHT + insets.bottom + spacing.md`.

### Defect 9: Truncated Badges & Action Buttons
- **Observed Behavior**: In `NearbyRequestsScreen`, the service pill filter list clips at the right edge without clear scroll indication. In `VolunteerHomeScreen`, the verification badge clips to "Verif...".
- **Remediation**: Implement responsive badges with `flexShrink: 0`, and ensure horizontal pill lists have `showsHorizontalScrollIndicator={false}` and proper right padding.

### Defect 10: Redundant Repetitive Wording
- **Observed Behavior**: `VerificationScreen.tsx` displays a badge "Recommended" and card title "Verify with DigiLocker (Recommended)".
- **Remediation**: Keep "Recommended" badge on the card header; simplify card title to "Verify with DigiLocker".

### Defect 11: Empty and Loading States
- **Observed Behavior**: Filtering requests by a service with 0 items displays an empty white card rather than a friendly empty state with an icon and clear message.
- **Remediation**: Add a standardized `EmptyState` card with title, description, and "View all" action.

### Defect 12: Keyboard Covering Inputs
- **Observed Behavior**: On `narrow_375x812` viewports, focusing the phone number input in `LoginScreen` or notes in `VisitScreen` covers the primary action button.
- **Remediation**: Configure `KeyboardAvoidingView` behavior properly for web/mobile with `keyboardVerticalOffset` and `keyboardShouldPersistTaps="handled"`.

### Defect 13: Hindi Text Clipping Under Text Scale 1.3
- **Observed Behavior**: At text scale 1.3 in `hi` locale, strings like "वरिष्ठ नागरिक..." and "पहचान सत्यापन" break containers or wrap awkwardly.
- **Remediation**: Apply dynamic sizing and `numberOfLines={1}` with `ellipsizeMode="tail"` only where appropriate, and allow flex containers to expand naturally with `minHeight`.

### Defect 14: Tap Target Sizing (< 48dp)
- **Observed Behavior**: Icon buttons in the header (Listen, Bell, Language pill) have touch targets between 32dp and 36dp.
- **Remediation**: Wrap all interactive header controls in 48x48dp touch containers with centered icons and accessible hit slops (`hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}`).

### Defect 15: Admin Dashboard Service Labels
- **Observed Behavior**: `DashboardPage.tsx` shows "Errands & Groceries" and "Tech & Phone Help" in the Visits by Service widget.
- **Remediation**: Align all service names in `DashboardPage.tsx` with the 4 canonical services: "Company", "Errands", "Hospital visit", "Tech help".

### Defect 16: Live Visits Map / Privacy
- **Observed Behavior**: Verification that no raw coordinates or exact senior addresses are exposed in the Live Visits table or drawer. Masking of phone numbers to `+91 98••• ••210` must be confirmed.
- **Remediation**: Confirm phone number masking in `LiveVisitDrawer.tsx` while keeping `tel:` protocol link functional.

---

## Phase 1 Status
- **Guards Created & Verified**: `scripts/check-i18n-usage.js`, `scripts/check-design-tokens.js`
- **Harness Created & Verified**: `scripts/capture-qa-screenshots.js`
- **Screenshots Captured**: 129 total screenshots stored in `docs/qa-screens/before/`
- **Phase 1 Sign-Off**: Ready for Phase 2 Shared Foundation implementation.
