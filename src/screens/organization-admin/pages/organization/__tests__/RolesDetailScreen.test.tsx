import type { ReactNode } from "react";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import RoleDetailScreen from "../RolesDetailScreen";

const mocks = vi.hoisted(() => ({
  memberCount: 0,
  update: vi.fn(() => ({ unwrap: () => Promise.resolve({}) })),
  delete: vi.fn(() => ({ unwrap: () => Promise.resolve({}) })),
  toastSuccess: vi.fn(),
  toastError: vi.fn(),
}));

vi.mock("@components/common/PermissionGate", () => ({
  PermissionGate: ({ children }: { children: ReactNode }) => children,
}));

vi.mock("@services/organizationadmin/rolesApi", () => ({
  useGetRoleQuery: () => ({
    data: {
      data: {
        id: "role-1",
        key: "help-desk",
        name: "Help Desk",
        description: "Handles customer tickets.",
        isSystem: false,
        status: "ACTIVE",
        memberCount: mocks.memberCount,
        createdAt: "2025-01-01T00:00:00.000Z",
        updatedAt: "2025-01-01T00:00:00.000Z",
        permissions: [],
      },
    },
    isLoading: false,
    error: undefined,
    refetch: vi.fn(),
  }),
  useGetRoleMembersQuery: () => ({
    data: { data: [] },
    isLoading: false,
    error: undefined,
  }),
  useUpdateRoleMutation: () => [mocks.update],
  useDeleteRoleMutation: () => [mocks.delete],
}));

vi.mock("react-hot-toast", () => ({
  toast: {
    success: mocks.toastSuccess,
    error: mocks.toastError,
  },
}));

function renderScreen() {
  render(
    <MemoryRouter initialEntries={["/organization/roles/role-1"]}>
      <Routes>
        <Route path="/organization/roles/:id" element={<RoleDetailScreen />} />
        <Route
          path="/organization/roles-access-control/roles/all-roles"
          element={<div>All roles</div>}
        />
      </Routes>
    </MemoryRouter>,
  );
}

describe("RoleDetailScreen", () => {
  beforeEach(() => {
    mocks.memberCount = 0;
    vi.clearAllMocks();
  });

  it("updates custom role metadata through the organization roles API", async () => {
    renderScreen();

    fireEvent.click(screen.getByRole("button", { name: /^edit role/i }));
    fireEvent.change(screen.getByLabelText("Name"), {
      target: { value: "Service Desk" },
    });
    fireEvent.click(screen.getByRole("button", { name: /save changes/i }));

    await waitFor(() => {
      expect(mocks.update).toHaveBeenCalledWith({
        roleId: "role-1",
        body: {
          key: "help-desk",
          name: "Service Desk",
          description: "Handles customer tickets.",
        },
      });
    });
  });

  it("deletes a custom role only after confirmation when it has no members", async () => {
    renderScreen();

    fireEvent.click(screen.getByRole("button", { name: /^delete role/i }));
    fireEvent.click(
      within(screen.getByRole("dialog")).getByRole("button", {
        name: "Delete role",
      }),
    );

    await waitFor(() => {
      expect(mocks.delete).toHaveBeenCalledWith("role-1");
      expect(screen.getByText("All roles")).toBeInTheDocument();
    });
  });

  it("prevents deleting a role that still has members", () => {
    mocks.memberCount = 2;
    renderScreen();

    expect(screen.getByRole("button", { name: /^delete role/i })).toBeDisabled();
    expect(mocks.delete).not.toHaveBeenCalled();
  });
});
