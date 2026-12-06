import { afterEach, beforeEach, describe, it, expect, vi } from "vitest";
import { postAuthDestination } from "@app/auth/postAuthDestination";
import { canOpenPath, postLoginPath } from "@/screens/auth/LoginPage";
import { cacheOrganizationSetupComplete, ORGANIZATION_SETUP_WIZARD_PATH } from "@/navigation/organizationSetupState";

describe("postAuthDestination", () => {
  const storage = new Map<string, string>();

  beforeEach(() => {
    storage.clear();
    vi.stubGlobal("localStorage", {
      getItem: (key: string) => storage.get(key) ?? null,
      setItem: (key: string, value: string) => storage.set(key, value),
      clear: () => storage.clear(),
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("sends a platform owner into the SaaS admin dashboard", () => {
    expect(postAuthDestination(["*"], "acme")).toBe(
      "/saas-admin/dashboard/overview",
    );
  });

  it("sends created staff to their first permitted area", () => {
    expect(postAuthDestination(["admin.organizations.read"], "acme")).toBe(
      "/saas-admin/organizations/all-organizations",
    );
    expect(postAuthDestination(["admin.staff.manage"], "acme")).toBe(
      "/saas-admin/staff-management/staff-accounts",
    );
  });

  it("falls back to the organization workspace for users without control-plane access", () => {
    expect(postAuthDestination(["incidents.read"], "acme")).toBe(
      "/organization/employee-center/employee-center",
    );
    expect(postAuthDestination(["requests.read_assigned"], "acme")).toBe(
      "/instances/acme/work/6/requests",
    );
    expect(postAuthDestination([], "acme")).toBe(
      "/instance-selector",
    );
    expect(postAuthDestination([])).toBe("/instance-selector");
  });

  it("routes new organization administrators through setup before saved destinations", () => {
    const permissions = [
      "dashboard.read",
      "organization.update",
      "settings.manage",
    ];

    expect(postAuthDestination(permissions, "acme")).toBe(
      ORGANIZATION_SETUP_WIZARD_PATH,
    );
    expect(
      postLoginPath(
        { returnTo: "/organization/dashboard/organization-overview" },
        permissions,
        "acme",
      ),
    ).toBe(ORGANIZATION_SETUP_WIZARD_PATH);

    cacheOrganizationSetupComplete("acme");
    expect(postAuthDestination(permissions, "acme")).toBe(
      "/organization/dashboard/organization-overview",
    );
  });

  it("does not send read-only organization users through administrator setup", () => {
    expect(
      postAuthDestination(["dashboard.read", "organization.read"], "acme"),
    ).toBe("/organization/dashboard/organization-overview");
  });

  it("only honors same-organization return paths the session can open", () => {
    const permissions = ["requests.read_assigned"];
    expect(
      canOpenPath("/instances/acme/work/6/requests", permissions, "acme"),
    ).toBe(true);
    expect(
      canOpenPath("/instances/other/work/6/requests", permissions, "acme"),
    ).toBe(false);
    expect(
      canOpenPath("/instances/acme/work/6/requests", [], "acme"),
    ).toBe(false);
    expect(canOpenPath("//example.com", permissions, "acme")).toBe(false);

    expect(
      postLoginPath(
        { returnTo: "/instances/other/work/6/requests" },
        permissions,
        "acme",
      ),
    ).toBe("/instances/acme/work/6/requests");
  });
});
