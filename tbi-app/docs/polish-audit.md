# Time Bank of India (TBI) — Polish & Design Quality Audit
**Document**: `docs/polish-audit.md`  
**Stage**: STAGE 0 (Audit — No Code Changes)  
**Standard**: Consumer Mobile & Web Console Polish, WCAG AA Accessibility, Indian Civic Product Taste  

---

## Executive Summary

This audit assesses the Time Bank of India (TBI) mobile application and administrative web console against professional consumer-grade product standards. The application possesses a solid technical architecture and sound core flows (request, accept, map, visit timer, wallet, PIN login, verification, certificates, impact). However, multiple visual, textual, data, and interaction **"tells"** make parts of the interface read as template-generated rather than a cohesive product built by an experienced human team.

The goal of this audit is to catalogue every tell across all mobile screens and admin pages with exact severity ratings (High, Medium, Low) and concrete planned remediation steps.

---

## Top 10 Highest-Impact Problems Overall

1. **Stacked Bilingual Labels Across Mobile**  
   *Problem*: Strings such as `"भाषा (Language)"`, `"स्वयंसेवक (वॉलिंटियर)"`, `"डेमो ओटीपी (मॉक)"`, and `"शनि, शाम 4:00 • साथ बिताएँ (Company Visit)"` clutter the UI, doubling cognitive load and treating Hindi as a subordinate translation.  
   *Planned Fix*: Show strictly one language at a time driven by the language context. Hindi strings must use natural Devanagari idiom without English parentheticals.

2. **Marketing Buzzwords, Slogans & Filler Copy**  
   *Problem*: Phrases such as *"Thank you for empowering Indian seniors through Time Bank of India!"*, *"A community of mutual care and pure Seva"*, and *"Congratulations!"* read like AI-generated promotional copy.  
   *Planned Fix*: Replace with short, specific, calm, professional copy that simply states what the system did or what the user should do next.

3. **Emoji and Unicode Glyphs Used in Place of Vector Icons**  
   *Problem*: Characters such as `⚠️` in Trusted Circle warnings, `★` in visit history ratings, and `✓` in registration selection chips break visual consistency and cause rendering anomalies across Android versions.  
   *Planned Fix*: Replace all raw emoji/unicode glyphs with vector icons from the unified `@expo/vector-icons` family with consistent stroke weight, sizing, and colors.

4. **Developer/Tester Persona Clutter on Production-Facing Screens**  
   *Problem*: High-saturation test persona buttons rendered directly in the middle of `LoginScreen` and `ImpactScreen` make the app look like an internal debug harness rather than a real product.  
   *Planned Fix*: Re-architect the demo persona tester bar into a subtle, collapsed bottom-sheet helper or floating drawer that does not intrude on authentic user flows.

5. **Inconsistent Button Hierarchy & Oversized Saturated CTAs**  
   *Problem*: Equal-weight primary buttons competing side-by-side (e.g. "Ask for Help" and "Offer Help" on volunteer home) and oversized CTA blocks create visual noise.  
   *Planned Fix*: Enforce one clear primary action per screen. Subordinate actions must use clean outlined or tonal secondary treatments. Reserve red strictly for destructive or emergency triggers.

6. **Hardcoded Color Codes and Mixed Styling Constants**  
   *Problem*: Direct hex values (e.g. `#0D5C3A`, `#15803D`, `#DC2626`, `#F0FDF4`, `#FAF7F2`) and inline numeric paddings/radii are scattered across screen files instead of referencing theme tokens.  
   *Planned Fix*: Centralize every color, spacing unit (4pt scale), radius (12pt control, 16pt card, 24pt hero), and shadow into `theme/index.ts`. Eliminate magic numbers.

7. **Typography Contrast & Devanagari Line Height in Senior Mode**  
   *Problem*: Senior Simple Mode typography occasionally lacks sufficient line height (below 1.4x), resulting in clipped Devanagari vowel marks (*matras*) on smaller Android viewports.  
   *Planned Fix*: Enforce minimum 18sp body text in Senior Mode, minimum 16sp in standard mode, and relaxed line heights (minimum 26–28pt) for Devanagari to guarantee zero vertical clipping.

