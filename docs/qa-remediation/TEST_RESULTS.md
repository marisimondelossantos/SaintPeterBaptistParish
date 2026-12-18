# SPBP QA Remediation — Test Results

**Branch:** `fix/qa-audit-remediation`  
**Environment:** Local development only (`http://localhost:3025`, no `.env.local`, no PostgreSQL, no production access).  
**Date:** December 19, 2026 (`Asia/Manila` / UTC+8)

---

## 1. Automated Verification Summary

| Gate | Command | Result | Details |
|---|---|---|---|
| TypeScript | `npm run typecheck` (`tsc --noEmit`) | **PASS** | Exit 0, 0 errors |
| ESLint | `npm run lint` (`eslint .`) | **PASS** | Exit 0, 0 errors, 4 pre-existing `@next/next/no-img-element` warnings (`about/page.tsx`, `priests/page.tsx` ×2, `admin/priests/page.tsx`) |
| Unit Tests | `npm run test:unit` (`vitest run tests/unit`) | **PASS** | **12/12 files, 78/78 tests passed** (`5.68s`), including new `mass-schedule-date.test.ts` (6 tests) and `admin-headings.test.ts` (1 test covering all 15 admin routes) |
| Production Build | `npm run build` (`next build`) | **PASS** | Exit 0, compiled in `12.7s`, **95/95 static pages** generated |
| Playwright QA Remediation Suite | `npx playwright test --config=playwright.qa.config.ts` | **PASS** | **7/7 passed** (`23.8s`) using system Chrome (`channel: "chrome"`, `workers: 1`) |
| Integration Tests | `npm run test:integration` | **BLOCKED** | Docker Desktop daemon not running; no local PostgreSQL on ports `5433`/`5434`; production Neon DB intentionally excluded |
| Existing DB-backed / Admin E2E | `npm run test:e2e` | **BLOCKED** | Requires local PostgreSQL (`spbp_cloud` on port `5433`) and downloaded `ms-playwright` Chromium (local remediation suite used `channel: "chrome"`) |

---

## 2. Playwright Remediation Suite Details (`tests/e2e/qa-remediation.spec.ts`)

| Test Case | Viewport(s) | Result | Time | Notes / Evidence |
|---|---|---|---|---|
| `QA-001`: `/masses` keeps selected Mass schedule and date consistent and validates payload | `1440×900` | **PASS** | `4.3s` | Mocked `/api/public/masses/schedules` and `/api/public/mass-intentions`; confirmed Sunday 08:00 → Sunday date, Saturday 18:00 → Saturday date, manual date switch clears mismatched card, and submitted JSON matches UI (`massScheduleId`, `targetMassDate`, `targetMassTime`). Screenshot: [`./evidence/after-01-masses-desktop.png`](./evidence/after-01-masses-desktop.png). |
| `QA-002`: Header fits cleanly without clipping | `320×568`, `375×812`, `390×844`, `1440×900` | **PASS** | `4.0s` | Verified `scrollWidth <= innerWidth` and `menuBtn.right <= viewport.width` at mobile widths. Screenshot: [`./evidence/after-02-home-320.png`](./evidence/after-02-home-320.png). |
| `QA-003`: Scroll-reveal content stays visible under reduced motion & normal scrolling | `1440×900` | **PASS** | `7.2s` | `reducedMotion: "reduce"` → 0 sections below `opacity: 0.99`; normal scroll through page → FAQ heading `opacity >= 0.99`. Screenshot: [`./evidence/after-03-home-reduced-motion.png`](./evidence/after-03-home-reduced-motion.png). |
| `QA-004`: `/give` & `/facilities` native `<select>` reserves right padding for chevron | `375×812` | **PASS** | `1.9s` | Mocked complete `PublicFundsResponse` and facilities response; verified computed `padding-right >= 40px` on `#give-fund` and `/facilities` `main select`, and verified `selectOption`. Screenshot: [`./evidence/after-04-give-mobile-375.png`](./evidence/after-04-give-mobile-375.png). |
| `QA-005`: Mobile drawer dismisses via `Escape` and restores focus; skip link works | `1440×900`, `375×812` | **PASS** | `1.8s` | `Tab` focuses `Skip to main content`, `Enter` focuses `#main-content`; mobile `Menu` opens `#public-mobile-menu`, `Escape` closes it and returns focus to `Menu`. |
| `QA-010`: Custom 404 page has meaningful title and `<main>` landmark | `1440×900` | **PASS** | `736ms` | Verified `<title>` matches `/Page Not Found/i`, exactly 1 `<main>`, visible `<h1>`. Screenshot: [`./evidence/after-05-404-desktop.png`](./evidence/after-05-404-desktop.png) (see visual caveat below). |
| `QA-011`: Tracking inputs on `/` and `/track` have stable `id` and `name` | `1440×900` | **PASS** | `1.6s` | Confirmed `#home-track-code` and `#track-code-input` both carry `name="trackingCode"`. |

