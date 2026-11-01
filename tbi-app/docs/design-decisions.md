# Time Bank of India (TBI) — Design System Decisions & Handoff Rationale

*Author: Staff Product Designer & Mobile Engineer*  
*Date: November 2026*  
*Version: Prototype v1.3 Polish*

---

## 1. Brand Identity & Mark
- **Visual Direction**: Grounded in civic trust, intergenerational dignity, and calm warmth; avoiding tech-startup pastels or flashy crypto aesthetics.
- **Brand Mark**: The official mark from `docs/design/assets/` was not provided in the workspace repository; therefore, the current clean emblem (`frontend/mobile/assets/brand/tbi_trust_logo.png` / `logo.svg`) remains in active use as a verified stand-in per specification.

---

## 2. Core Palette Rationale
- **Primary Deep Teal (`#0D5C3A`)**: A calming, institutional green communicating mutual service (*Seva*), reliability, and civic care without the aggressiveness of pure emerald.
- **Warm Amber (`#D97706` / `#B45309`)**: Evokes the warmth of Indian community care and daylight hours while achieving WCAG AA contrast (>= 4.5:1) against cream backgrounds.
- **Soft Warm Cream (`#FAF7F2`)**: Reduces visual fatigue and glare for older eyes compared to stark clinical `#FFFFFF` backgrounds.
- **Surface Crisp White (`#FFFFFF`)**: Provides crisp card containers over the cream canvas to establish clear visual grouping without stacked shadow blur.
- **Ink Black Typography (`#111827`)**: Delivers an exceptional ~13:1 contrast ratio against light surfaces for maximum legibility under bright ambient Indian sunlight.
- **Muted & Secondary Text (`#4B5563` & `#6B7280`)**: Slate neutrals calibrated to strictly exceed 4.5:1 contrast, eliminating fuzzy unreadable low-contrast grey captions.
- **Semantic Feedback Tokens**: `success` (`#15803D`), `warning` (`#B45309`), `danger` (`#B91C1C`), and `info` (`#1D4ED8`) are always paired with descriptive text labels and icons, never relying on color alone for critical state communication.

---

## 3. Typography & Dual-Script Scale Rationale
- **Font Selection**: Plus Jakarta Sans for crisp, modern Latin numeral/English text, paired with Noto Sans Devanagari for authentic, unclipped Hindi typography.
- **Devanagari Safety Line Heights**: Line heights are enforced at >= 1.4x to 1.57x font size across all sizes so that upper and lower Devanagari vowel marks (*matras* like ि, ी, े, ु, ू) never get clipped.
- **Body & Touch Scaling**: Default body copy starts at 16sp (scaled to 18sp in Senior Simple Mode) with responsive font scaling capped at 1.3x to prevent text truncation at 360x640 mobile viewports.
- **Tabular Figures**: Admin console metrics and mobile timers utilize tabular/monospaced numbers (`fontVariant: ['tabular-nums']`) to eliminate numeral jitter during time tracking and wallet calculations.

---

## 4. Radius & Border Hierarchy
- **Strict 4-Step Radius Scale**:
  - `radii.control` (12dp): Tactile interactive controls (buttons, text fields, chips).
  - `radii.card` (16dp): Grouped information modules and content panels.
  - `radii.hero` (24dp): Hero cards and bottom sheet modal sheets.
  - `radii.pill` / `radii.full` (9999dp): Language switchers, status badges, and user avatars.
- **1px Border Discipline**: Clean 1px borders (`#E8E2D8` on mobile, `#E5E7EB` on admin) create crisp definition without muddy drop-shadows or floating glows.

---

## 5. Elevation & Shadows (One Canonical Level)
- **Single Soft Level**: We eliminated stacked multi-layer drop shadows and gradient glows in favor of a single soft elevation level (`elevation: 1` on Android, `shadowOpacity: 0.05` on iOS) exclusively for floating/raised elements.
- **Accessibility Hierarchy**: Content hierarchy is communicated through structural spacing (4pt grid), surface contrast, and typography weights rather than faux-3D elevation layers.

---

## 6. Spacing Scale (Strict 4pt Grid)
- **Grid Increment**: All margins, paddings, gaps, and component heights adhere to multiples of 4dp (`xxs: 4, xs: 8, sm: 12, md: 16, lg: 20, xl: 24, xxl: 32, xxxl: 40, huge: 48, massive: 56`).
- **No Arbitrary Constants**: Arbitrary magic numbers (e.g., 7, 13, 27) are prohibited across screens and components.

---

## 7. Motion & Interaction Tokens
- **Duration Scale**: Fast (150ms) for micro-interactions and button feedback; Normal (200ms) for toasts and dialog transitions; Relaxed (250ms) for modal sheets.
- **Easing Curve**: `cubic-bezier(0.16, 1, 0.3, 1)` provides an organic, responsive ease-out that feels snappy and intentional rather than bouncy.
- **Reduced Motion Support**: Animations (e.g., skeleton pulse, toast entrance) check `AccessibilityInfo.isReduceMotionEnabled()` and transition directly to static accessible states when enabled.
- **Haptic Restraint**: Light haptics (`Haptics.impactAsync`) are reserved for deliberate primary button presses, role switches, and confirmations—never on passive scrolls.

---

## 8. Vector Iconography & Elimination of "Tells"
- **Icon Family**: Exclusively `@expo/vector-icons` Ionicons with consistent stroke weight, unified size scale (`xs: 12, sm: 16, md: 20, lg: 24, xl: 32`), and 48dp minimum touch target bounding boxes.
- **Emoji Purge**: All raw unicode emoji symbols (`⚠️`, `★`, `✓`) have been replaced with vector icons (`alert-circle-outline`, `star`, `checkmark`), preventing platform-dependent rendering glitches on low-end Android devices.

---

## 9. Admin Operations Console Alignment
- **Compact Professional Density**: 240px fixed sidebar, sticky table headers, 34px buttons, 13px base body text, and tabular numerals designed for operational efficiency.
- **Unified Chart Palette**: Default multi-color rainbow charts replaced with a calm brand-coherent palette: Deep Teal (`#0D5C3A`), Sage Teal (`#2D8A60`), Soft Teal (`#66B28F`), and Warm Amber (`#D97706`).
- **Clean A4 Print Stylesheet**: Native `@media print` rules remove interactive navigation and style clean white A4 certificates, receipts, and community impact reports without heavy external PDF dependencies.