8. **Admin Dashboard Chart Palette and Visual Clutter**  
   *Problem*: Trend charts and service breakdowns use arbitrary multi-color palettes (green, dark green, emerald, lime) and oversized headings with filler subtitles.  
   *Planned Fix*: Unify charts into a single brand palette (calm teal with tonal tints). Use compact, dense tables with `font-variant-numeric: tabular-nums` and clean breadcrumb navigation.

9. **Suspiciously Round / Synthetic Numbers**  
   *Problem*: Round figures (1000, 2500, 5000 in donations; 140h, 64 visits without variance; identical 5.0 ratings) feel simulated and undermine credibility.  
   *Planned Fix*: Calibrate data to culturally authentic, realistic Indian numbers (e.g., ₹1,100, ₹2,100, ₹5,100 for contributions; realistic 4.8 / 4.9 ratings; authentic local locality names like Bapu Nagar, Malviya Nagar, Tilak Nagar).

10. **Lack of Polished Micro-Interactions and Skeleton States**  
    *Problem*: Several lists abruptly pop into view without skeleton placeholders. Buttons lack subtle active/pressed feedback states.  
    *Planned Fix*: Implement lightweight skeleton loaders for all asynchronous screens. Add standard 150–200ms transitions and haptic feedback reserved strictly for meaningful confirmations.

---

## Screen-by-Screen Audit

### Mobile Application

#### 1. Welcome Splash (`WelcomeSplashScreen.tsx`)
- **Tells Identified**:
  - *Visual*: Ad-hoc inline SVG illustrations with hardcoded opacities and path strokes rather than unified design tokens.
  - *Copy*: Slogan-heavy slide titles ("Give Time", "Get Help", "Track Every Hour").
  - *Interaction*: Carousel transitions lack reduced motion checks.
- **Severity**: **Medium**
- **Planned Fix**: Refine illustrations into calm, vector icons with brand colors (Deep Teal `#0D5C3A`, Warm Amber `#D97706`). Rewrite slide copy to calm, informative descriptions. Respect accessibility reduced-motion settings.

#### 2. Login (`LoginScreen.tsx`)
- **Tells Identified**:
  - *Copy*: Stacked bilingual text in seed testing: `{isHindi ? 'त्वरित परीक्षण (Demo Seed Users):' : 'Demo Test Accounts:'}`.
  - *Visual/Data*: Prominent demo persona cards cluttering the primary login form.
  - *Visual*: Four-digit OTP and PIN boxes have varying focus styles.
- **Severity**: **High**
- **Planned Fix**: Move seed switching into a subtle developer modal. Remove stacked bilingual strings. Standardize OTP/PIN box borders (1px resting, 2px focus) and spacing.

#### 3. Registration (`RegisterScreen.tsx`)
- **Tells Identified**:
  - *Visual*: Unicode text checkmarks (`'✓ चयनित'`, `'✓ Selected'`) inside selectable chips.
  - *Visual*: Cards have mixed border radii and padding.
  - *Typography*: Devanagari line height tight on small screens (360x640).
- **Severity**: **High**
- **Planned Fix**: Replace text checkmarks with vector SVG check icons. Use `radii.control` (12pt) and `spacing.md` (16pt). Add minimum 24pt line height for Hindi text.

#### 4. Language Selection (`LanguageSelectScreen.tsx`)
- **Tells Identified**:
  - *Visual*: Giant full-width cards with heavy drop shadows.
  - *Accessibility*: Radio selection state not communicated via `accessibilityRole="radio"`.
- **Severity**: **Low**
- **Planned Fix**: Flat tonal surfaces with 1px border. Add explicit accessibility roles and states. Ensure 48dp+ tap targets.

#### 5. Role Switcher & Role Selection (`RoleSelectionScreen.tsx`, `RoleSwitcherModal.tsx`)
- **Tells Identified**:
  - *Visual*: Icons use differing stroke weights.
  - *Copy*: Slogan phrases ("Empowering communities through Seva").
  - *Buttons*: Oversized saturated call-to-action block.
