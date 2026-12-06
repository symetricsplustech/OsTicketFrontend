import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { RoleAssignmentScreen } from "../RoleAssignmentScreen";

const mocks = vi.hoisted(() => ({
  can: vi.fn(),
  setRoles: vi.fn(),
  staffQuery: {
    data: {
      data: [{
        id: "staff-1",
        firstName: "Sam",
        lastName: "Operator",
        email: "sam@example.test",
        roleIds: [],
        roleAssignments: [],
      }],
    },
    isError: false,
    isLoading: false,
  },
  rolesQuery: {
    data: {
      data: [{
        id: "role-1",
        key: "auditor",
        name: "Auditor",
        description: "Read-only audit access",
      }],
    },
    isError: false,
    isLoading: false,
  },
}));

vi.mock("@services/authorization/permissions", () => ({
  useCan: mocks.can,
}));

vi.mock("@hooks/useUnsavedChanges", () => ({
  useUnsavedChanges: vi.fn(),
}));

vi.mock("@services/saasadmin", () => ({
  useListStaffQuery: () => mocks.staffQuery,
  useListRolesQuery: () => mocks.rolesQuery,
  useSetStaffRolesMutation: () => [mocks.setRoles, { isLoading: false }],
}));

describe("RoleAssignmentScreen", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.can.mockImplementation((permission: string) =>
      ["admin.staff.manage", "admin.staff.privileged"].includes(permission),
    );
    mocks.setRoles.mockReturnValue({
      unwrap: vi.fn().mockResolvedValue({}),
    });
  });

  it("saves assignment expiry and reason with the selected role", async () => {
    render(
      <MemoryRouter>
        <RoleAssignmentScreen />
      </MemoryRouter>,
    );

    fireEvent.click(screen.getByRole("button", { name: /Auditor/ }));
    fireEvent.change(screen.getByLabelText("Expiry date for newly added roles"), {
      target: { value: "2030-01-01" },
    });
    fireEvent.change(screen.getByRole("textbox", { name: /Reason for role changes/ }), {
      target: { value: "Temporary audit coverage" },
    });
    fireEvent.click(screen.getByRole("button", { name: /Save Assignments/ }));

    await waitFor(() => {
      expect(mocks.setRoles).toHaveBeenCalledWith({
        staffId: "staff-1",
        body: {
          roleIds: ["role-1"],
          reason: "Temporary audit coverage",
          expiresAt: "2030-01-01T00:00:00.000Z",
        },
      });
    });
  });
});
