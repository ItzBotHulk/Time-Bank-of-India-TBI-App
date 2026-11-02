# Time Bank of India (TBI) — Complete Screen & Component Inventory

**Document Version**: 1.0.0  
**Phase**: Phase 0 — Full Surface Inventory (Mobile App & Admin Console)  
**Date**: November 2, 2026  
**Auditor**: Senior Mobile & Web Engineer (QA Lead)

---

## 1. Inventory Summary

This inventory covers every user-facing surface, screen, tab, modal, bottom sheet, and slide-over drawer across both the **Mobile Application (Expo / React Native)** and the **Admin Web Console (React / Vite)**.

| Surface Area | Primary Screens | Modals / Bottom Sheets / Drawers | Sub-states & Variations | Total Distinct Views |
| :--- | :---: | :---: | :---: | :---: |
| **Mobile App (Core & Auth)** | 6 | 4 | 22 | 32 |
| **Mobile App (Senior Mode)** | 2 | 5 | 16 | 23 |
| **Mobile App (Volunteer Flow)** | 6 | 8 | 28 | 42 |
| **Mobile App (Family View)** | 2 | 4 | 12 | 18 |
| **Mobile App (Settings & Utility)** | 6 | 6 | 20 | 32 |
| **Admin Web Console** | 10 | 12 | 34 | 56 |
| **TOTAL** | **32** | **39** | **132** | **203** |

---

## 2. Mobile Application Inventory

### 2.1 Authentication, Welcome & Onboarding
| View ID | Name / File | Type | Reached By | States to Verify | Known Potential Defects to Guard Against |
| :--- | :--- | :---: | :---: | :--- | :--- |
| **MOB-01** | `WelcomeSplashScreen.tsx` | Full Screen | Guest | Default, Language toggled (EN/HI) | Content touching edges (<20dp), clipped logo, missing 48dp touch targets on language pill. |
| **MOB-02** | `LoginScreen.tsx` (Phone OTP) | Tab / Screen | Guest | Empty input, Typing phone, OTP sent, Invalid OTP error, Resend timer | Keyboard covering primary CTA button, raw translation keys, stacked bilingual labels. |
| **MOB-03** | `LoginScreen.tsx` (Quick PIN) | Tab / Screen | Guest | Empty 4 boxes, Typing PIN, Invalid PIN, 5-attempt lockout warning | Digit boxes clipping on 360dp, missing accessibility labels on PIN dots, raw error strings. |
| **MOB-04** | `RegisterScreen.tsx` (Step 1: Phone/Name) | Full Screen | Applicant | Empty, Validated, Error on blank | Input field clipped by keyboard, missing error states, inconsistent card radii. |
| **MOB-05** | `RegisterScreen.tsx` (Step 2: Pincode/Locality) | Full Screen | Applicant | Locality dropdown open, Validated Jaipur/Delhi, Invalid pincode | Long locality text wrapping awkwardly, missing loading spinner on pincode lookup. |
| **MOB-06** | `RegisterScreen.tsx` (Step 3: Role Choice) | Full Screen | Applicant | Senior selected, Volunteer selected, Family selected | Pre-selected default that looks like user choice, role chip cut off. |
| **MOB-07** | `RegisterScreen.tsx` (Step 4: Consent) | Full Screen | Applicant | Ticked, Unticked with validation error | Checkbox tap target under 48dp, text touching right edge. |
| **MOB-08** | `RoleSelectionScreen.tsx` | Full Screen | Applicant | 3 Role cards | Missing loading state on continue button, inconsistent card border/shadow tokens. |
| **MOB-09** | `RoleSwitcherModal.tsx` | Modal | Authenticated | Normal switcher, Blocked during active visit warning | Close button missing 48dp target, dark heavy overlay, text overflow. |

