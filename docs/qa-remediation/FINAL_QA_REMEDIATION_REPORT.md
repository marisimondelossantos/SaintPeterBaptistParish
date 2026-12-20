# SPBP — Final QA Remediation Report

**Project:** St. Peter Baptist Parish (`https://spbp.ph`)  
**Repository:** `marisimondelossantos/SaintPeterBaptistParish`  
**Branch:** `fix/qa-audit-remediation` (base `main` commit `35184f4`)  
**Environment:** Local development only — **ZERO production modifications, pushes, deploys, migrations, or real transactions occurred.**  
**Date:** December 19, 2026 (`Asia/Manila` / UTC+8)

---

## 1. Executive Summary

All approved defect fixes (Batches A–D: `QA-001`, `QA-002`, `QA-003`, `QA-004`, `QA-005`, `QA-006`, `QA-010`, `QA-011`) and Phase 2 Stage 1 performance optimizations (`QA-012`) were implemented with minimal, targeted changes (`30` modified tracked files, `+372 / -159` lines) plus focused unit and Playwright regression tests.

- **Typecheck / Lint / Unit Tests / Build:** All **PASS** (`0` TS errors, `0` lint errors, **12/12 unit files / 78/78 tests**, **95/95 static pages** built).
- **Playwright Remediation Suite:** **7/7 PASS** against local `next start` (`http://localhost:3025`, mocked APIs where DB-backed).
- **Motion Chunk Reduction (`QA-012` Stage 1):** Bundle reduced by **`-29.5 KiB` raw / `-10.7 KiB` gz / `-9.2 KiB` br**, and motion chunk bootup time fell **`-85.5%`** locally (`791 ms → 115 ms` median).
- **Out-of-scope items (`QA-007`, `QA-008`, `QA-009`, `QA-013`, CSP `'unsafe-inline'`):** Strictly untouched.
- **No production changes:** `spbp-env/.env.local` was excluded; all testing stayed offline/local.

### Supporting Deliverables
- [`BASELINE.md`](./BASELINE.md) — Phase 0 repository state, evidence SHA-256 verification (`41/41`), and verified root causes
- [`IMPLEMENTATION_LOG.md`](./IMPLEMENTATION_LOG.md) — Root causes, exact file changes, and deviations by QA ID
- [`TEST_RESULTS.md`](./TEST_RESULTS.md) — Automated gates, Playwright results, visual screenshot checks, and blocked DB-backed tests
- [`PERFORMANCE_COMPARISON.md`](./PERFORMANCE_COMPARISON.md) — Production baseline, local before/after 3-run mobile Lighthouse data, chunk deltas, and Lantern analysis

---

## 2. Issue-by-Issue Outcomes

