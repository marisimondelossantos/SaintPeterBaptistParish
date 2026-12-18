# SPBP QA Remediation — Phase 0 Baseline & Readiness Assessment

**Repository:** `https://github.com/marisimondelossantos/SaintPeterBaptistParish`  
**Local Clone Path:** `c:\Users\ylaga\Downloads\SPBP-Antigravity-Transfer\SaintPeterBaptistParish`  
**Base Commit (`main`):** `35184f4` (`fix(payments): harden MariBank email auth, webhook logs, and Gmail thread lookup`)  
**Remediation Branch:** `fix/qa-audit-remediation` (clean working tree; branched from `origin/main`)  
**Environment:** Local development only — **NO production `.env.local` copied, NO production DB connected, NO production modifications**  
**Date:** December 19, 2026 (`Asia/Manila` / UTC+8)  

---

## 1. Authoritative Evidence Verification
- Verified `spbp-qa-audit-bundle/MANIFEST.json` SHA-256 checksums: **41 / 41 files verified, 0 failures** (1 report, 29 non-PII screenshots, 11 Lighthouse JSON reports).
- All source code findings below were verified directly against `main` (`35184f4`).

---

## 2. Technology Stack & Scripts
- **Framework:** Next.js `^15.2.0` (App Router, `output: "standalone"` outside Vercel, ISR `revalidate = 60` on `/`)
- **UI & Styling:** React `^19.0.0`, Tailwind CSS `^4.0.9`, `lucide-react` `^1.85.0`
- **Motion:** `motion` `^14.14.0` (note: package name is `motion`, NOT `framer-motion`)
- **Data/Auth:** Drizzle ORM `^0.40.0`, `pg` `^8.13.3`, `@node-rs/argon2`, `zod` `^3.24.2`
- **Testing & QA:** Vitest `^3.0.7`, Playwright `^1.50.1` (`Version 1.65.1` resolved), `@axe-core/playwright` `^4.14.1`
- **Package Manager:** `npm` (`package-lock.json`; `npm ci` succeeded cleanly — 483 packages)
- **Scripts:** `dev`, `dev:cloud`, `dev:local`, `build`, `start`, `typecheck`, `lint`, `test:unit`, `test:integration`, `test:e2e`

---

## 3. Baseline Check Results (`35184f4`, prior to any edits)

| Check | Command | Result |
|---|---|---|
| Typecheck | `npm run typecheck` (`tsc --noEmit`) | **PASS** (exit 0, 0 errors) |
| Lint | `npm run lint` (`eslint .`) | **PASS** (exit 0, 0 errors, 4 pre-existing `@next/next/no-img-element` warnings) |
| Unit Tests | `npm run test:unit` (`vitest run tests/unit`) | **PASS** (10/10 files, 71/71 tests) |
| Integration Tests | `npm run test:integration` | **BLOCKED** — requires local PostgreSQL (Docker Desktop daemon not running) |
| Playwright E2E | `npm run test:e2e` | **BLOCKED** — requires local PostgreSQL (`spbp_cloud` on port `5433`) + Chromium browser install (`ms-playwright` currently only has `ffmpeg` & `winldd`) |
| Production Build | `npm run build` | Not yet run in Phase 0 (safe static check pending Batch completion or Phase 0 signoff) |

---

## 4. Environment Blockers & Safety Notes
- **Production `.env.local` Excluded:** `spbp-env/.env.local` points to a Neon cloud PostgreSQL host (`ep-restless-dawn-biwvpu5i...neon.tech`) and was **NOT** copied into the repository to guarantee zero risk against production data.
- **Docker Desktop Daemon Stopped:** `docker info` reports the Docker Desktop Linux engine pipe is not running; therefore `docker/docker-compose.dev.yml` (`pg-cloud` on `5433`, `pg-local` on `5434`, MinIO, Mailpit) is not started.
- **Playwright Chromium Not Installed:** System Chrome exists (`C:\Program Files\Google\Chrome\Application\chrome.exe`), or `npx playwright install chromium` can be run if needed; public/mocked Playwright tests can run against a local Next.js build using `channel: "chrome"` or installed Chromium without touching production DB.
- **Unrelated Local Folder Ignored:** `C:\Users\ylaga\Desktop\Parish Website` is an unrelated older prototype repo (no remote, Prisma/next-auth/framer-motion) and was left completely untouched.

---

## 5. Exact Source File Map & Verified Root Causes

