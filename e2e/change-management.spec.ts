import { test, expect } from "@playwright/test";

test.describe("Change Management", () => {
  test("should navigate to changes list", async ({ page }) => {
    await page.goto("/organization/change-management/all-change-requests");
    await expect(page.getByRole("heading", { name: /change/i })).toBeVisible();
  });

  test("should create a new change request", async ({ page }) => {
    await page.goto("/organization/change-management/all-change-requests");
    await page.getByRole("button", { name: /new change/i }).click();
    await page.getByRole("textbox", { name: /title/i }).fill("Test Change");
    await page.getByRole("textbox", { name: /description/i }).fill("Test change description");
    await page.getByRole("button", { name: /create change/i }).click();
    await expect(page.getByText(/change created/i)).toBeVisible();
  });
});
