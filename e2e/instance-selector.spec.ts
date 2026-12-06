import { test, expect } from "@playwright/test";

test.describe("Instance Selector", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/instance-selector");
  });

  test("should display instance selection page", async ({ page }) => {
    await expect(page).toHaveURL("/instance-selector");
    await expect(page.getByRole("heading", { name: /select your organization/i })).toBeVisible();
  });

  test("should navigate to instance work surface after selection", async ({ page }) => {
    await page.goto("/instance-selector");
    const buttons = page.getByRole("button").filter({ hasText: /Acme/ });
    if ((await buttons.count()) > 0) {
      await buttons.first().click();
      await expect(page).toHaveURL(/.*\/work\/.*/);
    } else {
      await expect(page.getByText(/no organizations available/i)).toBeVisible();
    }
  });
});
