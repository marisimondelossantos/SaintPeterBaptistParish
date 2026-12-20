# SPBP QA Remediation — Implementation Log

**Branch:** `fix/qa-audit-remediation`  
**Base Commit (`main`):** `35184f4`  
**Scope:** Approved Batches A–D (`QA-001`–`QA-006`, `QA-010`, `QA-011`) + Phase 2 Stage 1 (`QA-012`).  
**Production Changes:** None (local branch only; no `.env.local` copied, no production DB accessed, no deploy or push performed).

---

## Batch A — High-Impact Functional Correctness

### QA-001: Mass schedule and date mismatch (`/masses`)
- **Root Cause:** `MassesClient` initialized `targetMassDate` to `todayPhtDateString()` regardless of `initialSelected.dayOfWeek`, and clicking a Mass schedule card updated only `selectedScheduleId` and `targetMassTime` without aligning `targetMassDate`. Changing `targetMassDate` manually also left a stale mismatched `selectedScheduleId` selected. Server-side `POST /api/public/mass-intentions` did not verify that `targetMassDate` matched the selected `massScheduleId`'s weekday or `specialDate`.
- **Files Modified / Added:**
  - `src/lib/masses/schedule-date.ts` (new): pure PHT (`UTC+8`) helpers — `phtDayOfWeek`, `addDaysPht`, `nextDateForMassSchedule`, `doesDateMatchMassSchedule`, `findMatchingScheduleForDateTime`.
  - `src/components/masses/masses-client.tsx`: initializes `targetMassDate` via `nextDateForMassSchedule`; syncs date on schedule card click; clears/re-matches `selectedScheduleId` on manual date/time edits; validates mismatch client-side before submission. Also tightened SSR empty-array fallback handling (`propInitialSchedules.length > 0`) so an empty DB-less SSR render neither overwrites cached schedules nor blocks client refetch, and synced `selectedScheduleId`/`targetMassTime`/`targetMassDate` together when loading without seeded data so default `"09:00"` cannot stay stale.
  - `src/app/api/public/mass-intentions/route.ts`: validates that `massScheduleId` exists, is active, and satisfies `doesDateMatchMassSchedule(body.targetMassDate, schedule)` (returning HTTP `400` on mismatch).
  - `src/i18n/dictionaries/{en,tl,bcl}/common.ts`: added `forms.validation.massScheduleDateMismatch`.
  - `tests/unit/mass-schedule-date.test.ts` (new): 6 unit tests covering PHT weekday math, `nextDateForMassSchedule`, `specialDate`, Saturday/Sunday matching, and schedule re-matching.
- **Deviation / Note:** Server-side enforcement preserves valid `specialDate` overrides and Saturday vigil schedules rather than hardcoding Sunday-only rules.

---

## Batch B — Mobile Usability

### QA-002: 320px mobile header clipping
- **Root Cause:** `PublicHeader` used fixed `px-5`, `shrink-0 gap-3`, and `whitespace-nowrap text-lg` on the brand link, pushing the mobile `Menu` button beyond the `320px` viewport edge.
- **Files Modified:**
  - `src/components/layout/public-header.tsx`: tightened `< 360px` container padding/gap, added `min-w-0` on the brand `<Link>`, scaled the emblem (`h-8 w-8 min-[360px]:h-9 min-[360px]:w-9`), truncated the title cleanly (`truncate text-[15px] min-[360px]:text-lg sm:text-xl`), and adjusted mobile `Menu` horizontal padding (`px-2.5 min-[360px]:px-3.5`).
- **Verification:** Header fits without clipping or horizontal overflow at `320px`, `375px`, `390px`, and `1440px` ([`./evidence/after-02-home-320.png`](./evidence/after-02-home-320.png)).

