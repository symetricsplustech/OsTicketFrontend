import { test, expect } from "@playwright/test";

/**
 * FULL HIERARCHY E2E TEST SUITE
 *
 * This test suite covers complete data hierarchy creation, permission testing,
 * role-based access control, organization isolation, and token revocation.
 *
 * PREREQUISITES (run before these tests):
 *   1. Start backend: cd backend && pnpm run dev  (port 3008)
 *   2. Start frontend: cd frontend && pnpm run dev (port 5173)
 *   3. Reset database: cd backend && pnpm run db:reset
 *   4. Seed database: cd backend && pnpm run db:seed
 *   5. Verify backend: curl http://localhost:3008/api/v1/health
 *   6. Verify frontend: curl http://localhost:3000/
 *
 * TEST USERS (from fixtures):
 *   - SaaS Admin: saas.admin@test.example / TestP@ssw0rd!2026
 *   - Org Admin: owner.acme@test.example / TestP@ssw0rd!2026
 *
 * To run: cd frontend && pnpm exec playwright test e2e/full-hierarchy.spec.ts
 */

test.describe("Full Hierarchy - Data Creation & CRUD", () => {

  test.beforeEach(async ({ page }) => {
    // Navigate to login page before each test
    await page.goto("/login");
  });

  test("should complete full incident lifecycle", async ({ page }) => {
    // Login
    await page.fill('input[type="email"]', "owner.acme@test.example");
    await page.fill('input[type="password"]', "TestP@ssw0rd!2026");
    await page.getByRole("button", { name: /sign in/i }).click();
    await expect(page).toHaveURL(/instance-selector/);

    // Select instance
    await page.getByText("Acme Data Center Services").click();
    await expect(page).toHaveURL(/organization/);

    // Navigate to incidents
    await page.getByRole("link", { name: /incidents/i }).click();
    await expect(page).toHaveURL(/incidents/);

    // Create incident
    await page.getByRole("button", { name: /create incident/i }).click();
    await page.getByRole("textbox", { name: /title/i }).fill("E2E Test Incident");
    await page.getByRole("textbox", { name: /description/i }).fill("Created via E2E test");
    await page.getByRole("button", { name: /create incident/i }).click();
    await expect(page.getByText(/incident created/i)).toBeVisible();

    // Verify incident appears in list
    await expect(page.getByText("E2E Test Incident")).toBeVisible();

    // Open incident detail
    await page.getByText("E2E Test Incident").click();
    await expect(page.getByText(/E2E Test Incident/i)).toBeVisible();

    // Update incident
    await page.getByRole("button", { name: /edit/i }).click();
    await page.getByRole("textbox", { name: /description/i }).fill("Updated via E2E test");
    await page.getByRole("button", { name: /save/i }).click();
    await expect(page.getByText(/incident updated/i)).toBeVisible();

    // Resolve incident
    await page.getByRole("button", { name: /resolve/i }).click();
    await page.getByRole("textbox", { name: /resolution/i }).fill("Resolved via E2E test");
    await page.getByRole("button", { name: /confirm resolve/i }).click();
    await expect(page.getByText(/incident resolved/i)).toBeVisible();
  });

  test("should complete problem lifecycle", async ({ page }) => {
    await page.goto("/login");
    await page.fill('input[type="email"]', "owner.acme@test.example");
    await page.fill('input[type="password"]', "TestP@ssw0rd!2026");
    await page.getByRole("button", { name: /sign in/i }).click();
    await page.getByText("Acme Data Center Services").click();

    await page.getByRole("link", { name: /problems/i }).click();
    await expect(page).toHaveURL(/problems/);

    await page.getByRole("button", { name: /create problem/i }).click();
    await page.getByRole("textbox", { name: /title/i }).fill("E2E Test Problem");
    await page.getByRole("textbox", { name: /description/i }).fill("Problem description");
    await page.getByRole("button", { name: /create problem/i }).click();
    await expect(page.getByText(/problem created/i)).toBeVisible();
  });

  test("should complete change lifecycle", async ({ page }) => {
    await page.goto("/login");
    await page.fill('input[type="email"]', "owner.acme@test.example");
    await page.fill('input[type="password"]', "TestP@ssw0rd!2026");
    await page.getByRole("button", { name: /sign in/i }).click();
    await page.getByText("Acme Data Center Services").click();

    await page.getByRole("link", { name: /changes/i }).click();
    await expect(page).toHaveURL(/changes/);

    await page.getByRole("button", { name: /create change/i }).click();
    await page.getByRole("textbox", { name: /title/i }).fill("E2E Test Change");
    await page.getByRole("textbox", { name: /description/i }).fill("Change description");
    await page.getByRole("button", { name: /create change/i }).click();
    await expect(page.getByText(/change created/i)).toBeVisible();
  });

  test("should complete service request lifecycle", async ({ page }) => {
    await page.goto("/login");
    await page.fill('input[type="email"]', "owner.acme@test.example");
    await page.fill('input[type="password"]', "TestP@ssw0rd!2026");
    await page.getByRole("button", { name: /sign in/i }).click();
    await page.getByText("Acme Data Center Services").click();

    await page.getByRole("link", { name: /service requests/i }).click();
    await expect(page).toHaveURL(/service-requests/);

    await page.getByRole("button", { name: /create request/i }).click();
    await page.getByRole("textbox", { name: /title/i }).fill("E2E Test Request");
    await page.getByRole("textbox", { name: /description/i }).fill("Request description");
    await page.getByRole("button", { name: /create request/i }).click();
    await expect(page.getByText(/request created/i)).toBeVisible();
  });

  test("should complete knowledge article lifecycle", async ({ page }) => {
    await page.goto("/login");
    await page.fill('input[type="email"]', "owner.acme@test.example");
    await page.fill('input[type="password"]', "TestP@ssw0rd!2026");
    await page.getByRole("button", { name: /sign in/i }).click();
    await page.getByText("Acme Data Center Services").click();

    await page.getByRole("link", { name: /knowledge/i }).click();
    await expect(page).toHaveURL(/knowledge/);

    await page.getByRole("button", { name: /create article/i }).click();
    await page.getByRole("textbox", { name: /title/i }).fill("E2E Test Article");
    await page.getByRole("textbox", { name: /content/i }).fill("Article content");
    await page.getByRole("button", { name: /create article/i }).click();
    await expect(page.getByText(/article created/i)).toBeVisible();
  });

  test("should complete catalog item lifecycle", async ({ page }) => {
    await page.goto("/login");
    await page.fill('input[type="email"]', "owner.acme@test.example");
    await page.fill('input[type="password"]', "TestP@ssw0rd!2026");
    await page.getByRole("button", { name: /sign in/i }).click();
    await page.getByText("Acme Data Center Services").click();

    await page.getByRole("link", { name: /catalog/i }).click();
    await expect(page).toHaveURL(/catalog/);

    await page.getByRole("button", { name: /create catalog item/i }).click();
    await page.getByRole("textbox", { name: /name/i }).fill("E2E Test Catalog Item");
    await page.getByRole("textbox", { name: /description/i }).fill("Catalog item description");
    await page.getByRole("button", { name: /create catalog item/i }).click();
    await expect(page.getByText(/catalog item created/i)).toBeVisible();
  });
});

