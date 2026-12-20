# SPBP QA Remediation — Performance Comparison (`QA-012`)

**Tooling:** Lighthouse CLI `13.9.0`, mobile emulation (`412×823`, DPR `1.75`, `throttlingMethod: "simulate"`, Chrome `159.0.0.0`), categories: `performance,accessibility,best-practices,seo`.  
**Target Route:** `/` (homepage).  
**Environment Note:** Production runs hit `https://spbp.ph` (Vercel Linux CDN + live DB). Local runs hit `http://localhost:3025` (Windows `next start` with `output: "standalone"` warning, no CDN, no DB → empty schedules/news/priests).

---

## 1. Executive Takeaway (Stage 1 Only)

Stage 1 (`InfiniteSlider` pure CSS marquee removing `el.scrollWidth` + `ResizeObserver` + `motion` `animate()`, `ScrollProgress` passive `rAF` listener, `ProgressiveBlur` plain `<div>`) delivered a **large, deterministic reduction in motion-library bundle size and bootup cost**:

- **Motion chunk size:** `180.7 KiB` raw / `61.7 KiB` gz / `53.9 KiB` br → **`151.2 KiB` raw / `51.0 KiB` gz / `44.7 KiB` br** (**`-29.5 KiB` raw / `-10.7 KiB` gz / `-9.2 KiB` br**, `-16.3%` raw / `-17.3%` gz).
- **Motion chunk bootup time:** `954 ms` (prod median) / `791 ms` (local before median) → **`115 ms` (local after median)** (**`-676 ms` / `-85.5%`** vs local before, **`-839 ms` / `-87.9%`** vs prod median).
- **Honest simulated-score caveat:** On local Windows `headless=new`, simulated Lighthouse median Performance was **`51`** (`LCP 5,894 ms`, `TBT 1,906 ms`) vs local before median **`55`** (`LCP 5,908 ms`, `TBT 1,193 ms`) and warm run 3 **`87`** (`LCP 1,198 ms`, `TBT 484 ms`). See Section 4 for the exact **observed-vs-simulated Lantern cliff** explaining why 5 of 6 local runs reported `~5,900 ms` simulated LCP while actual **observed LCP remained `1,139–1,340 ms`**.

**Conclusion:** Stage 1's motion-bundle win is verified on the live Linux Vercel Preview CDN (`dpl_3pztU9DU9x7dTBgFo1y5LTpzyMMo`): motion chunk bootup dropped **`954 ms → 138 ms` median (`-85.5%`, `-816 ms`)**, total byte weight dipped from `891.4 KB` to `885.6 KB`, and `Accessibility 100 / CLS 0` held across all 3 runs. Simulated median Performance (`73`, `LCP 1,447 ms`, `TBT 1,319 ms`) still showed high variance (`Perf 69 → 73 → 85`, `TBT 2,928 → 1,319 → 583 ms`) driven by transient `Unattributable` long tasks and non-motion hydration/layout work (`1255` RSC + `styleLayout`), mirroring the original production outlier (`Perf 70 / TBT 2,173 ms`). `QA-012` therefore remains **`PARTIALLY RESOLVED`**, with Stage 3 RSC/font work recommended as a separate follow-up.

---

## 1b. Vercel Preview CDN 3-Run Mobile Lighthouse (`https://saint-peter-baptist-parish-icwa2ootl-persymon.vercel.app/`)

*(Lighthouse `13.9.0`, mobile emulation, accessed via temporary `_vercel_share` bypass cookie deleted immediately after completion. Zero runtime errors across all 3 runs.)*