- **Severity**: **Medium**
- **Planned Fix**: Standardize icons to 20dp stroke-based icons. Replace filler with calm, concrete role responsibilities. Tonal secondary styling for non-primary actions.

#### 6. Identity Verification (`VerificationScreen.tsx`)
- **Tells Identified**:
  - *Hygiene*: `console.warn` statements on camera/gallery exceptions.
  - *Visual*: Document upload buttons have uneven heights and padding.
  - *Copy*: Generic placeholder `"As per Government ID"`.
- **Severity**: **Medium**
- **Planned Fix**: Replace `console.warn` with friendly inline error states and retry prompts. Standardize upload button heights to 48dp. Use specific placeholders ("e.g. 1234").

#### 7. Senior Home & Ask for Help (`SeniorSimpleHomeScreen.tsx`)
- **Tells Identified**:
  - *Visual*: Four service tiles (`company`, `errands`, `hospital_visit`, `tech_help`) have slight pastel color scatter.
  - *Typography*: Must guarantee minimum 18sp text for elderly users across all viewports.
  - *Interaction*: "Listen" / "सुनें" button must maintain strict 48dp target without layout shifts.
- **Severity**: **High**
- **Planned Fix**: Unify service tiles onto crisp white surfaces with 1px borders and tonal brand icons. Enforce 18sp minimum font size and relaxed Devanagari line spacing.

#### 8. Volunteer Home (`VolunteerHomeScreen.tsx`)
- **Tells Identified**:
  - *Visual*: Unicode star `★ 5.0` in task history.
  - *Copy*: Stacked bilingual text: `'शनि, शाम 4:00 • साथ बिताएँ (Company Visit)'`.
  - *Buttons*: Side-by-side buttons ("Ask for Help" and "Offer Help") have equal saturated weights.
  - *Data*: Round numbers ("+4 hours earned this month").
- **Severity**: **High**
- **Planned Fix**: Replace `★` with vector `Ionicons name="star"`. Remove English parenthetical from Hindi copy (`'शनि, शाम 4:00 • साथ समय बिताना'`). Establish clear visual hierarchy (one primary action). Derive monthly earned hours from ledger.

#### 9. Available Requests & Details (`NearbyRequestsScreen.tsx`)
- **Tells Identified**:
  - *Visual*: Repetitive card borders and lack of skeleton loading state.
  - *Copy*: Generic location placeholders.
- **Severity**: **Medium**
- **Planned Fix**: Implement skeleton loader. Use realistic Jaipur localities (Bapu Nagar, Malviya Nagar, C-Scheme, Tilak Nagar).

#### 10. Route Map (`MapScreen.tsx`)
- **Tells Identified**:
  - *Visual*: SVG route map has hardcoded stroke widths and pin colors.
  - *Copy*: Stacked bilingual tag: `"सिमुलेटेड मैप रूट (प्रोटोटाइप)"`.
  - *Accessibility*: Location simulation switch lacks clear accessible value announcement.
- **Severity**: **Medium**
- **Planned Fix**: Align SVG map styling with brand tokens (calm teal route, cream canvas, amber marker). Remove stacked bilingual tags. Add screen reader accessibility properties.

#### 11. Arrival & Code Verification (`ArrivalScreen.tsx`)
- **Tells Identified**:
  - *Visual*: Mixed border widths on digit boxes (1.5px vs 1px).
  - *Copy*: Exclamation marks in instructions and toast messages.
- **Severity**: **Medium**
- **Planned Fix**: Standardize digit boxes to 1px resting border, 2px primary active focus. Tone down copy to calm, direct instructions.

#### 12. Visit In Progress & Completion (`VisitScreen.tsx`)
- **Tells Identified**:
  - *Visual*: Card stacking (Status, Volunteer, Timer, Code, Notes) creates visual clutter.
  - *Copy*: Filler placeholder note ("Lovely conversation and tea.").
  - *Accessibility*: Timer component needs `accessibilityLiveRegion="polite"`.
