import { describe, expect, it } from "vitest";
import {
  canDelegateRole,
  findUniqueRoleForPermissions,
  getOrganizationRoleCategories,
  mapOrganizationRole,
} from "../dynamicRoles";

describe("dynamic organization roles", () => {
  it("maps live organization role definitions without relying on preset keys", () => {
    expect(
      mapOrganizationRole({
        key: "custom-queue-lead",
        name: "Custom Queue Lead",
        description: null,
        isSystem: false,
        permissionCodes: ["tickets.read", "tickets.assign"],
      }),
    ).toEqual({
      id: "custom-queue-lead",
      name: "Custom Queue Lead",
      description: "",
      category: "custom",
      permissions: ["tickets.read", "tickets.assign"],
      isSystem: false,
    });
  });

  it("groups only the system/custom categories present in the API response", () => {
    const roles = [
      mapOrganizationRole({
        key: "organization-admin",
        name: "Organization Admin",
        description: null,
        isSystem: true,
        permissionCodes: [],
      }),
    ];

    expect(getOrganizationRoleCategories(roles)).toEqual([
      { id: "system", label: "System roles", order: 0 },
    ]);
  });

  it("allows only roles whose permissions the actor can delegate", () => {
    const role = mapOrganizationRole({
      key: "queue-lead",
      name: "Queue Lead",
      description: null,
      isSystem: false,
      permissionCodes: ["tickets.read", "tickets.assign"],
    });

    expect(
      canDelegateRole(
        ["roles.members.manage", "tickets.*"],
        role,
      ),
    ).toBe(true);
    expect(
      canDelegateRole(
        ["roles.members.manage", "tickets.read"],
        role,
      ),
    ).toBe(false);
    expect(canDelegateRole(["tickets.*"], role)).toBe(false);
  });

  it("resolves an effective role only when exactly one live role matches", () => {
    const roles = [
      mapOrganizationRole({
        key: "custom-agent",
        name: "Custom Agent",
        description: null,
        isSystem: false,
        permissionCodes: ["tickets.read"],
      }),
    ];

    expect(findUniqueRoleForPermissions(roles, ["tickets.read"])).toBe(
      "custom-agent",
    );
    expect(findUniqueRoleForPermissions(roles, ["tickets.assign"])).toBeNull();
    expect(
      findUniqueRoleForPermissions(
        [...roles, { ...roles[0]!, id: "duplicate-role" }],
        ["tickets.read"],
      ),
    ).toBeNull();
  });
});