| Run | Perf | A11y / BP / SEO* | Obs FCP / LCP | Sim FCP / LCP | TBT | CLS | SI | Motion (`4264`) Bootup | RSC (`1255`) | React DOM (`4bd1b696`) | `styleLayout` | Max Long Task |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| [`preview-perf-run1.json`](./evidence/preview-perf-run1.json) | 69 | 100 / 92 / 61 | 1,706 ms | 1,447 ms | 2,928 ms | 0 | 3,646 ms | 138 ms (`75 ms` scr) | 816 ms | 839 ms | 1,120 ms | 1,769 ms (`Unattributable`) |
| [`preview-perf-run2.json`](./evidence/preview-perf-run2.json) | 73 | 100 / 92 / 61 | 1,772 ms | 1,713 ms | 1,319 ms | 0 | 3,445 ms | 309 ms (`157 ms` scr) | 642 ms | 74 ms | 1,035 ms | 993 ms (`Unattributable`) |
| [`preview-perf-run3.json`](./evidence/preview-perf-run3.json) | 85 | 100 / 92 / 61 | 1,284 ms | 1,252 ms | 583 ms | 0 | 2,973 ms | 78 ms (`44 ms` scr) | 614 ms | 313 ms | 773 ms | 277 ms |
| **Preview Median** | **73** | **100 / 92 / 61** | **1,706 ms** | **1,447 ms** | **1,319 ms** | **0** | **3,445 ms** | **138 ms** | **642 ms** | **313 ms** | **1,035 ms** | **993 ms** |
| **Prod Baseline Median** | **89** | **100 / 100 / 100** | — | **1,171 ms** | **406 ms** | **0** | **2,861 ms** | **954 ms** (`2629`) | — | — | **644 ms** | — |

*\*Discarded warmup runs recorded transparently: prior-session warmup `Perf 92 / LCP 1,406 ms / TBT 308 ms`; current-session warmup `Perf 69 / LCP 1,313 ms / TBT 2,915 ms`.*

### Root-Cause Attribution (Preview vs Production)
- **Stage 1 motion win verified live:** Motion chunk bootup fell **`954 ms → 138 ms` median (`-85.5%`, `-816 ms`)**, and total transferred bytes fell from `891.4 KB` (`prod-run1`) to `885.6 KB` (`prev-run1`).
- **Preview-only `BP 92` (vs prod `100`):** Vercel's preview toolbar script (`https://vercel.live/_next-live/feedback/feedback.js`) is blocked by the app's CSP (`script-src 'self' 'unsafe-inline'`), triggering `errors-in-console` and `inspector-issues`. Does not apply on `spbp.ph`.
- **Preview-only `SEO 61` (vs prod `100`):** Vercel automatically emits `noindex` / crawl-blocking rules (`is-crawlable`, `robots-txt`) on `.vercel.app` preview URLs. Does not apply on `spbp.ph`.
- **Why TBT varied (`2,928 → 1,319 → 583 ms`):** Tracks monotonic decay of `Unattributable` long tasks (`1,769 → 993 → 277 ms`) alongside non-motion work (`1255` RSC `614–816 ms`, `styleLayout` `773–1,120 ms`). This mirrors the original production outlier (`Perf 70 / TBT 2,173 ms`) and points to transient host CPU / non-motion hydration contention rather than a Stage 1 code regression. Note: `numTasksOver500ms` was `0` on all runs (Lighthouse internal metric); long-task durations above come from `long-tasks` trace attribution.

---

## 2. Production Baseline (`https://spbp.ph`, 3-Run Sequential + Prior Outlier)

*(Source: `spbp-qa-audit-bundle/lighthouse-reports/standard-lighthouse-home-mobile*.json`)*

| Run | Perf | A11y / BP / SEO | FCP | Sim LCP | Obs LCP | TBT | CLS | SI | Motion Chunk (`2629`) Bootup | `styleLayout` |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Prod Run 1 | 89 | 100 / 100 / 100 | 1,171 ms | 1,171 ms | 1,908 ms | 406 ms | 0 | 3,609 ms | 957 ms | 644 ms |
| Prod Run 2 | 89 | 100 / 100 / 100 | 1,184 ms | 1,184 ms | — | 424 ms | 0 | 2,861 ms | 954 ms | 704 ms |
| Prod Run 3 | 93 | 100 / 100 / 100 | 1,129 ms | 1,129 ms | — | 299 ms | 0 | 2,584 ms | 857 ms | 530 ms |
| **Prod Median** | **89** | **100 / 100 / 100** | **1,171 ms** | **1,171 ms** | — | **406 ms** | **0** | **2,861 ms** | **954 ms** | **644 ms** |
| *Prior Outlier* | *70* | *100 / 100 / 100* | *1,521 ms* | *1,521 ms* | — | *2,173 ms* | *0* | *3,692 ms* | *1,851 ms* | *1,226 ms* |