### 2.2 Senior Citizen Mode (Simple High-Contrast Interface)
| View ID | Name / File | Type | Reached By | States to Verify | Known Potential Defects to Guard Against |
| :--- | :--- | :---: | :---: | :--- | :--- |
| **MOB-10** | `SeniorSimpleHomeScreen.tsx` | Root Tab | Senior | Idle, Verified badge, Non-urgent support visible | Header cramped (greeting vs bell vs avatar), "Non-urgent support" sitting under tab bar. |
| **MOB-11** | Senior Ask for Help Bottom Sheet | Bottom Sheet | Senior | 4 Service tiles (Company, Errands, Hospital visit, Tech help) | Forbidden "Phone help" or "Request call" wording, tiles clipping right edge, Hindi font truncation. |
| **MOB-12** | `SpeakRequest.tsx` (Voice Request Modal) | Modal | Senior | Listening animation, Editable speech result, Clear button | Double Listen buttons, unlabeled mic icon, audio storage claims. |
| **MOB-13** | Senior Active Request Card | Card / In-screen | Senior | Pending matching, Volunteer matched, Volunteer on the way, Arrived | Contradicting status text ("In progress" vs "Not started"), raw keys. |
| **MOB-14** | Senior Doorstep Security Code View | Modal / Card | Senior | 4 Large 42pt digits (`4817`), Instructions | Wrong wording (must be "Your visit code"), text touching screen margins. |
| **MOB-15** | Senior Cancel Request Dialog | Dialog | Senior | Confirm cancellation, Keep request | Secondary button hard to tap, missing confirmation dialog heading. |
| **MOB-16** | Coordinator Call Confirmation | Dialog | Senior | Call Jaipur Coordinator (`tel:+919876500001`), Dismiss | Target under 48dp, tel link malformed. |

### 2.3 Volunteer Interface & Complete Visit Flow
| View ID | Name / File | Type | Reached By | States to Verify | Known Potential Defects to Guard Against |
| :--- | :--- | :---: | :---: | :--- | :--- |
| **MOB-17** | `VolunteerHomeScreen.tsx` | Root Tab | Volunteer | Empty (new volunteer), Active visit hero card, Quick stats | Header cramped, tab bar labels clipped, inconsistent elevation cards. |
| **MOB-18** | `NearbyRequestsScreen.tsx` | Screen / Tab | Volunteer | Populated list, Empty locality, Filter chips | Pushed screen showing duplicate greeting header, approximate area not displayed. |
| **MOB-19** | Request Detail Modal | Modal | Volunteer | Service details, Approximate area, Double-tap accept lock | Exact address revealed before acceptance (privacy leak), double-tappable Accept button. |
| **MOB-20** | `LocationConsentSheet.tsx` | Bottom Sheet | Volunteer | What is shared, Who sees it, Why, When it stops | Missing Hindi strings, terms touching edges, consent switch under 48dp. |
| **MOB-21** | Volunteer Verification Gating Sheet | Bottom Sheet | Unverified Vol | Gating notice, "Verify identity now", "Do this later" | Dead buttons, missing navigation to verification flow. |
| **MOB-22** | `MapScreen.tsx` | Full Screen | Volunteer | Route preview, "On the way" active, Simulated movement | Back button missing, tab bar floating, raw coordinates shown, Google Maps deep link broken. |
| **MOB-23** | Map Cancel Visit Confirmation Modal | Modal | Volunteer | Input reason, Confirm cancel, Resume travel | Input covered by keyboard on small screen, cancellation allowed after start. |
| **MOB-24** | `ArrivalScreen.tsx` (Address Check) | Full Screen | Volunteer | Destination address check, Proceed to OTP | Text truncation, missing 20dp padding. |
| **MOB-25** | `ArrivalScreen.tsx` (Doorstep OTP) | Full Screen | Volunteer | 4 Digit boxes, Partial entry, Wrong code, Locked (3 attempts) | Digit boxes clipping on 360dp, wrong wording (must say "Enter code"), resend disabled timer missing. |
| **MOB-26** | `VisitScreen.tsx` (In-Progress Visit) | Full Screen | Volunteer/Senior | Live timer running, Service details, Masked senior phone | Contradicting status ("Not started" + timer), SOS button missing, timer resetting on backgrounding. |
| **MOB-27** | Visit Emergency SOS Overlay | Modal | Vol/Sen/Family | Call 112 direct, Call coordinator, Alert admin, Cancel | Red box overwhelming, button targets under 48dp, missing accessibility labels. |
| **MOB-28** | Visit Report a Concern Modal | Modal | Volunteer/Senior | Concern category, Details input, Submit concern | Keyboard blocking Submit, missing loading spinner, non-urgent confused with SOS. |
| **MOB-29** | Visit Checkout & Rating Sheet | Bottom Sheet | Volunteer | Elapsed minutes, Star rating, Notes, Complete visit | Double checkout glitch, credits math disagreement with ledger. |