| Issue ID | Severity / Type | Status | Evidence & Notes |
|---|---|---|---|
| **QA-001** | High — Defect | **RESOLVED** (DB integration check pending) | PHT date/schedule helpers (`src/lib/masses/schedule-date.ts`), UI sync & validation, and server-side check in `POST /api/public/mass-intentions`. Verified by 6 unit tests + Playwright (`./evidence/after-01-masses-desktop.png`). DB-level `POST` integration test blocked by no local Postgres. |
| **QA-002** | Medium — Defect | **RESOLVED** | Responsive `< 360px` header sizing/truncation in `PublicHeader`. Verified at `320px`, `375px`, `390px`, `1440px` (`./evidence/after-02-home-320.png`). |
| **QA-003** | Medium — Defect | **RESOLVED** | `useReducedMotion`, `revealed` latch, `IntersectionObserver` fallback, mount viewport check, and `motion-reduce:!opacity-100`. Verified under reduced motion (`./evidence/after-03-home-reduced-motion.png`) and normal scrolling. |
| **QA-004** | Medium — Defect | **RESOLVED** | Fixed `tailwind-merge` class order in shared `Select` (`src/components/ui/form/controls.tsx`), restoring `pr-10` (`40px`) on `/give` and `/facilities`. Verified at `375px` (`./evidence/after-04-give-mobile-375.png`). |
| **QA-005** | Medium — Hybrid | **RESOLVED** | Mobile drawer `Escape` dismissal + focus return to `Menu` + pointer-down outside close, plus skip-to-content link targeting `#main-content`. Verified by Playwright keyboard flow. |
| **QA-006** | Medium — Semantic | **RESOLVED** | Added `titleAs?: "h1" \| "h2"` to `Card` and set `titleAs="h1"` on all 10 admin routes lacking `AdminWorkspaceBar`. Verified by `tests/unit/admin-headings.test.ts` **and** live read-only walkthrough of **all 15/15 authenticated `/admin` routes** on Vercel Preview (`h1Count: 1` on each; `./evidence/after-preview-06-admin-dashboard.png`). |
| **QA-010** | Low — Defect | **RESOLVED** | Added `metadata.title` + `robots: noindex, nofollow` to `src/app/not-found.tsx` and `<main>` on `fullViewport` `NotFoundCard`. Playwright local + live Vercel Linux Preview both confirm `<title>`, 1 `<main>`, visible `<h1>`, **and** live Linux Preview confirms styled CSS renders (`stylesheets: 1`, `mainDisplay: "flex"`, `mainBg: rgb(246, 243, 236)`; `./evidence/after-preview-05-404-desktop.png`). Only local Windows builds omit the `_not-found.html` stylesheet (also observed on untouched `main` `35184f4`). |
| **QA-011** | Low — Defect | **RESOLVED** | Added stable `id` and `name="trackingCode"` to tracking inputs on `/`, `/track`, and `QuickTrackForm`. Verified locally and on preview. |
| **QA-012** | Low — Performance | **PARTIALLY RESOLVED** | Stage 1 completed (`-29.5 KiB` raw / `-10.7 KiB` gz / `-9.2 KiB` br; motion chunk bootup `-85.5%` on both local `791 ms → 115 ms` and live Vercel Preview `954 ms → 138 ms`). 3-run preview mobile Lighthouse `13.9.0` median: `Perf 73 / A11y 100 / BP 92* / SEO 61* / LCP 1,447 ms / TBT 1,319 ms / CLS 0` (`Perf 69 → 73 → 85`, `TBT 2,928 → 1,319 → 583 ms`; *preview-only toolbar CSP block & `noindex`*). Stage 2 `LazyMotion` (`domAnimation`) deferred (`layoutId` requires `domMax`); Stage 3 RSC/font optimization recommended as follow-up. |
| **QA-007** | Business confirmation | **NOT IMPLEMENTED** (out of scope) | Requires official parish contact info confirmation. |
| **QA-008** | Optional UX | **NOT IMPLEMENTED** (out of scope) | Sampled controls already passed WCAG 2.2 AA SC 2.5.8 (`>= 24×24px`). |
| **QA-009** | Needs investigation | **NOT IMPLEMENTED** (out of scope) | GSC verification requires separate ownership flow; `hreflang="bcl"` remains retracted and was not added. |
| **QA-013** | Business confirmation | **NOT IMPLEMENTED** (out of scope) | Admin header renders `{env.PARISH_NAME}` dynamically; requires human confirmation. |
| **CSP `'unsafe-inline'`** | Security review | **NOT IMPLEMENTED** (out of scope) | Kept separate from QA remediation to avoid broad nonce migration regressions. |

---

## 3. Evidence Inventory (`docs/qa-remediation/evidence/`)

- After-fix local screenshots: `after-01-masses-desktop.png`, `after-02-home-320.png`, `after-03-home-reduced-motion.png`, `after-04-give-mobile-375.png`, `after-05-404-desktop.png`
- After-fix Vercel Preview screenshots: `after-preview-05-404-desktop.png`, `after-preview-06-admin-dashboard.png`
- Before-Stage-1 local mobile Lighthouse JSONs: `before-perf-run1.json`, `before-perf-run2.json`, `before-perf-run3.json`
- After-Stage-1 local mobile Lighthouse JSONs: `after-perf-run1.json`, `after-perf-run2.json`, `after-perf-run3.json`
- Vercel Preview mobile Lighthouse JSONs: `preview-perf-run1.json`, `preview-perf-run2.json`, `preview-perf-run3.json`
- Original baseline audit bundle (unchanged, verified 41/41 SHA-256): `../../spbp-qa-audit-bundle/`

---

## 4. Deployment & Preview Verification Status

**Preview Deployed & Verified:** `https://saint-peter-baptist-parish-icwa2ootl-persymon.vercel.app` (`dpl_3pztU9DU9x7dTBgFo1y5LTpzyMMo`, branch `fix/qa-audit-remediation` at `3dcda06`, `target: preview` — **zero production changes**).

- **Completed on Preview:** `QA-001`–`QA-005`, `QA-011`, **all 15/15 authenticated `/admin` routes (`QA-006`)**, **styled Linux 404 CSS + metadata + `<main>` (`QA-010`)**, and **3 consecutive mobile Lighthouse `13.9.0` runs (`preview-perf-run1..3.json`)**.
- **Remaining before merging/promoting to `main`:**
  1. Run DB-backed `npm run test:integration` and `npm run test:e2e` against an isolated staging PostgreSQL (including unmocked `POST /api/public/mass-intentions` weekday mismatch rejection).
  2. Obtain explicit human authorization before merging/deploying to `https://spbp.ph`, then confirm `BP 100 / SEO 100` and real-world TBT/LCP without Vercel preview toolbar overhead.
