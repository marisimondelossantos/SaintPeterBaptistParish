import { expect, test } from "@playwright/test";

const EVIDENCE_DIR = "docs/qa-remediation/evidence";

const MOCK_SCHEDULES = [
  {
    id: "01900000-0000-7000-8000-000000000101",
    title: "Sunday Morning Mass",
    dayOfWeek: 0,
    specialDate: null,
    startTimePht: "06:00:00",
    language: "Bikol",
  },
  {
    id: "01900000-0000-7000-8000-000000000102",
    title: "Sunday Fiesta Livestreamed Mass",
    dayOfWeek: 0,
    specialDate: null,
    startTimePht: "08:00:00",
    language: "Bikol",
  },
  {
    id: "01900000-0000-7000-8000-000000000103",
    title: "Saturday Vigil Mass",
    dayOfWeek: 6,
    specialDate: null,
    startTimePht: "18:00:00",
    language: "Tagalog",
  },
];

const MOCK_FUNDS = [
  {
    id: "01900000-0000-7000-8000-000000000003",
    code: "CARITAS",
    name: "Caritas / Social Action Fund",
    description: "Outreach fund",
    goalCentavos: 5000000,
    confirmedCentavos: 1250000,
    confirmedCount: 5,
    pendingCentavos: 250000,
    pendingCount: 1,
    activePledgeCount: 2,
    activePledgeCentavos: 500000,
    goalProgressPercent: 25,
  },
  {
    id: "01900000-0000-7000-8000-000000000002",
    code: "BLDG",
    name: "Church Building & Maintenance Fund",
    description: "Building upkeep",
    goalCentavos: 10000000,
    confirmedCentavos: 4000000,
    confirmedCount: 10,
    pendingCentavos: 0,
    pendingCount: 0,
    activePledgeCount: 1,
    activePledgeCentavos: 1000000,
    goalProgressPercent: 40,
  },
];

const MOCK_FUNDS_RESPONSE = {
  funds: MOCK_FUNDS,
  summary: {
    totalConfirmedCentavos: 5250000,
    totalConfirmedCount: 15,
    totalPendingCentavos: 250000,
    totalPendingCount: 1,
    totalActivePledgeCount: 3,
    updatedAt: "2026-12-19T00:00:00.000Z",
  },
};

const MOCK_FACILITIES = [
  { id: "01900000-0000-7000-8000-000000000201", name: "Adoration Chapel", capacity: 60 },
  { id: "01900000-0000-7000-8000-000000000202", name: "Main Church", capacity: 600 },
  { id: "01900000-0000-7000-8000-000000000203", name: "Parish Hall", capacity: 200 },
];

