import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
import { RolePermissionMatrixPage } from "../RolePermissionMatrixPage";

vi.mock("@services/organizationadmin", () => ({
  useListRolesQuery: () => ({
    data: {
      data: [
        {
          id: "role-1",
          key: "helpdesk-agent",
          name: "Helpdesk Agent",
          memberCount: 2,
        },
      ],
    },
  }),
  useListOrganizationPermissionsQuery: () => ({
    data: {
      data: [
        {
          id: "permission-1",
          code: "tickets.read",
          name: "Read tickets",
          module: "tickets",
          description: "View tickets",
          isSystem: true,
          createdAt: null,
          updatedAt: null,
        },
      ],
    },
  }),
  useGetRolePermissionsQuery: () => ({
    data: {
      data: {
        roleId: "role-1",
        roleKey: "helpdesk-agent",
        roleName: "Helpdesk Agent",
        permissionCodes: ["tickets.read"],
        permissions: [],
      },
    },
  }),
  useSetRolePermissionsMutation: () => [vi.fn()],
}));

describe("RolePermissionMatrixPage", () => {
  it("uses the API permissionCodes and memberCount response fields", async () => {
    render(
      <MemoryRouter>
        <RolePermissionMatrixPage />
      </MemoryRouter>,
    );

    expect(await screen.findByRole("checkbox")).toBeChecked();
    expect(
      screen.getByText(/helpdesk-agent · 2 members/i),
    ).toBeInTheDocument();
  });
});
