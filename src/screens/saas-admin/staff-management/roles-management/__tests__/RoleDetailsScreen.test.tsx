import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { RoleDetailsScreen } from "../RoleDetailsScreen";

const mocks = vi.hoisted(() => ({
  can: vi.fn(),
  auditHistory: vi.fn(),
  createRole: vi.fn(),
  deleteRole: vi.fn(),
}));

vi.mock("@services/authorization/permissions", () => ({
  useCan: mocks.can,
}));

vi.mock("@services/saasadmin", () => ({
  useGetRoleQuery: () => ({
    data: {
      data: {
        id: "role-1",
        key: "helpdesk",
        name: "Help Desk",
        description: "Support staff",
        isSystem: false,
        memberCount: 0,
        createdAt: "2026-01-01T00:00:00.000Z",
        updatedAt: "2026-01-02T00:00:00.000Z",
      },
    },
    isLoading: false,
    isError: false,
  }),
  useGetRolePermissionsQuery: () => ({
    data: {
      data: {
        permissions: [],
        permissionCodes: ["admin.tickets.read"],
      },
    },
    isLoading: false,
  }),
  useGetRoleMembersQuery: () => ({
    data: { data: [] },
    isLoading: false,
    isError: false,
  }),
  useCreateRoleMutation: () => [mocks.createRole, { isLoading: false }],
  useDeleteRoleMutation: () => [mocks.deleteRole, { isLoading: false }],
  useAuditResourceHistoryQuery: mocks.auditHistory,
}));

vi.mock("@services/http", () => ({
  apiErrorMessage: () => "Request failed",
}));

function renderScreen() {
  return render(
    <MemoryRouter initialEntries={["/roles/role-1"]}>
      <Routes>
        <Route path="/roles/:roleId" element={<RoleDetailsScreen />} />
        <Route
          path="/saas-admin/staff-management/roles"
          element={<div>Roles</div>}
        />
      </Routes>
    </MemoryRouter>,
  );
}

describe("RoleDetailsScreen audit history", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.can.mockImplementation((permission: string) =>
      permission === "admin.audit.read",
    );
    mocks.auditHistory.mockReturnValue({
      data: {
        data: [
          {
            id: "event-1",
            action: "role.updated",
            actor: { email: "admin@example.com" },
            createdAt: "2026-01-03T00:00:00.000Z",
          },
        ],
      },
      isLoading: false,
      isError: false,
    });
    mocks.createRole.mockReturnValue({
      unwrap: vi.fn().mockResolvedValue({}),
    });
  });

  it("loads and displays role audit history for users with audit access", () => {
    renderScreen();

    expect(mocks.auditHistory).toHaveBeenCalledWith(
      { resourceType: "platform-role", resourceId: "role-1", limit: 20 },
      { skip: false },
    );
    expect(screen.getByText("Role History")).toBeInTheDocument();
    expect(screen.getByText("role.updated")).toBeInTheDocument();
    expect(screen.getByText(/admin@example.com/)).toBeInTheDocument();
  });

  it("does not request or display audit history without audit access", () => {
    mocks.can.mockReturnValue(false);

    renderScreen();

    expect(mocks.auditHistory).toHaveBeenCalledWith(
      { resourceType: "platform-role", resourceId: "role-1", limit: 20 },
      { skip: true },
    );
    expect(screen.queryByText("Role History")).not.toBeInTheDocument();
    expect(screen.queryByText("role.updated")).not.toBeInTheDocument();
  });

  it("duplicates a custom role using its current permission set", async () => {
    mocks.can.mockImplementation((permission: string) =>
      permission === "admin.roles.manage",
    );

    renderScreen();
    fireEvent.click(screen.getByRole("button", { name: "Duplicate" }));

    await waitFor(() => {
      expect(mocks.createRole).toHaveBeenCalledWith(
        expect.objectContaining({
          name: "Help Desk copy",
          description: "Support staff",
          permissionCodes: ["admin.tickets.read"],
        }),
      );
    });
  });
});
