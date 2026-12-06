import { describe, it, expect } from "vitest";
import {
  canAccessOrganizationAdmin,
  canViewOrganizationAdminItem,
  firstAccessibleOrganizationAdminPath,
  ORGANIZATION_ADMIN_NAVIGATION,
  ORGANIZATION_READ_PERMISSIONS,
} from "@/navigation/organizationAdminNavigation";
import { resolveNavigation } from "@/navigation/resolveNavigation";
import {
  canAccessSaasAdmin,
  canViewSaasAdminItem,
  firstAccessibleSaasAdminPath,
  SAAS_ADMIN_NAVIGATION,
} from "@/navigation/saasAdminNavigation";
import { canAny, matchesGrant } from "@services/authorization/permissions";

describe("Permission integration - org admin + saas admin", () => {
  // Simulate a organization admin with limited permissions (e.g., only incidents and problems)
  const LIMITED_ORGANIZATION_ADMIN = [
    "dashboard.read",
    "organization.read",
    "users.read",
    "incidents.read",
    "incident_configuration.read",
    "problems.read",
    "problem_configuration.read",
    "known_errors.read",
  ];

  // Simulate a organization admin with full permissions
  const FULL_ORGANIZATION_ADMIN = [...ORGANIZATION_READ_PERMISSIONS];

  // Simulate a SaaS admin with only organization management
  const SAAS_ORGANIZATION_MANAGER = [
    "admin.dashboard.read",
    "admin.organizations.read",
    "admin.organizations.manage",
  ];

  // Simulate a SaaS admin with staff management
  const SAAS_STAFF_MANAGER = [
    "admin.dashboard.read",
    "admin.staff.read",
    "admin.staff.manage",
    "admin.roles.read",
    "admin.permissions.read",
  ];

  // Platform owner
  const PLATFORM_OWNER = ["*"];

  // Remote Engineer - can only work on assigned incidents/requests
  const REMOTE_ENGINEER = [
    "incidents.read_assigned",
    "incidents.update_assigned",
    "requests.read_assigned",
    "requests.update_assigned",
    "attachments.upload",
    "escalations.create",
    "field_service.request",
    "knowledge.read",
    "dashboard.read",
  ];

  // Field Engineer - can only work on assigned field jobs
  const FIELD_ENGINEER = [
    "field_jobs.read_assigned",
    "field_jobs.update_assigned",
    "field_jobs.check_in",
    "field_jobs.check_out",
    "field_jobs.complete",
    "field_jobs.reschedule_request",
    "attachments.upload",
    "evidence.create",
    "knowledge.read",
    "escalations.create",
    "dashboard.read",
  ];

  // Customer Contact - can only create own tickets and view own requests
  const CUSTOMER_CONTACT = [
    "portal.read",
    "portal.tickets.create",
    "requests.read",
    "requests.create",
  ];

  describe("Organization (Organization Admin) permissions", () => {
    it("limited organization admin can access org admin surface", () => {
      expect(canAccessOrganizationAdmin(LIMITED_ORGANIZATION_ADMIN)).toBe(true);
    });

    it("limited organization admin sees dashboard", () => {
      const dashboardSection = ORGANIZATION_ADMIN_NAVIGATION.find(
        (s) => s.key === "dashboard",
      );
      expect(dashboardSection).toBeDefined();
      expect(canViewOrganizationAdminItem(LIMITED_ORGANIZATION_ADMIN, dashboardSection!.items[0])).toBe(
        true,
      );
    });

    it("limited organization admin sees incidents section", () => {
      const incidentSection = ORGANIZATION_ADMIN_NAVIGATION.find(
        (s) => s.key === "incident-management",
      );
      expect(incidentSection).toBeDefined();
      expect(canViewOrganizationAdminItem(LIMITED_ORGANIZATION_ADMIN, incidentSection!.items[0])).toBe(
        true,
      );
    });

    it("limited organization admin sees problems section", () => {
      const problemSection = ORGANIZATION_ADMIN_NAVIGATION.find(
        (s) => s.key === "problem-management",
      );
      expect(problemSection).toBeDefined();
      expect(canViewOrganizationAdminItem(LIMITED_ORGANIZATION_ADMIN, problemSection!.items[0])).toBe(
        true,
      );
    });

    it("limited organization admin does NOT see change management (missing changes.read)", () => {
      const changeSection = ORGANIZATION_ADMIN_NAVIGATION.find(
        (s) => s.key === "change-management",
      );
      expect(changeSection).toBeDefined();
      expect(
        canViewOrganizationAdminItem(LIMITED_ORGANIZATION_ADMIN, changeSection!.items[0]),
      ).toBe(false);
    });

    it("limited organization admin does NOT see customers section (missing customers.read)", () => {
      const customersSection = ORGANIZATION_ADMIN_NAVIGATION.find(
        (s) => s.key === "customers",
      );
      expect(customersSection).toBeDefined();
      expect(
        canViewOrganizationAdminItem(LIMITED_ORGANIZATION_ADMIN, customersSection!.items[0]),
      ).toBe(false);
    });

    it("limited organization admin does NOT see CMDB (missing cmdb.read)", () => {
      const cmdbSection = ORGANIZATION_ADMIN_NAVIGATION.find(
        (s) => s.key === "cmdb-assets",
      );
      expect(cmdbSection).toBeDefined();
      expect(
        canViewOrganizationAdminItem(LIMITED_ORGANIZATION_ADMIN, cmdbSection!.items[0]),
      ).toBe(false);
    });

    it("full organization admin sees all sections", () => {
      const visibleSections = ORGANIZATION_ADMIN_NAVIGATION.filter((section) =>
        canViewOrganizationAdminItem(FULL_ORGANIZATION_ADMIN, section.items[0]),
      );
      expect(visibleSections.length).toBe(ORGANIZATION_ADMIN_NAVIGATION.length);
    });

    it("firstAccessibleOrganizationAdminPath returns dashboard for limited admin", () => {
      const path = firstAccessibleOrganizationAdminPath(LIMITED_ORGANIZATION_ADMIN);
      expect(path).toBe("/organization/dashboard/organization-overview");
    });

    it("firstAccessibleOrganizationAdminPath returns customers for customers-only admin", () => {
      const path = firstAccessibleOrganizationAdminPath(["customers.read"]);
      expect(path).toBe("/organization/customers/customer-directory");
    });
  });

  describe("SaaS Admin permissions", () => {
    it("SaaS organization manager can access saas admin surface", () => {
      expect(canAccessSaasAdmin(SAAS_ORGANIZATION_MANAGER)).toBe(true);
    });

    it("SaaS organization manager sees dashboard and organizations", () => {
      const visible: string[] = [];
      for (const section of SAAS_ADMIN_NAVIGATION) {
        for (const item of section.items) {
          if (item.hidden) continue;
          if (canViewSaasAdminItem(SAAS_ORGANIZATION_MANAGER, section, item))
            visible.push(`${section.key}/${item.key}`);
        }
      }
      expect(visible).toContain("dashboard/overview");
      expect(visible).toContain("organizations/all-organizations");
      expect(visible).toContain("organizations/organization-status");
      expect(visible).not.toContain("staff-management/all-staff");
    });

    it("SaaS staff manager sees staff management", () => {
      const visible: string[] = [];
      for (const section of SAAS_ADMIN_NAVIGATION) {
        for (const item of section.items) {
          if (item.hidden) continue;
          if (canViewSaasAdminItem(SAAS_STAFF_MANAGER, section, item))
            visible.push(`${section.key}/${item.key}`);
        }
      }
      // Staff management items use keys: all-staff, roles-management, permissions-management
      expect(visible).toContain("staff-management/all-staff");
      expect(visible).toContain("staff-management/roles-management");
      expect(visible).not.toContain("organizations/all-organizations");
    });

    it("Platform owner sees everything", () => {
      const visible: string[] = [];
      for (const section of SAAS_ADMIN_NAVIGATION) {
        for (const item of section.items) {
          if (item.hidden) continue;
          if (canViewSaasAdminItem(PLATFORM_OWNER, section, item))
            visible.push(`${section.key}/${item.key}`);
        }
      }
      expect(visible.length).toBeGreaterThan(20);
    });

    it("firstAccessibleSaasAdminPath picks correct first item", () => {
      expect(firstAccessibleSaasAdminPath(SAAS_ORGANIZATION_MANAGER)).toBe(
        "/saas-admin/dashboard/overview",
      );
      // Staff manager has dashboard.read, so dashboard/overview comes first in nav order
      expect(firstAccessibleSaasAdminPath(SAAS_STAFF_MANAGER)).toBe(
        "/saas-admin/dashboard/overview",
      );
      // Only staff permissions (no dashboard) would go to staff
      expect(firstAccessibleSaasAdminPath(["admin.staff.manage"])).toBe(
        "/saas-admin/staff-management/staff-accounts",
      );
    });
  });

  describe("Cross-surface isolation", () => {
    it("SaaS admin permissions do not grant org admin access", () => {
      expect(canAccessOrganizationAdmin(SAAS_ORGANIZATION_MANAGER)).toBe(false);
      expect(canAccessOrganizationAdmin(SAAS_STAFF_MANAGER)).toBe(false);
      expect(canAccessOrganizationAdmin(PLATFORM_OWNER)).toBe(true);
    });

    it("Organization admin permissions do not grant SaaS admin access", () => {
      expect(canAccessSaasAdmin(LIMITED_ORGANIZATION_ADMIN)).toBe(false);
      expect(canAccessSaasAdmin(FULL_ORGANIZATION_ADMIN)).toBe(false);
    });
  });

  describe("Role-based permission boundaries", () => {
    it("Remote Engineer cannot create incidents", () => {
      expect(
        canAny(REMOTE_ENGINEER, ["incidents.create"]),
      ).toBe(false);
      expect(
        canAny(REMOTE_ENGINEER, ["incidents.update_assigned"]),
      ).toBe(true);
      expect(
        canAny(REMOTE_ENGINEER, ["incidents.read_assigned"]),
      ).toBe(true);
      expect(
        canAny(REMOTE_ENGINEER, ["field_jobs.*"]),
      ).toBe(false);
    });

    it("Field Engineer cannot create incidents or update tickets", () => {
      expect(
        canAny(FIELD_ENGINEER, ["incidents.create"]),
      ).toBe(false);
      expect(
        canAny(FIELD_ENGINEER, ["incidents.update_assigned"]),
      ).toBe(false);
      expect(
        canAny(FIELD_ENGINEER, ["field_jobs.complete"]),
      ).toBe(true);
      expect(
        canAny(FIELD_ENGINEER, ["field_jobs.check_in"]),
      ).toBe(true);
      expect(
        canAny(FIELD_ENGINEER, ["evidence.create"]),
      ).toBe(true);
    });

    it("Customer Contact can create own requests but not incidents", () => {
      expect(
        canAny(CUSTOMER_CONTACT, ["requests.create"]),
      ).toBe(true);
      expect(
        canAny(CUSTOMER_CONTACT, ["portal.tickets.create"]),
      ).toBe(true);
      expect(
        canAny(CUSTOMER_CONTACT, ["incidents.create"]),
      ).toBe(false);
      expect(
        canAny(CUSTOMER_CONTACT, ["dashboard.read"]),
      ).toBe(false);
      expect(
        canAny(CUSTOMER_CONTACT, ["service_desk.*"]),
      ).toBe(false);
    });

    it("Operations Employee can triage and assign incidents", () => {
      expect(
        canAny(LIMITED_ORGANIZATION_ADMIN, ["incidents.read"]),
      ).toBe(true);
      expect(
        canAny(LIMITED_ORGANIZATION_ADMIN, ["incident_configuration.read"]),
      ).toBe(true);
      expect(
        canAny(LIMITED_ORGANIZATION_ADMIN, ["service_desk.*"]),
      ).toBe(false);
      expect(
        canAny(LIMITED_ORGANIZATION_ADMIN, ["field_jobs.complete"]),
      ).toBe(false);
    });

    it("Org Admin (*) has full access", () => {
      expect(
        canAny(PLATFORM_OWNER, ["incidents.create"]),
      ).toBe(true);
      expect(
        canAny(PLATFORM_OWNER, ["field_jobs.complete"]),
      ).toBe(true);
      expect(
        canAny(PLATFORM_OWNER, ["system.*"]),
      ).toBe(true);
      expect(canAccessOrganizationAdmin(FULL_ORGANIZATION_ADMIN)).toBe(true);
    });
  });

  describe("Instance workspace permission mapping", () => {
    it("renders admin destinations using backend organization-catalog grants", () => {
      const visibleKeys = resolveNavigation(
        ORGANIZATION_READ_PERMISSIONS,
        "organization-1",
      ).flatMap((area) => area.items.map((item) => item.key));

      expect(visibleKeys).toEqual(
        expect.arrayContaining([
          "organization",
          "users",
          "roles",
          "preferences",
          "audit",
        ]),
      );
    });

    it("does not render role administration without role-read grants", () => {
      const visibleKeys = resolveNavigation(["users.read"], "organization-1")
        .flatMap((area) => area.items)
        .map((item) => item.key);

      expect(visibleKeys).toContain("users");
      expect(visibleKeys).not.toContain("roles");
    });
  });

  describe("Permission matching (canAny/matchesGrant)", () => {
    it("matchesGrant handles exact match", () => {
      expect(matchesGrant(["dashboard.read"], "dashboard.read")).toBe(true);
      expect(matchesGrant(["dashboard.read"], "customers.read")).toBe(false);
    });

    it("matchesGrant handles wildcard grants", () => {
      expect(matchesGrant(["itsm.incident.*"], "itsm.incident.read")).toBe(true);
      expect(matchesGrant(["itsm.incident.*"], "itsm.incident.manage")).toBe(true);
      expect(matchesGrant(["itsm.incident.*"], "itsm.problem.read")).toBe(false);
    });

    it("matchesGrant handles platform wildcard", () => {
      expect(matchesGrant(["*"], "any.permission")).toBe(true);
    });

    it("canAny handles multiple requirements (OR logic)", () => {
      expect(canAny(["dashboard.read"], ["customers.read", "dashboard.read"])).toBe(true);
      expect(canAny(["dashboard.read"], ["customers.read", "users.read"])).toBe(false);
    });

    it("canAny handles requirement wildcards", () => {
      expect(canAny(["itsm.incident.read"], ["itsm.incident.*"])).toBe(true);
      expect(canAny(["itsm.problem.read"], ["itsm.incident.*"])).toBe(false);
    });

    it("canAny returns true for empty requirements", () => {
      expect(canAny(["anything"], [])).toBe(true);
    });
  });
});