test.describe("Role & Permission Testing", () => {

  test("org admin should have full access", async ({ page }) => {
    await page.goto("/login");
    await page.fill('input[type="email"]', "owner.acme@test.example");
    await page.fill('input[type="password"]', "TestP@ssw0rd!2026");
    await page.getByRole("button", { name: /sign in/i }).click();
    await page.getByText("Acme Data Center Services").click();

    // Navigate to all major sections
    const sections = [
      { label: /incidents/i, path: /incidents/ },
      { label: /problems/i, path: /problems/ },
      { label: /changes/i, path: /changes/ },
      { label: /service requests/i, path: /service-requests/ },
      { label: /catalog/i, path: /catalog/ },
      { label: /knowledge/i, path: /knowledge/ },
      { label: /sla/i, path: /sla/ },
      { label: /cmdb/i, path: /cmdb/ },
      { label: /assets/i, path: /assets/ },
      { label: /users/i, path: /users/ },
      { label: /roles/i, path: /roles/ },
      { label: /departments/i, path: /departments/ },
      { label: /sla policies/i, path: /sla-policies/ },
      { label: /workflows/i, path: /workflows/ },
    ];

    for (const section of sections) {
      await page.getByRole("link", { name: section.label }).click();
      await expect(page).toHaveURL(section.path);
    }
  });

  test("itsm manager should have operational access but not admin access", async ({ page }) => {
    // This test assumes an ITSM Manager user exists
    // In a real test, you would create this user first
    test.skip(true, "Requires ITSM Manager user to be created in database");
  });

  test("itsm agent should only see assigned incidents", async ({ page }) => {
    test.skip(true, "Requires ITSM Agent user to be created in database");
  });
});