### 2.4 Time Credit Wallet & Recognition
| View ID | Name / File | Type | Reached By | States to Verify | Known Potential Defects to Guard Against |
| :--- | :--- | :---: | :---: | :--- | :--- |
| **MOB-30** | `WalletScreen.tsx` | Root Tab | Volunteer | Balance card, Transactions list, Empty state | Header cramped, balance math not matching ledger entries, tab bar hidden. |
| **MOB-31** | Gift Credits Modal | Modal | Volunteer | Recipient input, Amount selector, Overdraft error | Negative/zero gift permitted, recipient phone unmasked, keyboard covers Gift button. |
| **MOB-32** | Wallet Transaction Filter Sheet | Bottom Sheet | Volunteer | All, Earned, Gifted, Transferred | Filter chips clipped on right, radio buttons under 48dp. |
| **MOB-33** | `ImpactScreen.tsx` | Screen | Volunteer | Hero stats, Badges grid, Certificate cards (all 6 states) | Pushed screen with duplicate header, badges clipped, missing "Jaipur Unit" parity. |
| **MOB-34** | Share Impact Card Modal | Modal | Volunteer | Card preview, Share image/PDF button | Card clipped on small screens, full volunteer last name exposed. |
| **MOB-35** | Certificate Preview Modal | Modal | Volunteer | Double border layout, Sample ribbon watermark, Print PDF | Sample ribbon missing, legal certificate claim made, download button broken. |
| **MOB-36** | Request Certificate Confirmation | Bottom Sheet | Volunteer | Summary card, Submit request, Close | Missing Hindi strings, double submit on tap. |
| **MOB-37** | `ThankYouBottomSheet.tsx` | Bottom Sheet | Senior/Family | 4 Presets, Custom text (200 char counter), Submit | Char counter overflow, duplicate thank-you per visit allowed. |

### 2.5 Faraway Family Member Mode
| View ID | Name / File | Type | Reached By | States to Verify | Known Potential Defects to Guard Against |
| :--- | :--- | :---: | :---: | :--- | :--- |
| **MOB-38** | `FamilyHomeScreen.tsx` | Root Tab | Family | Active visit card, Care history, Loved one summary | Digit boxes clipping on 360dp phone, DPDP consent revoked banner missing. |
| **MOB-39** | Family Request Care For Parent Modal | Modal | Family | Service select, Schedule, Notes, Submit | Senior identity obscured, keyboard covering inputs. |
| **MOB-40** | Family Visit Detail Modal | Modal | Family | Volunteer first name + initial, status, arrival time | Senior address leaked to unconsented family, full phone exposed. |

### 2.6 Settings, Verification, Notifications & Profile
| View ID | Name / File | Type | Reached By | States to Verify | Known Potential Defects to Guard Against |
| :--- | :--- | :---: | :---: | :--- | :--- |
| **MOB-41** | `ProfileSettingsScreen.tsx` | Root Tab | All roles | Profile summary, Language, Text size, PIN, DPDP toggles | Header cramped, tab bar docked improperly, logout without confirmation dialog. |
| **MOB-42** | Edit Profile Modal | Modal | All roles | Name input, Phone (read-only), Emergency contact | Phone editable, missing validation on name length. |
| **MOB-43** | Text Size Font Scale Slider Modal | Modal | All roles | Slider (1.0x to 1.3x), Sample text preview | Slider thumb under 48dp touch target, text wrapping breaks. |
| **MOB-44** | Quick PIN Setup / Change Modal | Modal | All roles | Old PIN (if set), New PIN, Confirm PIN | Plaintext PIN logged/exposed, error strings raw. |
| **MOB-45** | `VoiceSettingsScreen.tsx` | Screen | All roles | Speed chips (1.0x, 0.75x), Test voice button | TTS synthesizes English with Hindi text, no fallback guidance sheet. |
| **MOB-46** | `TrustedCircleScreen.tsx` | Screen | Senior/Family | Circle list, Add member button, Remove contact | List item under 48dp, add contact dialog missing phone validation. |
| **MOB-47** | Add Trusted Contact Modal | Modal | Senior/Family | Name, Phone, Relation, Submit | Phone without +91 validation, keyboard covers button. |
| **MOB-48** | `VerificationScreen.tsx` (Method Select)| Screen | Vol/Senior | DigiLocker (demo), Manual upload, Assisted | Heavy dark blocks, button labels truncated in Hindi. |
| **MOB-49** | DigiLocker Simulated Consent Modal | Modal | Vol/Senior | Synthetic consent text, Simulate DigiLocker | Real DigiLocker claim made, missing "Simulated" label. |
| **MOB-50** | Document Upload Screen | Screen | Vol/Senior | Document type, Front upload, Back upload, Last 4 digits | Unsupported mime types accepted, more than 4 digits allowed. |
| **MOB-51** | Verification Status Screen | Screen | Vol/Senior | In review waiting card, Verified badge, Resubmission required | Resubmission reason omitted, verified badge raw key. |
| **MOB-52** | `NotificationsScreen.tsx` | Screen | All roles | Segmented All vs Unread, Notification cards | Unread badge clipped, mark-all-as-read dead, tap action does nothing. |
| **MOB-53** | `DonateScreen.tsx` | Screen / Tab | All roles | Preset chips, Custom amount, 80G PAN input, Receipt | PAN unmasked by default, payment in English only, receipt lacks sample ribbon. |

