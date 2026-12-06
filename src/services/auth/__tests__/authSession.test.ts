import { describe, it, expect } from "vitest";
import {
  authReducer,
  sessionSet,
  logout,
  type AuthState,
} from "@services/auth/authSlice";

const base: AuthState = {
  token: null,
  user: null,
  role: null,
  roles: [],
  permissions: [],
  moduleKeys: [],
  instances: [],
  selectedInstance: null,
};

describe("auth session roles", () => {
  it("persists the full roles array from the login response", () => {
    const next = authReducer(
      base,
      sessionSet({
        token: "t",
        user: {
          _id: "u",
          name: "Sam Manager",
          email: "support.manager@example.com",
          role: "support-manager",
          roles: ["support-manager"],
        },
        role: "support-manager",
        roles: ["support-manager"],
        permissions: ["admin.dashboard.read", "admin.organizations.read"],
      }),
    );
    expect(next.roles).toEqual(["support-manager"]);
    expect(next.user?.roles).toEqual(["support-manager"]);
    expect(next.role).toBe("support-manager");
    expect(next.permissions).toEqual([
      "admin.dashboard.read",
      "admin.organizations.read",
    ]);
  });

  it("falls back to the user's roles when the payload omits them", () => {
    const next = authReducer(
      base,
      sessionSet({
        token: "t",
        user: {
          _id: "u",
          name: "Owner",
          email: "o@e.com",
          roles: ["platform-owner"],
        },
        permissions: ["*"],
      }),
    );
    expect(next.roles).toEqual(["platform-owner"]);
  });

  it("clears roles on logout", () => {
    const next = authReducer(
      { ...base, token: "t", roles: ["platform-owner"] },
      logout(),
    );
    expect(next.roles).toEqual([]);
  });

  it("replaces a previously selected organization when a new session is set", () => {
    const selected = {
      _id: "organization-1",
      name: "Acme",
      status: "ACTIVE",
    };
    const next = authReducer(
      { ...base, selectedInstance: selected },
      sessionSet({
        token: "new-token",
        user: {
          _id: "staff-1",
          name: "Platform Staff",
          email: "staff@example.com",
          userType: "PLATFORM_STAFF",
        },
        selectedInstance: null,
        instances: [],
      }),
    );

    expect(next.selectedInstance).toBeNull();
    expect(next.instances).toEqual([]);
  });
});