| Issue ID | Severity / Type | Exact Source File(s) | Verified Root Cause on `main` (`35184f4`) |
|---|---|---|---|
| **QA-001** | High — Confirmed Defect | `src/components/masses/masses-client.tsx`, `src/app/api/public/mass-intentions/route.ts`, `src/lib/time-slots.ts` | `masses-client.tsx` L102 initializes `targetMassDate` to `todayPhtDateString()` regardless of `initialSelected.dayOfWeek`, and L430 schedule-card `onClick` only sets `selectedScheduleId` + `targetMassTime` without updating `targetMassDate`. Changing `targetMassDate` also does not clear/re-match `selectedScheduleId` when the weekday mismatches. Backend `POST /api/public/mass-intentions` does not validate `targetMassDate` weekday against `massScheduleId`'s `dayOfWeek` / `specialDate`. |
| **QA-002** | Medium — Confirmed Defect | `src/components/layout/public-header.tsx` | L275 uses `px-5`, L279 uses `shrink-0 gap-3`, and L289 renders site title with `whitespace-nowrap text-lg`, pushing the mobile `Menu` button past `320px`. |
| **QA-003** | Medium — Confirmed Defect | `src/components/motion-primitives/in-view.tsx`, `src/components/motion-primitives/animated-group.tsx`, `src/components/motion/scroll-choreography.tsx`, `src/components/motion/motion-provider.tsx` | `MotionProvider` already sets `<MotionConfig reducedMotion="user">`, **but** `InView` starts at `initial="hidden"` (`opacity: 0, y: 4`) and `AnimatedGroup` starts at `initial="hidden"` (`opacity: 0`) driven by `useInView` / `whileInView` (`IntersectionObserver`). `MotionConfig reducedMotion="user"` disables transforms, **not** `opacity: 0` when an observer does not fire or before scroll/print. |
| **QA-004** | Medium — Confirmed Defect | `src/components/ui/form/controls.tsx` (shared by `src/components/giving/give-forms.tsx` & `src/components/facilities/facilities-client.tsx`) | **`tailwind-merge` class ordering bug:** L171 puts `pr-10` *before* `CONTROL_SIZE_CLASSES[uiSize]` (`px-4` / `px-3.5`), so `tailwind-merge` drops `pr-10` and renders `padding-right: 16px` (`14px` on `sm`) on **every** `<Select>` in the entire app! |
| **QA-005** | Medium — Hybrid | `src/components/layout/public-header.tsx`, `src/app/(public)/[locale]/layout.tsx` | `public-header.tsx` L226–253 only binds `Escape` when `openMenuId` (desktop dropdown) is active — no `Escape` handler or focus return when `open` (mobile drawer) is true. No skip-to-content link exists in `(public)/[locale]/layout.tsx`. |
| **QA-006** | Medium — Confirmed Defect (Semantic) | `src/app/admin/page.tsx` + 9 admin sub-pages (`audit`, `blogs`, `livestreams`, `offertory`, `priests`, `sacraments`, `sacraments/registers`, `staff`, `sync`); shared `src/components/admin/workspace-bar.tsx` & `src/components/ui/card.tsx` | The 5 routes with `<h1>` (`giving`, `finance`, `masses`, `facilities`, `registry`) all use `AdminWorkspaceBar` (which renders `<h1>`). The other 10 authenticated admin routes render `Card` (which renders `<h2>`) directly without a page-level `<h1>`. |
| **QA-010** | Low — Confirmed Defect | `src/app/not-found.tsx`, `src/app/(public)/[locale]/not-found.tsx`, `src/components/layout/not-found-card.tsx` | Root `src/app/not-found.tsx` exports no `metadata.title`, and `NotFoundCard` wraps content in `<div>` instead of `<main>` (on root 404 outside `(public)/[locale]/layout.tsx`). |
| **QA-011** | Low — Confirmed Defect | `src/components/home/home-editorial-sections.tsx` (`EditorialQuickTrackForm`), `src/components/track/track-client.tsx`, `src/components/motion/scroll-choreography.tsx` (`QuickTrackForm`) | Tracking `<input>` elements have `aria-label` but no `id` or `name` attributes. |
| **QA-012** | Low — Performance Investigation | `src/components/motion-primitives/infinite-slider.tsx`, `src/components/motion-primitives/scroll-progress.tsx`, `src/components/home/home-editorial-sections.tsx`, `src/components/motion/motion-provider.tsx` | `InfiniteSlider` calls `el.scrollWidth` inside `useEffect` on mount + `ResizeObserver`; `ScrollProgress` runs `useScroll`+`useSpring` globally on every public route; full `motion` bundle (`180.7 KiB` uncompressed in prod build) is loaded via client components on `/`. |

## 6. Conflicts / Discoveries vs Audit Report
1. **Package Name:** Uses `motion` `^14.14.0` (not `framer-motion`).
2. **`MotionProvider` Already Present:** `MotionConfig reducedMotion="user"` already exists in `src/components/motion/motion-provider.tsx` — confirming the audit's exact warning that `reducedMotion="user"` alone does **not** prevent `opacity: 0` initial states!
3. **`QA-004` True Root Cause:** `Select` already intended `pr-10` in `controls.tsx`, but `CONTROL_SIZE_CLASSES` (`px-4`) after it caused `tailwind-merge` to override `pr-10` across **all** `<Select>` controls (`/give`, `/facilities`, etc.).
4. **`QA-013` Parish Name Origin:** `src/app/admin/layout.tsx` renders `{env.PARISH_NAME}` (environment-driven), NOT a hardcoded string — confirming `QA-013` stays strictly out-of-scope pending business confirmation.