---

## 3. Manual Visual Inspection of Captured Screenshots

- **[`./evidence/after-01-masses-desktop.png`](./evidence/after-01-masses-desktop.png):** `Sunday Fiesta Livestreamed Mass (Bikol)` selected, `Mass Date *` = `12/20/2026` (Sunday), `Mass Time (PHT) *` = `08:00 AM`, confirmation card and toast both show `SPBP-TEST-0001-0001`. Clean.
- **[`./evidence/after-02-home-320.png`](./evidence/after-02-home-320.png):** Full parish emblem, `St. Peter Baptist Parish` title, and `Menu` button fit comfortably at `320×568` with zero clipping or horizontal overflow. Clean.
- **[`./evidence/after-03-home-reduced-motion.png`](./evidence/after-03-home-reduced-motion.png):** Full-page capture under `reducedMotion: "reduce"` shows hero sanctuary photo, marquee, Weekly Mass Schedule (0 schedules due to no DB), Stories, Online Services, Track Request, FAQ, CTA banner, and footer all at full `opacity: 1`. Clean.
- **[`./evidence/after-04-give-mobile-375.png`](./evidence/after-04-give-mobile-375.png):** `Church Building & Maintenance F...` truncates cleanly with wide clearance before the native chevron indicator. Clean.
- **[`./evidence/after-05-404-desktop.png`](./evidence/after-05-404-desktop.png):** **Caveat (pre-existing local Windows build quirk):** Renders unstyled on this Windows `next start` build because `.next/server/app/_not-found.html` omits `<link rel="stylesheet">`. Confirmed identical behavior on untouched `main` (`35184f4`), whereas Vercel/Linux production (`https://spbp.ph/nonexistent-qa-test-404`) includes `<link rel="stylesheet">`. Verify styled rendering + `<title>` on a Linux/Vercel preview deployment before promoting to production.

---

## 4. Test Harness Fixes Applied During Verification
- **`QA-001`:** Tightened `getByText("SPBP-TEST-0001-0001")` to `{ exact: true }` because both the confirmation card and toast display the tracking code.
- **`QA-002` (and other routes):** Replaced `waitUntil: "networkidle"` with `waitUntil: "load"` plus explicit element visibility waits.
- **`QA-004`:** Updated the `/api/public/funds` route mock to match the full `PublicFundsResponse` interface (`summary` + per-fund progress fields from `src/lib/finance/public-funds.ts`).
- **`QA-003`:** Added a brief decode wait for the hero `<img>` before taking the full-page reduced-motion screenshot.
- **TypeScript narrowing:** Changed `submittedPayload` from `null` to `undefined` and assigned `const payload = submittedPayload!` so `tsc --noEmit` passes strictly.

---

## 5. Known Limitations & Pre-Deploy Checks Still Required
1. **No local DB:** `npm run test:integration`, server-side `POST /api/public/mass-intentions` DB execution, and live authenticated admin route rendering (to visually confirm `QA-006` `<h1>` across all 15 admin routes) remain **BLOCKED** locally until Docker Desktop PostgreSQL or an isolated staging DB is available.
2. **No production DB used:** `spbp-env/.env.local` was intentionally excluded.
3. **Linux/Vercel preview check for `QA-010`:** Confirm styled CSS + `<title>` + `<main>` on a nonexistent route on Vercel preview/staging before production promotion.