---

## 3. Local Before vs After Stage 1 (`http://localhost:3025`, 3-Run Mobile)

### Before Stage 1 (Batches A–D only; [`before-perf-run1..3.json`](./evidence/before-perf-run1.json))

| Run | Perf | A11y / BP / SEO | Obs FCP | Sim FCP | Obs LCP | Sim LCP | Sim TBT | CLS | SI | Motion (`2629`) Bootup | `styleLayout` |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| [`before-perf-run1.json`](./evidence/before-perf-run1.json) | 49 | 100 / 100 / 100 | 671 ms | 964 ms | 1,622 ms | 6,020 ms | 2,378 ms | 0 | 3,205 ms | 1,155 ms | 949 ms |
| [`before-perf-run2.json`](./evidence/before-perf-run2.json) | 55 | 100 / 100 / 100 | 404 ms | 1,047 ms | 1,221 ms | 5,908 ms | 1,193 ms | 0 | 2,567 ms | 689 ms | 1,143 ms |
| [`before-perf-run3.json`](./evidence/before-perf-run3.json) | 87 | 100 / 100 / 100 | 847 ms | 1,198 ms | 847 ms | 1,198 ms | 484 ms | 0 | 2,636 ms | 791 ms | 1,203 ms |
| **Median** | **55** | **100 / 100 / 100** | **671 ms** | **1,047 ms** | **1,221 ms** | **5,908 ms** | **1,193 ms** | **0** | **2,636 ms** | **791 ms** | **1,143 ms** |

### After Stage 1 (warmed `/_next/image` cache + 1 discarded LH warmup; [`after-perf-run1..3.json`](./evidence/after-perf-run1.json))

| Run | Perf | A11y / BP / SEO | Obs FCP | Sim FCP | Obs LCP | Sim LCP | Sim TBT | CLS | SI | Motion (`4264`) Bootup | `styleLayout` |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| [`after-perf-run1.json`](./evidence/after-perf-run1.json) | 56 | 100 / 100 / 100 | 355 ms | 1,017 ms | 1,139 ms | 5,893 ms | 1,002 ms | 0 | 2,440 ms | 124 ms | 1,055 ms |
| [`after-perf-run2.json`](./evidence/after-perf-run2.json) | 51 | 100 / 100 / 100 | 355 ms | 1,017 ms | 1,339 ms | 5,894 ms | 1,943 ms | 0 | 2,683 ms | 100 ms | 1,286 ms |
| [`after-perf-run3.json`](./evidence/after-perf-run3.json) | 50 | 100 / 100 / 100 | 389 ms | 1,053 ms | 1,340 ms | 5,907 ms | 1,906 ms | 0 | 2,873 ms | 115 ms | 1,304 ms |
| **Median** | **51** | **100 / 100 / 100** | **355 ms** | **1,017 ms** | **1,339 ms** | **5,894 ms** | **1,906 ms** | **0** | **2,683 ms** | **115 ms** | **1,286 ms** |

**All 3 runs preserve `Accessibility 100 / Best Practices 100 / SEO 100 / CLS 0`.**

---

## 4. Root-Cause Analysis of Local `~5,900 ms` Simulated LCP & High Local TBT

