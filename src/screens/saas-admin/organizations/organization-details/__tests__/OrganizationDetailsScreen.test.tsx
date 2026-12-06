import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { OrganizationDetailsScreen } from "../OrganizationDetailsScreen";

const mocks = vi.hoisted(() => ({
  can: vi.fn(),
  createUser: vi.fn(),
  refetch: vi.fn(),
}));

vi.mock("@services/authorization/permissions", () => ({
  useCan: mocks.can,
}));

vi.mock("@services/saasadmin", () => {
  const query = (data: unknown) => ({
    data: { data },
    isError: false,
    isLoading: false,
    refetch: mocks.refetch,
  });
  return {
    apiErrorMessage: (error: unknown) => String(error),
    useGetOrganizationQuery: () =>
      query({
        id: "org-1",
        name: "Example Organization",
        status: "ACTIVE",
        _count: { memberships: 0, domains: 0 },
      }),
    useOrganizationOverviewQuery: () => query({ operational: {} }),
    useOrganizationUsersQuery: () => query([]),
    useOrganizationHealthQuery: () => query({ checks: [] }),
    useOrganizationActivityQuery: () => query([]),
    useOrganizationRolesQuery: () =>
      query([
        {
          id: "role-1",
          key: "org-admin",
          name: "Organization Admin",
          description: "Manage this organization",
        },
      ]),
    useCreateOrganizationOrgUserMutation: () => [mocks.createUser],
    useSuspendOrganizationMutation: () => [vi.fn()],
    useReactivateOrganizationMutation: () => [vi.fn()],
    useListOrganizationDomainsQuery: () => query([]),
    useCreateOrganizationDomainMutation: () => [vi.fn()],
    useVerifyOrganizationDomainMutation: () => [vi.fn()],
    useActivateOrganizationDomainMutation: () => [vi.fn()],
    useDisableOrganizationDomainMutation: () => [vi.fn()],
    useDeleteOrganizationDomainMutation: () => [vi.fn()],
    useOrganizationProvisioningStatusQuery: () => query({}),
    useProvisionOrganizationMutation: () => [vi.fn()],
    useSetOrganizationUserPasswordMutation: () => [
      vi.fn(),
      { isLoading: false },
    ],
  };
});

vi.mock("@/screens/saas-admin/components/SaasAdminScreen", () => ({
  SaasAdminScreen: ({ children }: { children: React.ReactNode }) => (
    <main>{children}</main>
  ),
}));

describe("OrganizationDetailsScreen user invitations", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.can.mockReturnValue(true);
    mocks.createUser.mockReturnValue({
      unwrap: vi.fn().mockResolvedValue({}),
    });
  });

  it("invites a user with selected backend-provided organization roles", async () => {
    render(
      <MemoryRouter initialEntries={["/saas-admin/organizations/org-1"]}>
        <Routes>
          <Route
            path="/saas-admin/organizations/:organizationId"
            element={<OrganizationDetailsScreen />}
          />
        </Routes>
      </MemoryRouter>,
    );

    fireEvent.click(screen.getByRole("button", { name: "Users" }));
    fireEvent.click(screen.getByRole("button", { name: "Invite user" }));
    fireEvent.change(screen.getByLabelText("Email"), {
      target: { value: "admin@example.test" },
    });
    fireEvent.change(screen.getByLabelText("First name"), {
      target: { value: "Avery" },
    });
    fireEvent.change(screen.getByLabelText("Last name"), {
      target: { value: "Admin" },
    });
    fireEvent.click(screen.getByRole("checkbox", { name: /Organization Admin/ }));
    fireEvent.click(screen.getByRole("button", { name: "Send invitation" }));

    await waitFor(() => {
      expect(mocks.createUser).toHaveBeenCalledWith({
        organizationId: "org-1",
        body: {
          email: "admin@example.test",
          firstName: "Avery",
          lastName: "Admin",
          roleKeys: ["org-admin"],
        },
      });
    });
  });
});