- **Severity**: **High**
- **Planned Fix**: Group related visit details cleanly. Replace generic notes with realistic civic visit notes. Add accessible live region to timer.

#### 13. Time Credit Wallet (`WalletScreen.tsx`)
- **Tells Identified**:
  - *Visual*: Credit ring size and stroke widths hardcoded; cards below ring look repetitive.
  - *Copy*: "Hours Saved" vs "Hours Balance" terminology inconsistency.
  - *Data*: Hardcoded sample entries in fallback state.
- **Severity**: **Medium**
- **Planned Fix**: Standardize terminology strictly to "Balance", "Earned", "Used". Harmonize card layout and spacing.

#### 14. Impact, Badges & Card Share (`ImpactScreen.tsx`)
- **Tells Identified**:
  - *Visual*: High-saturation tester bar at top visual hierarchy.
  - *Copy*: Buzzword "journey" in impact card text.
  - *Visual*: Badges grid has uneven card dimensions.
- **Severity**: **High**
- **Planned Fix**: Make tester bar subtle and collapsible. Replace buzzwords with factual service summary ("Dedicated civic service"). Standardize badge dimensions and vector icons.

#### 15. Donate & 80G Tax Receipt (`DonateScreen.tsx`)
- **Tells Identified**:
  - *Copy*: Slogan "Thank you for empowering Indian seniors through Time Bank of India!" with exclamation mark.
  - *Visual*: Preset amount buttons look like equal-weight primary buttons.
  - *Data*: Generic donor names ("Vikram Devi").
- **Severity**: **High**
- **Planned Fix**: Change copy to calm, direct expression of gratitude: "Thank you for supporting community visits for seniors." Correct donor names to authentic local names ("Vikram Singh", "Sunita Sharma"). Use tonal selectable chips for presets.

#### 16. Profile & Settings (`ProfileSettingsScreen.tsx`)
- **Tells Identified**:
  - *Visual*: Uneven section headers and mixed list item heights.
  - *Copy*: Marketing filler in About section ("A community of mutual care...").
  - *Accessibility*: Text scaling slider lacks explicit accessibility value.
- **Severity**: **Medium**
- **Planned Fix**: Enforce consistent section headers and grouped list rows (`ListRow`). Remove marketing filler. Add `accessibilityValue` to scale controls.

#### 17. Voice Settings (`VoiceSettingsScreen.tsx`)
- **Tells Identified**:
  - *Visual*: Test speech button has same weight as save settings button.
  - *Copy*: Technical jargon about TTS engines exposed to seniors.
- **Severity**: **Low**
- **Planned Fix**: Simplify copy for senior comprehension ("Speech Speed: Normal / Slow"). Distinct secondary style for "Test Voice".

#### 18. Family Dashboard (`FamilyHomeScreen.tsx`)
- **Tells Identified**:
  - *Visual*: Senior status cards repeat volunteer home cards with minor changes.
  - *Copy*: Vague status ("Everything is well").
- **Severity**: **Low**
- **Planned Fix**: Specific calm status messages ("Last visit completed today at 5:30 PM by Riya S."). Clean card grouping.

#### 19. Notifications (`NotificationsScreen.tsx`)
- **Tells Identified**:
  - *Copy*: Slogans & exclamation marks ("Congratulations! Your identity has been verified!").
  - *Visual*: Notification icons use varying container sizes and background colors.
- **Severity**: **Medium**
- **Planned Fix**: Calm factual notifications ("Identity verified. You can now accept community tasks."). Standardize notification row layout and icon containers.

#### 20. Emergency SOS (`SosScreen.tsx`)
- **Tells Identified**:
  - *Visual*: Giant saturated red blocks covering the screen.
  - *Copy*: Repetitive alarming text.
- **Severity**: **Medium**
- **Planned Fix**: Reserve red strictly for the primary emergency call button. Secondary coordinator actions should be distinct neutral/tonal. Keep high contrast and clear 48dp+ tap targets.