1. **Lantern `obsFCP < obsLCP` cliff:** On every run where the LCP `<h1 class="mt-3">` painted in a later frame than FCP (`before-1`: `671 vs 1,622 ms`; `before-2`: `404 vs 1,221 ms`; `after-1`: `355 vs 1,139 ms`; `after-2`: `355 vs 1,339 ms`; `after-3`: `389 vs 1,340 ms`), Lighthouse Lantern placed the `<h1>` behind the full font (`144 KiB + 129 KiB + 27 KiB` woff2s) and JS hydration chain, projecting `~5,893–6,020 ms` simulated LCP. When FCP and LCP occurred on the same frame (`before-3`: `847/847 ms`; `prod-run1`: `1,908/1,908 ms`), simulated LCP stayed at `1,171–1,198 ms`.
2. **Remaining local main-thread work (outside Stage 1 motion scope):** In `after-perf-run1.json`, top bootup items are:
   - HTML / style & layout: `1,320 ms` (`styleLayout`: `1,055–1,304 ms`)
   - Unattributable browser work: `682 ms`
   - Next.js App Router / RSC runtime (`1255-9bfe3949ae83ff7f.js`): `676 ms` (`609 ms` scripting)
   - Webpack runtime (`webpack-0326bc56f02e9e52.js`): `535 ms` (`524 ms` scripting)
   - Motion chunk (`4264-3ab1f564d251f1a2.js`): down to **`124 ms`** (`69 ms` scripting)
3. **Why local `next start` is noisier than Vercel:** Running `next start` against an `output: "standalone"` build on Windows without edge caching, Brotli/CDN, or DB content produces different hydration/font timing and higher CPU contention than production Vercel Linux.

---

## 5. Final Chunk Size Breakdown (Raw / Gzip / Brotli)

| Role | Chunk (Before → After) | Raw KiB | Gzip KiB | Brotli KiB | Delta (Raw / Gz / Br) |
|---|---|---:|---:|---:|---|
| **Motion** | `2629-187bebd79052c5a3.js` → `4264-3ab1f564d251f1a2.js` | `180.7` → **`151.2`** | `61.7` → **`51.0`** | `53.9` → **`44.7`** | **`-29.5` / `-10.7` / `-9.2 KiB`** |
| Next.js RSC / App Router | `1255-b6670f7e156ec557.js` → `1255-9bfe3949ae83ff7f.js` | `170.6` → `170.1` | — → `45.6` | — → `37.3` | `-0.5 KiB` raw |
| React DOM | `4bd1b696-100b9d70ed4e49c1.js` → `4bd1b696-f785427dddbba9fb.js` | `169.0` → `169.0` | — → `53.1` | — → `45.6` | `0.0 KiB` raw |
| Framework | `framework-a4e962729d2f339b.js` | `213.9` | `67.3` | `57.1` | Unchanged |
| Shared App Chunk | `930-e9233bab80c22b29.js` | `193.6` | `55.6` | `39.6` | — |
| Main | `main-ead54789a537b6ba.js` | `119.8` | `34.7` | `29.7` | — |
| Polyfills | `polyfills-42372ed130431b0a.js` | `110.0` | `38.7` | `34.3` | — |

*(Note: `before` gzip/Brotli sizes were only recorded for the motion chunk `2629`; `after` values were measured directly from `.next/static/chunks/*.js` using Node `zlib.gzipSync` / `zlib.brotliCompressSync`.)*

---

## 6. Deferred Optimizations (Stages 2 & 3)

- **Stage 2 — `<LazyMotion features={domAnimation}>` (Deferred):** `PublicHeader` (`layoutId="public-nav-active-pill"`) and `AnimatedBackground` depend on `layoutId` shared-element transitions, which require `domMax` rather than `domAnimation`. Switching to `domAnimation` would break active-pill navigation animations; converting to CSS transitions would be a broader refactor beyond controlled Stage 1 scope.
- **Stage 3 — Server Components / Font Weight Optimization (Recommended Follow-Up):**
  - The largest remaining main-thread costs on `/` are Next.js RSC hydration (`1255`, `676 ms`), webpack (`535 ms`), and `styleLayout` (`1,055–1,304 ms`), alongside `2 × 144 KiB + 129 KiB` self-hosted Google font woff2 downloads.
  - Subsetting or reducing `Newsreader` italic/opsz axis weights and keeping purely static homepage editorial blocks outside client motion wrappers would target the Lantern `obsFCP < obsLCP` font-swap cliff directly — worth evaluating on a Vercel preview deployment in a separate follow-up PR.