### QA-004: Donation & facilities `<select>` chevron overlap
- **Root Cause:** `Select` in `src/components/ui/form/controls.tsx` placed `pr-10` *before* `CONTROL_SIZE_CLASSES[uiSize]` (`px-4` / `px-3.5`). `tailwind-merge` dropped `pr-10` in favor of `px-4`/`px-3.5`, shrinking right padding to `16px` (`14px` on `sm`) across every `<Select>` in the app (`/give`, `/facilities`, etc.).
- **Files Modified:**
  - `src/components/ui/form/controls.tsx`: moved `"truncate pr-10"` **after** `CONTROL_SIZE_CLASSES[uiSize]` so `padding-right: 40px` wins cleanly on native `<select>` while preserving native keyboard and screen-reader behavior.
- **Verification:** Both `/give` (`#give-fund`) and `/facilities` (`main select`) compute `padding-right >= 40px` on `375px` mobile with zero overlap ([`./evidence/after-04-give-mobile-375.png`](./evidence/after-04-give-mobile-375.png)).

---

## Batch C — Accessibility & Interaction

### QA-003: Scroll-reveal content remaining at `opacity: 0`
- **Root Cause:** `MotionProvider` already wrapped the app in `<MotionConfig reducedMotion="user">`, confirming `reducedMotion="user"` does **not** disable `opacity: 0` initial states when `IntersectionObserver` does not fire or before scroll/print.
- **Files Modified:**
  - `src/components/motion-primitives/in-view.tsx`: added `useReducedMotion`, a `revealed` latch, `typeof IntersectionObserver === "undefined"` fallback, mount-time viewport check, and `motion-reduce:!opacity-100 motion-reduce:!transform-none`.
  - `src/components/motion-primitives/animated-group.tsx`: applied the same guards with `amount: "some"` and `margin: "0px 0px 40px 0px"`.
  - `src/components/motion/scroll-choreography.tsx`: guarded `Reveal` when `IntersectionObserver` is unavailable.
- **Verification:** Under `reducedMotion: "reduce"`, zero sections/elements remain below `opacity: 0.99` across the entire homepage ([`./evidence/after-03-home-reduced-motion.png`](./evidence/after-03-home-reduced-motion.png)); under normal motion, scrolling to the FAQ keeps headings at `opacity >= 0.99`.

### QA-005: `Escape` dismissal for mobile drawer + skip-to-content link (Hybrid)
- **Root Cause:** `PublicHeader` only handled `Escape` when a desktop dropdown (`openMenuId`) was open, leaving the mobile drawer (`open`) non-dismissible via keyboard, with no focus restoration and no skip-to-content link in the public layout.
- **Files Modified:**
  - `src/components/layout/public-header.tsx`: added `headerRef`, `mobileMenuButtonRef`, `Escape` keydown listener closing the mobile drawer and restoring focus to the `Menu` button, and pointer-down outside dismissal with proper cleanup.
  - `src/app/(public)/[locale]/layout.tsx`: added a focusable skip-to-content link targeting `#main-content` and set `id="main-content" tabIndex={-1}` on `<main>`.
  - `src/i18n/dictionaries/{en,tl,bcl}/common.ts`: added `nav.skipToContent`.

### QA-006: Admin semantic `<h1>` heading structure (10/15 routes)
- **Root Cause:** Only the 5 admin routes using `AdminWorkspaceBar` rendered a page-level `<h1>`; the other 10 authenticated admin routes rendered `<Card>` directly (`<h2>` by default). Note: treated as a semantic heading-structure improvement, not an automatic WCAG 2.2 AA failure.
- **Files Modified / Added:**
  - `src/components/ui/card.tsx`: added optional `titleAs?: "h1" | "h2"` prop (default `"h2"`), preserving exact visual styling.
  - Added `titleAs="h1"` to the single primary `<Card>` on all 10 routes: `src/app/admin/page.tsx`, `audit/page.tsx`, `blogs/page.tsx`, `livestreams/page.tsx`, `offertory/page.tsx`, `priests/page.tsx`, `sacraments/page.tsx`, `sacraments/registers/page.tsx`, `staff/page.tsx`, `sync/page.tsx`.
  - `tests/unit/admin-headings.test.ts` (new): asserts all 15 authenticated admin routes contain exactly 1 `<h1>` source.

---