---

## 3. Admin Web Console Inventory

### 3.1 Shell & Global Overlays
| View ID | Name / File | Type | Reached By | States to Verify | Known Potential Defects to Guard Against |
| :--- | :--- | :---: | :---: | :--- | :--- |
| **ADM-01** | `Sidebar.tsx` & `TopBar.tsx` | Global Shell | Admin | Unit Admin (Jaipur), Trust Admin (All units) | Unit name mismatch ("Jaipur Central Unit"), dropdown arrows misplaced, "API connected" indicator. |
| **ADM-02** | Shared Slide-Over `Drawer.tsx` | Overlay Component| Admin | Open, Closed, Narrow window (<640px) | Drawer rendered in document flow at bottom-left instead of fixed portal overlay at `document.body`. |
| **ADM-03** | Shared `Modal.tsx` | Modal Component | Admin | Open, Closed, Reduced motion | Missing focus trap, backdrop click fails to dismiss, scrolling parent page. |

### 3.2 Pages, Tables, Drawers & Modals
| View ID | Name / File | Type | Reached By | States to Verify | Known Potential Defects to Guard Against |
| :--- | :--- | :---: | :---: | :--- | :--- |
| **ADM-04** | `DashboardPage.tsx` | Main Page | Admin | KPI cards, Real-time visits feed, Service trend chart | Table without sticky header, duplicate refresh button, ungrounded trend numbers. |
| **ADM-05** | `LiveVisitsPage.tsx` (Radar Canvas) | Main Page | Admin | Interactive OSM radar, Fallback SVG canvas, Empty visits | Coordinates exposed on screen, senior full name exposed, missing signal-lost indicators. |
| **ADM-06** | Live Visit Detail Drawer | Slide Drawer | Admin | Volunteer contact, Status, Masked phone, Signal status | Raw coordinates (`lat, lng`) displayed, raw senior address exposed, unmasked phone. |
| **ADM-07** | Live Visit Check-in Nudge Modal | Modal | Admin | Nudge message, Confirm dispatch | Missing confirmation text, audit log not recorded. |
| **ADM-08** | Live Visit Access Audit Log Drawer | Slide Drawer | Admin | Admin name, Action, Timestamp | Sensitive data in log, pagination broken. |
| **ADM-09** | `CertificatesPage.tsx` (Requests Tab) | Tab / Page | Admin | Pending claims queue, Verify number search | Duplicate refresh button, table missing sticky header, "Hours transacted" instead of "Hours served". |
| **ADM-10** | `CertificatesPage.tsx` (Issued Tab) | Tab / Page | Admin | Issued certificates, Download PDF, Revoke button | Missing certificate preview, revoke button missing confirmation. |
| **ADM-11** | `CertificatesPage.tsx` (Closed Tab) | Tab / Page | Admin | Rejected claims, Revoked certificates, Grounds | Missing grounds text, date formatting inconsistent. |
| **ADM-12** | Certificate Claim Review Drawer | Slide Drawer | Admin | 4-point automated checklist, Override note, Preview | Drawer opening at bottom-left, checklist failing without override note validation, sticky footer missing. |
| **ADM-13** | Certificate Approve Confirmation Modal | Modal | Admin | Accredited hours snapshot, Confirm approve | Approval without passing checks, duplicate issuance. |
| **ADM-14** | Certificate Reject Claim Modal | Modal | Admin | Ground selector, Required reason text | Blank reason accepted, missing error feedback. |
| **ADM-15** | Certificate Revoke Modal | Modal | Admin | Grounds, Confirm revoke | Accidental click revocation without modal. |
| **ADM-16** | `MembersPage.tsx` | Main Page | Admin | Members table, Role filters, Search input | Table pagination broken, missing empty search state. |
| **ADM-17** | Member Profile Detail Drawer | Slide Drawer | Admin | Contact details, Verification info, Ledger history | Full PAN/Aadhaar displayed, suspend member button dead. |
| **ADM-18** | Member Suspend Confirmation Modal | Modal | Admin | Reason input, Confirm suspension | Suspended member still active in pool. |
| **ADM-19** | `VerificationPage.tsx` (Queue Table) | Main Page | Admin | Queue list, Waiting-time chips (Amber/Red) | Waiting chip missing text, unit filter leaking across units. |
| **ADM-20** | Verification Detail Drawer | Slide Drawer | Admin | Blurred document thumbnail, 4-point checklist | Document revealed automatically without audit reason, sticky footer missing. |
| **ADM-21** | Document Reveal Modal | Modal | Admin | Mandatory reason input, Confirm reveal | Empty reason accepted, 60s auto-hide countdown missing. |
| **ADM-22** | Verification Decision Modal | Modal | Admin | Approve / Request Resubmission / Reject | Resubmission reason chips missing, rejected without ground. |
| **ADM-23** | `RequestsPage.tsx` | Main Page | Admin | Requests table, Status filter, Single refresh button | Duplicate refresh button, exact house address visible before assignment. |
| **ADM-24** | Request Detail Drawer | Slide Drawer | Admin | Senior info, Service details, Volunteer match | Drawer position displaced, status badge styling mismatched. |
| **ADM-25** | `VisitsPage.tsx` | Main Page | Admin | Completed visit records, Rating, Hours | Hours format mismatch, table unscrollable. |
| **ADM-26** | Visit Log Detail Drawer | Slide Drawer | Admin | Arrival, check-in, checkout, Ledger link | Full address exposed, missing credit entry reference. |
| **ADM-27** | `DonationsPage.tsx` | Main Page | Admin | Donations list, 80G receipt button, Record donation | PAN unmasked in table, receipt download broken. |
| **ADM-28** | Form 10BE Donation Receipt Modal | Modal | Admin | A4 letterhead, Sample ribbon, Masked PAN, Print | Sample watermark missing, tax claim ungrounded. |
| **ADM-29** | `ReportsPage.tsx` | Main Page | Admin | Audit trail table, CSV export, Reset demo data | Table missing sticky header, CSV export corrupted. |
| **ADM-30** | CSV Import Validation Modal | Modal | Admin | File upload, Per-row validation preview | Invalid row accepted, error row unhighlighted. |
| **ADM-31** | Reset Demo Data Confirmation Modal | Modal | Admin | Warning notice, Confirm reset | Partial reset leaving orphaned active visits. |
| **ADM-32** | `ImpactPage.tsx` | Main Page | Admin | KPI tiles, Delivery trend, Unmet needs, Summary | Values $<5$ not masked, summary ungrounded AI claims, print styles broken. |

