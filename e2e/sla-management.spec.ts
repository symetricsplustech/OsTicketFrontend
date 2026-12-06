import { test, expect } from "@playwright/test";

test.describe("SLA Management", () => {
  test("should navigate to SLA management", async ({ page }) => {
    await page.goto("/organization/sla-service-performance/sla-policies");
    await expect(page.getByRole("heading", { name: /sla/i })).toBeVisible();
  });

  test("should create a new SLA policy", async ({ page }) => {
    await page.goto("/organization/sla-service-performance/sla-policies");
    await page.getByRole("button", { name: /new sla/i }).click();
    await page.getByRole("textbox", { name: /name/i }).fill("Test SLA");
    await page.getByRole("button", { name: /create sla/i }).click();
    await expect(page.getByText(/sla created/i)).toBeVisible();
  });
});