test.describe("SPBP QA Remediation Regression Suite", () => {
  test("QA-001: /masses keeps selected Mass schedule and date consistent and validates payload", async ({
    page,
  }) => {
    let submittedPayload: Record<string, unknown> | undefined;

    await page.route("**/api/public/masses/schedules", async (route) => {
      await route.fulfill({ status: 200, json: { schedules: MOCK_SCHEDULES } });
    });
    await page.route("**/api/public/mass-intentions", async (route) => {
      submittedPayload = route.request().postDataJSON() as Record<string, unknown>;
      await route.fulfill({
        status: 201,
        json: { trackingCode: "SPBP-TEST-0001-0001", status: "PENDING_APPROVAL" },
      });
    });

    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/masses", { waitUntil: "load" });
    await expect(page.locator("#mass-date")).toBeVisible();

    // Select Sunday 08:00 Mass card -> date must be a Sunday (UTC/PHT weekday === 0)
    await page.getByRole("button", { name: /Sunday Fiesta Livestreamed Mass/i }).click();
    const dateInput = page.locator("#mass-date");
    const timeInput = page.locator("#mass-time");
    await expect(timeInput).toHaveValue("08:00");
    const sundayDate = await dateInput.inputValue();
    expect(new Date(`${sundayDate}T12:00:00+08:00`).getUTCDay()).toBe(0);

    // Switching to Saturday 18:00 card updates date to a Saturday (weekday === 6)
    await page.getByRole("button", { name: /Saturday Vigil Mass/i }).click();
    await expect(timeInput).toHaveValue("18:00");
    const saturdayDate = await dateInput.inputValue();
    expect(new Date(`${saturdayDate}T12:00:00+08:00`).getUTCDay()).toBe(6);

    // Manually changing date back to Sunday clears mismatched Saturday schedule binding
    await dateInput.fill(sundayDate);
    await expect(
      page.getByRole("button", { name: /Saturday Vigil Mass/i })
    ).toHaveAttribute("aria-pressed", "false");

    // Re-select Sunday 08:00, fill required fields, verify submitted payload matches UI
    await page.getByRole("button", { name: /Sunday Fiesta Livestreamed Mass/i }).click();
    await expect(dateInput).toHaveValue(sundayDate);
    await page.locator("#mass-offered-for").fill("Thanksgiving of the QA Test Family");
    await page.locator("#mass-requested-by").fill("Maria Santos");
    await page.getByRole("button", { name: /Submit Mass Intention/i }).click();

    await expect(page.getByText("SPBP-TEST-0001-0001", { exact: true })).toBeVisible();
    expect(submittedPayload).toBeDefined();
    const payload = submittedPayload!;
    expect(payload.massScheduleId).toBe(MOCK_SCHEDULES[1].id);
    expect(payload.targetMassDate).toBe(sundayDate);
    expect(payload.targetMassTime).toBe("08:00");

    await page.screenshot({ path: `${EVIDENCE_DIR}/after-01-masses-desktop.png` });
  });

  test("QA-002: Header fits cleanly without clipping at 320px, 375px, 390px, and 1440px", async ({
    page,
  }) => {
    for (const vp of [
      { width: 320, height: 568 },
      { width: 375, height: 812 },
      { width: 390, height: 844 },
      { width: 1440, height: 900 },
    ]) {
      await page.setViewportSize(vp);
      await page.goto("/", { waitUntil: "load" });
      await expect(page.locator("header")).toBeVisible();
      const metrics = await page.evaluate(() => {
        const menuBtn = Array.from(document.querySelectorAll("header button")).find((b) =>
          b.textContent?.includes("Menu")
        );
        return {
          scrollWidth: document.documentElement.scrollWidth,
          innerWidth: window.innerWidth,
          menuRight: menuBtn ? menuBtn.getBoundingClientRect().right : null,
        };
      });
      expect(metrics.scrollWidth).toBeLessThanOrEqual(metrics.innerWidth);
      if (vp.width < 1024 && metrics.menuRight !== null) {
        expect(metrics.menuRight).toBeLessThanOrEqual(vp.width);
      }
      if (vp.width === 320) {
        await page.screenshot({ path: `${EVIDENCE_DIR}/after-02-home-320.png` });
      }
    }
  });

  test("QA-003: Scroll-reveal content stays visible under reduced motion and normal scrolling", async ({
    browser,
  }) => {
    const reducedCtx = await browser.newContext({ reducedMotion: "reduce" });
    const page = await reducedCtx.newPage();
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/", { waitUntil: "load" });
    await expect(page.locator("main")).toBeVisible();

    const hiddenCount = await page.evaluate(() => {
      return Array.from(document.querySelectorAll("main section, main [class*='motion-reduce']"))
        .filter((el) => parseFloat(getComputedStyle(el).opacity) < 0.99).length;
    });
    expect(hiddenCount).toBe(0);
    await page
      .waitForFunction(
        () => {
          const img = document.querySelector("main img") as HTMLImageElement | null;
          return !img || (img.complete && img.naturalWidth > 0);
        },
        { timeout: 5000 }
      )
      .catch(() => {});
    await page.screenshot({ path: `${EVIDENCE_DIR}/after-03-home-reduced-motion.png`, fullPage: true });
    await reducedCtx.close();

    const normalCtx = await browser.newContext({ reducedMotion: "no-preference" });
    const page2 = await normalCtx.newPage();
    await page2.setViewportSize({ width: 1440, height: 900 });
    await page2.goto("/", { waitUntil: "load" });
    await expect(page2.locator("main")).toBeVisible();
    await page2.evaluate(async () => {
      for (let y = 0; y <= document.body.scrollHeight; y += 600) {
        window.scrollTo(0, y);
        await new Promise((r) => setTimeout(r, 120));
      }
      window.scrollTo(0, 0);
      await new Promise((r) => setTimeout(r, 250));
    });
    const faqOpacity = await page2
      .getByRole("heading", { name: /How the Parish Office Works Online/i })
      .evaluate((el) => {
        let cur: HTMLElement | null = el as HTMLElement;
        let minOp = 1;
        while (cur && cur.tagName !== "BODY") {
          minOp = Math.min(minOp, parseFloat(getComputedStyle(cur).opacity));
          cur = cur.parentElement;
        }
        return minOp;
      });
    expect(faqOpacity).toBeGreaterThanOrEqual(0.99);
    await normalCtx.close();
  });

  test("QA-004: /give and /facilities native <select> reserves right padding for chevron", async ({
    page,
  }) => {
    await page.route("**/api/public/funds", async (route) => {
      await route.fulfill({ status: 200, json: MOCK_FUNDS_RESPONSE });
    });
    await page.route("**/api/public/facilities", async (route) => {
      await route.fulfill({ status: 200, json: { facilities: MOCK_FACILITIES, events: [] } });
    });

    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto("/give", { waitUntil: "load" });
    const giveSelect = page.locator("#give-fund");
    await expect(giveSelect).toBeVisible();
    await expect(giveSelect).toHaveValue(MOCK_FUNDS[0].id);
    const givePad = await giveSelect.evaluate((el) => parseFloat(getComputedStyle(el).paddingRight));
    expect(givePad).toBeGreaterThanOrEqual(40);
    await giveSelect.selectOption(MOCK_FUNDS[1].id);
    await expect(giveSelect).toHaveValue(MOCK_FUNDS[1].id);
    await page.screenshot({ path: `${EVIDENCE_DIR}/after-04-give-mobile-375.png` });

    await page.goto("/facilities", { waitUntil: "load" });
    const facSelect = page.locator("main select").first();
    await expect(facSelect).toBeVisible();
    const facPad = await facSelect.evaluate((el) => parseFloat(getComputedStyle(el).paddingRight));
    expect(facPad).toBeGreaterThanOrEqual(40);
  });

  test("QA-005: Mobile drawer dismisses via Escape and restores focus; skip link works", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/", { waitUntil: "load" });
    await expect(page.locator("header")).toBeVisible();
    await page.keyboard.press("Tab");
    const skipLink = page.getByRole("link", { name: /Skip to main content/i });
    await expect(skipLink).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(page.locator("#main-content")).toBeFocused();

    await page.setViewportSize({ width: 375, height: 812 });
    const menuBtn = page.getByRole("button", { name: /^Menu$/i });
    await menuBtn.click();
    await expect(page.locator("#public-mobile-menu")).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.locator("#public-mobile-menu")).toBeHidden();
    await expect(menuBtn).toBeFocused();
  });

  test("QA-010: Custom 404 page has meaningful title and <main> landmark", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/nonexistent-qa-test-404", { waitUntil: "load" });
    await expect(page).toHaveTitle(/Page Not Found/i);
    await expect(page.locator("main")).toHaveCount(1);
    await expect(page.locator("main").getByRole("heading", { level: 1 })).toBeVisible();
    await page.screenshot({ path: `${EVIDENCE_DIR}/after-05-404-desktop.png` });
  });

  test("QA-011: Tracking code inputs on / and /track have stable id and name attributes", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/", { waitUntil: "load" });
    const homeInput = page.locator("#home-track-code");
    await expect(homeInput).toHaveAttribute("name", "trackingCode");

    await page.goto("/track", { waitUntil: "load" });
    const trackInput = page.locator("#track-code-input");
    await expect(trackInput).toHaveAttribute("name", "trackingCode");
  });
});
