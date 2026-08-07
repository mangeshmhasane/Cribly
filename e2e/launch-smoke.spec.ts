import { expect, test } from "@playwright/test";

async function expectNoHorizontalOverflow(page: import("@playwright/test").Page) {
  const overflow = await page.evaluate(() => {
    const root = document.documentElement;

    return root.scrollWidth - root.clientWidth;
  });

  expect(overflow).toBeLessThanOrEqual(2);
}

test.describe("public launch smoke", () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => {
      window.sessionStorage.setItem("pg_finder_auth_prompt_dismissed_for_tab", "true");
    });
  });

  test("home page is usable on desktop and mobile", async ({ page }) => {
    await page.goto("/");

    await expect(page.getByRole("heading", { name: /your crib/i })).toBeVisible();
    await expect(page.getByRole("button", { name: /^search$/i })).toBeVisible();
    await expect(page.getByRole("heading", { name: /popular destinations/i })).toBeVisible();
    await expect(page.getByRole("heading", { name: /find by stay type/i })).toBeVisible();
    await expectNoHorizontalOverflow(page);
  });

  test("PG listing page loads filters and cards", async ({ page }, testInfo) => {
    await page.goto("/pgs");

    await expect(page.getByRole("button", { name: /update search/i })).toBeVisible();
    if (testInfo.project.name === "mobile-chrome") {
      await expect(page.getByRole("button", { name: /filters/i })).toBeVisible();
    } else {
      await expect(page.locator("aside").getByRole("heading", { name: /filters/i })).toBeVisible();
    }
    await expectNoHorizontalOverflow(page);
  });

  test("mobile filter and sort sheets open cleanly", async ({ page, browserName }, testInfo) => {
    test.skip(testInfo.project.name !== "mobile-chrome", "Mobile-only control");

    await page.goto("/pgs");

    await page.getByRole("button", { name: /filters/i }).click();
    const filterSheet = page.getByRole("dialog", { name: /mobile filters/i });
    await expect(filterSheet.getByRole("heading", { name: /^filters$/i })).toBeVisible();
    await expect(filterSheet.getByText(/quick filters/i)).toBeVisible();
    await expect(filterSheet.getByLabel("AC", { exact: true })).toHaveCount(1);
    await expect(filterSheet.getByLabel("Non-AC", { exact: true })).toHaveCount(1);
    await expect(filterSheet.getByRole("button", { name: /^show properties$/i })).toBeVisible();
    await filterSheet.getByRole("button", { name: /close filters/i }).click();

    await page.getByRole("button", { name: /^sort$/i }).click();
    const sortSheet = page.getByRole("dialog", { name: /mobile sort/i });
    await expect(sortSheet.getByRole("heading", { name: /sort by/i })).toBeVisible();
    await expect(sortSheet.getByText(/price - low to high/i)).toBeVisible();
    await expect(sortSheet.getByRole("button", { name: /confirm/i })).toBeVisible();

    expect(browserName).toBe("chromium");
    await expectNoHorizontalOverflow(page);
  });

  test("mobile filters submit selected values from the sheet", async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== "mobile-chrome", "Mobile-only control");

    await page.goto("/pgs");

    await page.getByRole("button", { name: /filters/i }).click();
    const filterSheet = page.getByRole("dialog", { name: /mobile filters/i });

    await filterSheet.getByText("Verified PG").click();
    await filterSheet.getByText("Below Rs 8,000").click();
    await filterSheet.getByText("Double").click();
    await filterSheet.getByText("Women").click();
    await filterSheet.getByText("Food").click();

    await expect(filterSheet.getByLabel("Verified PG")).toBeChecked();
    await expect(filterSheet.getByLabel("Below Rs 8,000")).toBeChecked();
    await expect(filterSheet.getByLabel("Double")).toBeChecked();
    await expect(filterSheet.getByLabel("Women")).toBeChecked();
    await expect(filterSheet.getByLabel("Food")).toBeChecked();

    await filterSheet.getByRole("button", { name: /^show properties$/i }).click();

    await expect(page).toHaveURL(/quickFilter=VERIFIED/);
    await expect(page).toHaveURL(/budgetRange=UNDER_8000/);
    await expect(page).toHaveURL(/sharingType=DOUBLE/);
    await expect(page).toHaveURL(/genderAllowed=FEMALE/);
    await expect(page).toHaveURL(/service=FOOD/);
    await expect(page.getByRole("button", { name: /filters/i })).toContainText("5");
    await expectNoHorizontalOverflow(page);
  });

  test("mobile PG detail page keeps gallery, actions, and sections usable", async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== "mobile-chrome", "Mobile-only detail polish");

    await page.goto("/pgs");
    const firstDetailHref = await page.locator("article a[href^='/pgs/']").first().getAttribute("href");
    expect(firstDetailHref).toBeTruthy();
    await page.goto(firstDetailHref!);

    await expect(page.getByRole("link", { name: /open map/i })).toBeVisible();
    await expect(page.getByRole("link", { name: /enquire/i })).toBeVisible();
    await expect(page.getByRole("heading", { name: /pricing/i })).toBeVisible();
    await expect(page.getByRole("heading", { name: /room options/i })).toBeVisible();
    await expect(page.getByRole("heading", { name: /amenities/i })).toBeVisible();
    await expectNoHorizontalOverflow(page);
  });

  test("login popup keeps the simple test OTP flow visible", async ({ page }) => {
    await page.goto("/");
    const loginHeading = page.getByRole("heading", { name: /login \/ signup/i });

    const openedAutomatically = await loginHeading
      .waitFor({ state: "visible", timeout: 1500 })
      .then(() => true)
      .catch(() => false);

    if (!openedAutomatically) {
      await page.getByRole("button", { name: /login/i }).click();
    }

    await expect(loginHeading).toBeVisible();
    await expect(page.getByLabel(/mobile number/i)).toBeVisible();
    await expect(page.getByRole("link", { name: "User Agreement" }).last()).toBeVisible();
    await expectNoHorizontalOverflow(page);
  });

  test("owner mobile portal keeps core tabs usable", async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== "mobile-chrome", "Owner mobile-only portal polish");
    test.setTimeout(60000);

    await page.goto("/owner/login");
    await page.getByRole("button", { name: /fill test login/i }).click();
    await page.getByRole("button", { name: /sign in/i }).click();

    await expect(page).toHaveURL(/\/owner\/dashboard/);
    await expect(page.locator("header").getByAltText("CRIBLY")).toBeVisible();
    await expect(page.getByRole("button", { name: /^menu$/i })).toBeVisible();
    await page.getByRole("button", { name: /^menu$/i }).click();
    await expect(page.getByRole("link", { name: /my properties/i })).toBeVisible();
    await expectNoHorizontalOverflow(page);

    await page.goto("/owner/properties");
    await expect(page.getByRole("heading", { name: /my properties/i })).toBeVisible();
    await expect(page.getByText(/property controls/i)).toBeVisible();
    await expectNoHorizontalOverflow(page);

    await page.goto("/owner/leads");
    await expect(page.getByRole("heading", { name: /^leads$/i })).toBeVisible();
    await expect(page.getByText(/lead desk/i)).toBeVisible();
    await expectNoHorizontalOverflow(page);

    await page.goto("/owner/subscription");
    await expect(page.getByRole("heading", { name: /^subscription$/i })).toBeVisible();
    await expect(page.getByText(/current plan/i).first()).toBeVisible();
    await expectNoHorizontalOverflow(page);

    await page.goto("/owner/properties/new");
    await expect(page.getByRole("heading", { name: /create property/i })).toBeVisible();
    await expect(page.getByRole("link", { name: /^basic$/i })).toBeVisible();
    await expect(page.getByRole("link", { name: /^photos$/i })).toBeVisible();
    await expect(page.getByRole("heading", { name: /primary room type/i })).toBeVisible();
    await page.getByRole("button", { name: /add room type/i }).click();
    await expect(page.getByRole("heading", { name: /room type 2/i })).toBeVisible();
    await expect(page.getByRole("button", { name: /save draft/i })).toBeVisible();
    await expectNoHorizontalOverflow(page);
  });
});