test.describe("Organization Isolation", () => {

  test("should not see other organization's data", async ({ page }) => {
    // Login as Acme organization admin
    await page.goto("/login");
    await page.fill('input[type="email"]', "owner.acme@test.example");
    await page.fill('input[type="password"]', "TestP@ssw0rd!2026");
    await page.getByRole("button", { name: /sign in/i }).click();
    await page.getByText("Acme Data Center Services").click();

    // Create an incident
    await page.getByRole("link", { name: /incidents/i }).click();
    await page.getByRole("button", { name: /create incident/i }).click();
    await page.getByRole("textbox", { name: /title/i }).fill("Acme Private Incident");
    await page.getByRole("button", { name: /create incident/i }).click();
    await expect(page.getByText(/incident created/i)).toBeVisible();

    // Logout
    await page.getByRole("button", { name: /logout/i }).click();
    await expect(page).toHaveURL(/login/);

    // Register and login as a different organization
    await page.getByRole("link", { name: /register/i }).click();
    await page.getByRole("textbox", { name: /organization name/i }).fill("Test Corp");
    await page.getByRole("textbox", { name: /slug/i }).fill("test-corp");
    await page.getByRole("textbox", { name: /admin first name/i }).fill("Test");
    await page.getByRole("textbox", { name: /admin last name/i }).fill("Corp");
    await page.getByRole("textbox", { name: /admin email/i }).fill("admin@test-corp.example");
    await page.getByRole("textbox", { name: /password/i }).fill("TestP@ssw0rd!2026");
    await page.getByRole("button", { name: /create organization/i }).click();
    await expect(page.getByText(/organization created/i)).toBeVisible();

    // Login as Test Corp admin
    await page.getByRole("textbox", { name: /email/i }).fill("admin@test-corp.example");
    await page.getByRole("textbox", { name: /password/i }).fill("TestP@ssw0rd!2026");
    await page.getByRole("button", { name: /sign in/i }).click();
    await page.getByText("Test Corp").click();

    // Navigate to incidents
    await page.getByRole("link", { name: /incidents/i }).click();
    await expect(page).toHaveURL(/incidents/);

    // Verify Acme incident is NOT visible
    await expect(page.getByText("Acme Private Incident")).not.toBeVisible();
  });
});

test.describe("Token Revocation", () => {

  test("should reject revoked access token", async ({ page }) => {
    // This test requires API access to revoke a token
    // In a real test, you would:
    // 1. Login and capture the access token
    // 2. Call the logout endpoint
    // 3. Try to make an API call with the old token
    // 4. Verify 401 Unauthorized
    test.skip(true, "Requires API access to test token revocation");
  });
});

test.describe("Instance Selector", () => {

  test("should show instance selector after login", async ({ page }) => {
    await page.goto("/login");
    await page.fill('input[type="email"]', "owner.acme@test.example");
    await page.fill('input[type="password"]', "TestP@ssw0rd!2026");
    await page.getByRole("button", { name: /sign in/i }).click();
    await expect(page).toHaveURL(/instance-selector/);
    await expect(page.getByRole("heading", { name: /select your organization/i })).toBeVisible();
  });

  test("should redirect to dashboard after instance selection", async ({ page }) => {
    await page.goto("/login");
    await page.fill('input[type="email"]', "owner.acme@test.example");
    await page.fill('input[type="password"]', "TestP@ssw0rd!2026");
    await page.getByRole("button", { name: /sign in/i }).click();
    await page.getByText("Acme Data Center Services").click();
    await expect(page).toHaveURL(/organization/);
  });
});

test.describe("Dashboard", () => {

  test("should load dashboard with KPI cards", async ({ page }) => {
    await page.goto("/login");
    await page.fill('input[type="email"]', "owner.acme@test.example");
    await page.fill('input[type="password"]', "TestP@ssw0rd!2026");
    await page.getByRole("button", { name: /sign in/i }).click();
    await page.getByText("Acme Data Center Services").click();

    await expect(page).toHaveURL(/organization/);
    await expect(page.getByRole("heading", { name: /dashboard/i })).toBeVisible();
  });
});

test.describe("SLA Management", () => {

  test("should create SLA policy", async ({ page }) => {
    await page.goto("/login");
    await page.fill('input[type="email"]', "owner.acme@test.example");
    await page.fill('input[type="password"]', "TestP@ssw0rd!2026");
    await page.getByRole("button", { name: /sign in/i }).click();
    await page.getByText("Acme Data Center Services").click();

    await page.getByRole("link", { name: /sla/i }).click();
    await expect(page).toHaveURL(/sla/);

    await page.getByRole("button", { name: /create sla/i }).click();
    await page.getByRole("textbox", { name: /name/i }).fill("E2E Test SLA");
    await page.getByRole("textbox", { name: /description/i }).fill("SLA description");
    await page.getByRole("button", { name: /create sla/i }).click();
    await expect(page.getByText(/sla created/i)).toBeVisible();
  });
});

test.describe("Workflow Management", () => {

  test("should create workflow", async ({ page }) => {
    await page.goto("/login");
    await page.fill('input[type="email"]', "owner.acme@test.example");
    await page.fill('input[type="password"]', "TestP@ssw0rd!2026");
    await page.getByRole("button", { name: /sign in/i }).click();
    await page.getByText("Acme Data Center Services").click();

    await page.getByRole("link", { name: /workflows/i }).click();
    await expect(page).toHaveURL(/workflows/);

    await page.getByRole("button", { name: /create workflow/i }).click();
    await page.getByRole("textbox", { name: /name/i }).fill("E2E Test Workflow");
    await page.getByRole("button", { name: /create workflow/i }).click();
    await expect(page.getByText(/workflow created/i)).toBeVisible();
  });
});
