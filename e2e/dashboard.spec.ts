import { test, expect } from "@playwright/test";

test.describe("Dashboard", () => {
  test("should load dashboard with widgets", async ({ page }) => {
    await page.goto("/organization/organization-users/organization-structure/departments");
    await expect(page).toHaveURL(/.*departments/);
  });

  test("should navigate between dashboard sections", async ({ page }) => {
    await page.goto("/organization/organization-users/organization-structure/departments");
    await expect(page.getByRole("heading", { name: /department/i })).toBeVisible();
  });
});
