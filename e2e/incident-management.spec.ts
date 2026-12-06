import { test, expect } from "@playwright/test";

test.describe("Incident Management", () => {
  test("should navigate to incidents list", async ({ page }) => {
    await page.goto("/organization/incident-management/all-incidents");
    await expect(page.getByRole("heading", { name: /incidents/i })).toBeVisible();
  });

  test("should create a new incident", async ({ page }) => {
    await page.goto("/organization/incident-management/all-incidents");
    await page.getByRole("button", { name: /new incident/i }).click();
    await page.getByRole("textbox", { name: /title/i }).fill("Test Incident");
    await page.getByRole("textbox", { name: /description/i }).fill("Test description");
    await page.getByRole("button", { name: /create incident/i }).click();
    await expect(page.getByText(/incident created/i)).toBeVisible();
  });

  test("should open incident detail page", async ({ page }) => {
    await page.goto("/organization/incident-management/all-incidents");
    const firstRow = page.locator("tr").first();
    await firstRow.click();
    await expect(page.getByRole("heading", { name: /incident \-/i })).toBeVisible();
  });

  test("should assign incident", async ({ page }) => {
    await page.goto("/organization/incident-management/all-incidents");
    await page.getByRole("button", { name: /assign/i }).first().click();
    await expect(page.getByText(/incident assigned/i)).toBeVisible();
  });
});
