# Time Bank of India (TBI) — App Store & Play Store Release Checklist

> **Status:** Release Management Guide — **To be confirmed with TBI Trust**  
> **Target Stores:** Google Play Store (Android) & Apple App Store (iOS)  
> **Framework:** React Native 0.88 / Expo SDK 58 Managed Workflow via EAS Build

---

## 1. Google Play Store Submission Checklist

### 1.1 Developer Account & Organization Setup
- [ ] Register a **Google Play Developer Organization Account** in the legal name of *"Time Bank of India Trust"*.
- [ ] Complete Google Play Developer Identity Verification (requires Trust registration certificate, authorized trustee PAN, and utility bill for address verification).
- [ ] Provide a public legal physical address and dedicated support email (`support@timebankofindia.org`).

### 1.2 Android Platform & Target API Requirements
- [ ] Target API Level: Must target **Android 14 (API Level 34)** or higher.
- [ ] 64-bit compliance: Verified automatically by Expo Application Services (EAS Build).
- [ ] Android App Bundle (`.aab`): Use EAS Build (`eas build --platform android`) to generate optimized dynamic delivery bundles.

### 1.3 Google Play Data Safety Section Declarations
When filling out the Google Play Data Safety form in Play Console, declare:

| Category | Data Type | Collected | Shared | Ephemeral | Purpose |
| :--- | :--- | :---: | :---: | :---: | :--- |
| **Location** | Approximate Location | Yes | Yes (Volunteers) | No | Nearby request discovery |
| **Location** | Precise Location (GPS) | Optional | No | **Yes** (Memory only) | In-visit navigation map pin |
| **Personal Info** | Name, Phone Number | Yes | No | No | Account verification, safety |
| **Personal Info** | Emergency Contacts | Yes | No | No | 112 emergency dispatch |
| **Financial Info** | Donation Amount | Yes | No | No | 80G tax receipt generation |
| **Audio** | Voice / Microphone | Optional | No | **Yes** (Memory only) | Speech-to-text request drafting |

> **Critical Note on Location Permissions:** Declare strictly **Foreground Location** (`ACCESS_COARSE_LOCATION` and `ACCESS_FINE_LOCATION`). Do **NOT** request Background Location (`ACCESS_BACKGROUND_LOCATION`), as this triggers onerous Google Play Policy audits and is not required for the prototype.

### 1.4 Reviewer Testing Credentials
Provide Google reviewers with dedicated mock credentials in the Play Console App Access section:
- **Phone Number:** `+91 98765 43210`
- **Verification OTP:** `123456`
- **Role:** Volunteer (`Riya Sharma`) & Senior Citizen (`Asha Devi`)
- Include instructions detailing the 3-minute visit flow and mock coordinates in Jaipur.

---

## 2. Apple App Store Submission Checklist

### 2.1 Apple Developer Program & Nonprofit Fee Waiver

Apple grants a **100% annual fee waiver ($99/year exemption)** for qualifying non-profit organizations, accredited educational institutions, and government entities.

#### Steps to Claim Apple Nonprofit Fee Waiver for TBI Trust:
1. **Obtain D-U-N-S Number:**
   - Request a free 9-digit D-U-N-S Number from Dun & Bradstreet for *"Time Bank of India Trust"*. The legal entity name and physical address must match trust registration records exactly.
2. **Enroll as an Organization:**
   - Log into Apple Developer using an Apple ID associated with the official organization domain (`admin@timebankofindia.org`).
   - Select **Organization** enrollment (do not enroll as an Individual).
   - Enter the D-U-N-S Number and confirm legal authority as a Founder / Trustee.
3. **Request the Fee Waiver:**
   - During the enrollment checkout, choose the option: *"Request Fee Waiver for Non-Profit Organization"*.
   - Upload official Indian tax-exemption and non-profit documentation:
     - Valid **Section 12A Registration Certificate** issued by the Indian Income Tax Department.
     - Valid **Section 80G Approval Order**.
     - Registered **Trust Deed** or Certificate of Incorporation under the Indian Trusts Act, 1882.
     - Organization PAN Card.
4. **Approval Confirmation:**
   - Apple evaluates non-profit status within 5 to 7 business days. Upon approval, annual developer fees are waived permanently.

---

### 2.2 App Store Review Guidelines Compliance

- [ ] **Guideline 5.1.1 (Data Collection & Privacy):**
  - Hosted Privacy Policy URL must be accessible publicly without logins or geo-blocks.
  - App must provide an in-app **Account Deletion** option (already implemented in `ProfileSettingsScreen.tsx`).
- [ ] **Guideline 5.1.2 (Permission Purpose Strings):**
  Ensure all permission descriptions in `app.json` / `Info.plist` provide clear, user-centric justifications:
  - `NSLocationWhenInUseUsageDescription`: *"Time Bank of India uses your location strictly to display nearby elder assistance requests and provide walking directions during an active visit."*
  - `NSMicrophoneUsageDescription`: *"Time Bank of India uses your microphone to let seniors dictate help requests via speech-to-text. No audio recordings are ever stored."*
- [ ] **Guideline 2.1 (App Completeness):**
  Remove any internal developer debug menus before submitting the production binary.
- [ ] **Guideline 3.2.2 (Unacceptable Business Models - Donations):**
  Charitable donations through the app must link to an authorized non-profit entity. If digital donations are accepted directly on iOS, Apple guidelines require using an external web browser view or compliant payment processor (e.g. Razorpay/UPI web redirect) rather than Apple In-App Purchase.

---

## 3. Pre-Submission Asset & Build Preparation

| Asset / Parameter | Requirement Specification | Current Status |
| :--- | :--- | :--- |
| **App Icon** | 1024 × 1024 px PNG (no alpha/transparency), square | Configured in `assets/images/icon.png` |
| **Adaptive Icon (Android)** | 432 × 432 px foreground with `#1B365D` background | Configured in `assets/images/android-icon-foreground.png` |
| **Splash Screen** | 1242 × 2436 px responsive splash screen | Configured in `assets/images/splash-icon.png` |
| **Google Maps API Key** | Restricted API key injected via `EAS Secrets` | Kept out of repository; native deep link fallback active |
| **Privacy Policy URL** | Live public web URL | Draft created at `docs/privacy-policy.md` |
| **Support URL** | Dedicated web support landing page | Draft placeholder configured |

---

*Checklist Draft — To be confirmed with Time Bank of India Trust deployment team.*
