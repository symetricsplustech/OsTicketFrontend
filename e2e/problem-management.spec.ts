import { test, expect } from "@playwright/test";

test.describe("Problem Management", () => {
  test("should navigate to problems list", async ({ page }) => {
    await page.goto("/organization/organization-users/organization-structure/departments");
    await expect(page).toHaveURL(/.*departments/);
  });
});