---

## 4. Defect Catalogue Cross-Reference Mapping

Every screen above must be audited and verified against the **16 Known Defect Categories**:
1. **Edge spacing**: Ensure $20\,\text{dp}$ horizontal margins via shared `Screen`.
2. **Cramped header**: Root tabs use single `AppHeader`; pushed screens show back button + title only.
3. **Listen buttons**: Exactly one $48\,\text{dp}$ Listen icon button with accessibility label.
4. **Raw keys**: Zero fallback keys (e.g. `verification.verifiedByTbi`).
5. **Contradicting status**: Single source of truth from visit state machine.
6. **Wording consistency**: "Company", "Errands", "Hospital visit", "Tech help", "Your visit code", "Jaipur Unit", "Hours served".
7. **Pre-selected defaults**: Unchosen radio/chips must not default to a choice.
8. **Tab bar docked**: Tab bar must be docked, non-overlapping, with ample bottom padding.
9. **Clipped badges & chips**: Multi-line wrapping or flex chips, no right-edge cutoff.
10. **Stacked bilingual labels**: Exactly one language at a time.
11. **Component states**: Loading spinner, empty state, and error message on all asynchronous flows.
12. **Keyboard safety**: `KeyboardAvoidingView` + `ScrollView` on all form screens.
13. **Hindi typography**: Noto Sans Devanagari font applied, line-height expanded to prevent vowel clipping.
14. **Accessibility**: Minimum $48\,\text{dp}$ hitSlop/touch targets, contrast ratio $\ge 4.5:1$, labels set.
15. **Admin drawers & modals**: Right-side fixed overlays via portal (`document.body`) with sticky footer.
16. **Expo Go badge**: Developer menu floating button documented in README to prevent avatar collision.