#### 21. Trusted Circle (`TrustedCircleScreen.tsx`)
- **Tells Identified**:
  - *Visual*: Emoji `⚠️` in warning note (`⚠️ {t('trustedCircle.consentRequiredNote')}`).
  - *Visual*: Contact cards have mixed radii and border styling.
- **Severity**: **Medium**
- **Planned Fix**: Replace `⚠️` with vector alert icon `<Ionicons name="alert-circle-outline" size={14} color={colors.warning} />`. Standardize contact card layout and action buttons.

---

### Admin Web Console

#### 1. Shell, Sidebar & TopBar (`Sidebar.tsx`, `TopBar.tsx`, `App.tsx`)
- **Tells Identified**:
  - *Visual*: Oversized brand title; sidebar nav badges in pure red `#DC2626` regardless of context.
  - *Responsive*: Search input disappears entirely at `<640px` breakpoint rather than collapsing into an icon.
  - *Interaction*: TopBar refresh button lacks smooth rotation or state indication.
- **Severity**: **Medium**
- **Planned Fix**: Compact sidebar header with crisp vector mark, subtle tonal badges, and responsive collapsible search.

#### 2. Operations Dashboard (`DashboardPage.tsx`)
- **Tells Identified**:
  - *Visual*: 7 KPI cards with varying flex bases; trend chart uses hardcoded colors (`#0D5C3A`, `#15803D`, `#2F855A`, `#48BB78`).
  - *Copy*: Subtitle filler: "All 116 local units · Real-time ledger balances and service audits".
  - *Data*: Even numbers (140h, 64 visits) without day-to-day variance.
- **Severity**: **High**
- **Planned Fix**: Enforce single brand chart palette (calm teal with tonal steps). Use dense, compact KPI cards with tabular figures (`font-variant-numeric: tabular-nums`). Remove filler subtitles; replace with clear unit breadcrumb and timestamp.

#### 3. Members & Approvals (`MembersPage.tsx`)
- **Tells Identified**:
  - *Visual*: Member profile drawer has multiple nested scroll views and mixed padding.
  - *Copy*: Generic placeholder notes ("Signed off by Senior via phone confirmation").
  - *Interaction*: Table sticky header lacks explicit shadow or border separator when scrolling.
- **Severity**: **Medium**
- **Planned Fix**: Solidify sticky table header with 1px border. Clean drawer sections with standard 4/8 spacing. Real, plausible member notes.

#### 4. Identity Verification Queue (`VerificationPage.tsx`)
- **Tells Identified**:
  - *Visual*: Document reveal modal zoom controls have hardcoded button styles.
  - *Interaction*: Auto-hide countdown bar jumps abruptly without smooth CSS animation.
- **Severity**: **Medium**
- **Planned Fix**: Smooth CSS transition for countdown bar, standardized modal button components.

#### 5. Help Requests (`RequestsPage.tsx`)
- **Tells Identified**:
  - *Visual*: Table row height varies when volunteer is unassigned vs assigned.
  - *Interaction*: Page size fixed at 6 rows, resulting in awkward whitespace on tall monitors.
- **Severity**: **Low**
- **Planned Fix**: Fixed compact row height with ellipsis for long text. Standardize page size to 10 rows.

#### 6. Visit Logs (`VisitsPage.tsx`)
- **Tells Identified**:
  - *Visual*: Duration formatted inconsistently ("01:24:10" vs "2h 00m").
  - *Data*: Identical ratings (5/5 for every completed visit).
- **Severity**: **Medium**
- **Planned Fix**: Standardize duration format across tables (`2h 00m`). Introduce realistic ratings (4.8, 5.0) and authentic notes.

#### 7. Certificates Management (`CertificatesPage.tsx`)
- **Tells Identified**:
  - *Visual*: Print stylesheet for certificate popup uses Times New Roman serif while admin is Inter sans-serif; lack of formal seal asset.
  - *Interaction*: Tab switching resets page count but doesn't persist sub-tab in URL.