## Batch D — Technical & Low-Priority Corrections

### QA-010: Custom 404 metadata and `<main>` landmark
- **Root Cause:** Root `src/app/not-found.tsx` exported no `metadata.title`, and `NotFoundCard` rendered a `<div>` wrapper even when displayed full-viewport outside `(public)/[locale]/layout.tsx`.
- **Files Modified:**
  - `src/app/not-found.tsx`: exported `metadata = { title: "Page Not Found — St. Peter Baptist Parish", robots: { index: false, follow: false } }`.
  - `src/components/layout/not-found-card.tsx`: rendered `<main>` when `fullViewport` is `true` and `<div>` when nested inside a locale layout.
- **Deviation / Known Local Windows Build Quirk:** Visual inspection of [`./evidence/after-05-404-desktop.png`](./evidence/after-05-404-desktop.png) showed the local Windows Next.js `15.5.29` build omitted `<link rel="stylesheet">` from `.next/server/app/_not-found.html`. To isolate whether our edit caused it, we tested adding `import "@/app/globals.css"` directly (no change) and then temporarily restored `src/app/not-found.tsx` to untouched `main` (`35184f4`) and rebuilt — **untouched `main` also omitted `<link rel="stylesheet">` on Windows** (while Vercel/Linux production at `https://spbp.ph/nonexistent-qa-test-404` includes `<link rel="stylesheet" href="/_next/static/css/006f5ab84e54cf91.css">`). We restored our clean minimal `export const metadata` edit without speculative CSS hacks, and subsequently **verified on Vercel Linux Preview** (`dpl_3pztU9DU9x7dTBgFo1y5LTpzyMMo`) that `/nonexistent-qa-test-404` renders **100% styled** with `stylesheets: 1`, `<main>`, and `<title>Page Not Found — St. Peter Baptist Parish</title>` ([`./evidence/after-preview-05-404-desktop.png`](./evidence/after-preview-05-404-desktop.png)).

### QA-011: Tracking input `id` and `name` attributes
- **Root Cause:** Tracking `<input>` elements carried `aria-label` only, with no stable `id` or `name`.
- **Files Modified:**
  - `src/components/track/track-client.tsx`: added `id="track-code-input"` and `name="trackingCode"`.
  - `src/components/home/home-editorial-sections.tsx`: added `id="home-track-code"` and `name="trackingCode"`.
  - `src/components/motion/scroll-choreography.tsx`: added `id="quick-track-code"` and `name="trackingCode"`.

---

## Phase 2 — Performance Optimization (Stage 1 Only)

### QA-012: Main-thread motion & scroll overhead
- **Root Cause:** `InfiniteSlider` measured `el.scrollWidth` inside `useEffect` with a `ResizeObserver` and drove marquee motion via JS `motion` `animate()`; `ScrollProgress` ran `useScroll` + `useSpring` globally on every public route; `ProgressiveBlur` rendered a `<motion.div>`.
- **Files Modified:**
  - `src/app/globals.css`: added `@keyframes spbp-marquee-x` / `y`, `.spbp-marquee-*` classes, and `prefers-reduced-motion` override.
  - `src/components/motion-primitives/infinite-slider.tsx`: replaced JS measurement + `ResizeObserver` + `motion` `animate()` with pure CSS marquee.
  - `src/components/motion-primitives/scroll-progress.tsx`: replaced `useScroll`/`useSpring` with a passive `requestAnimationFrame` scroll listener.
  - `src/components/motion-primitives/progressive-blur.tsx`: changed `<motion.div>` to plain `<div>`.
- **Stage 2 Deviation (`LazyMotion`):** `<LazyMotion features={domAnimation}>` was **not** applied because `PublicHeader` (`layoutId="public-nav-active-pill"`) and `AnimatedBackground` use `layoutId` shared-element animations, which require `domMax` rather than `domAnimation`. See [`PERFORMANCE_COMPARISON.md`](./PERFORMANCE_COMPARISON.md) for bundle sizes, bootup reduction (`-85%`), and Lantern simulated-LCP caveat.