- **Severity**: **Medium**
- **Planned Fix**: Harmonize certificate typography with official design tokens. Add URL query persistence for sub-tabs (`?tab=certificates&sub=issued`).

#### 8. Donations & 80G Tax Receipts (`DonationsPage.tsx`)
- **Tells Identified**:
  - *Data*: Suspiciously round donation amounts (1000, 2500, 5000, 10000).
  - *Visual*: Receipt preview card has dashed border instead of crisp legal document styling.
- **Severity**: **Medium**
- **Planned Fix**: Realistic donation amounts (e.g., ₹1,100, ₹2,500, ₹5,100 - culturally standard Indian gift numbers). Crisp 1px border for 80G receipt cards.

#### 9. Audit & Reports (`ReportsPage.tsx`)
- **Tells Identified**:
  - *Visual*: Filter dropdowns have varying widths and inconsistent focus outlines.
  - *Copy*: Repetitive auditor notes ("Signed off by Senior via phone confirmation").
- **Severity**: **Low**
- **Planned Fix**: Harmonize filter bar controls with `.table-filter-select` token. Add diverse, realistic auditor sign-offs.

#### 10. Community Impact Report (`ImpactPage.tsx`)
- **Tells Identified**:
  - *Visual*: Monthly trend chart lacks interactive tooltips on bar hover; unmet needs gap indicators use color alone in some cells.
  - *Copy*: Automated summary paragraph has slightly robotic phrasing.
- **Severity**: **Medium**
- **Planned Fix**: Ensure gap indicators always pair text labels ("High Gap", "Balanced") with color. Refine templated summary text for natural Indian administrative prose.

---

## Engineering Hygiene & Brand Asset Audit

1. **Logo & Brand Marks**:
   - `frontend/mobile/assets/brand/logo.svg` is a crisp vector asset (Deep Teal `#0D5C3A`, Warm Amber `#D97706`, golden clock-hand accent).
   - Some screens still load bitmap `tbi_trust_logo.png` directly rather than vector `<TbiLogo />`.
   - *Fix*: Standardize vector `<TbiLogo />` across mobile headers, splash, and auth, with bitmap fallback only where native PDF generation requires data URLs.
2. **Console Statements**:
   - Cleaned of stray `console.log` statements. 5 `console.warn` statements exist in `VerificationScreen.tsx`, `VerificationCard.tsx`, `apiClient.ts`, and `readAloudService.ts` that should be routed to structured UI error banners.
3. **TypeScript & Typing Hygiene**:
   - Zero `any` in certificate or impact services; a few remaining `any` in ref parameters (`inputRefs`) will be converted to strongly typed React refs (`TextInput`).

---

## Action Plan by Stage

- **STAGE 1: DESIGN SYSTEM & SHARED COMPONENTS**  
  Update `theme/index.ts`, typography, 4pt spacing, radii scale, shared components (`Button`, `Card`, `Header`, `Badge`, `Chip`, `ListRow`, `EmptyState`, `Skeleton`, `Toast`). Write `docs/design-decisions.md`. Replace all emoji icons.
- **STAGE 2: MOBILE SCREENS REFINEMENT**  
  - Tier 1: Splash, Login, Registration, Verification, Role Switcher, Senior/Volunteer Home.
  - Tier 2: Ask for Help, Request Status, Available Requests, Map, Arrival Code, Visit, Wallet, Impact, Certificates.
  - Tier 3: Donate, Profile/Settings, Voice Settings, Family, Notifications, SOS, Trusted Circle.
- **STAGE 3: ADMIN SITE CONSOLE POLISH**  
  Shell, Dashboard, Members, Verification, Requests, Visits, Certificates, Donations, Reports, Impact Report.
- **STAGE 4: CONTENT & DATA REALISM**  
  Purge slogans, remove bilingual stacked tags, calibrate uneven realistic Indian data and names.
- **STAGE 5: ENGINEERING HYGIENE & DEMO HARDENING**  
  Clean warnings, verify zero regression, run test suites, update README and test-cases.
