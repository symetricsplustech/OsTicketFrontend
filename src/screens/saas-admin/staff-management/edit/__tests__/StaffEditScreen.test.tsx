import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { StaffEditScreen } from "../StaffEditScreen";

const mocks = vi.hoisted(() => ({
  setRoles: vi.fn(),
  updateStaff: vi.fn(),
  staff: {
    id: "staff-1",
    firstName: "Sam",
    lastName: "Operator",
    displayName: "Sam O.",
    email: "sam@example.test",
    status: "ACTIVE",
    mfaEnabled: true,
    roleIds: ["role-1"],
    roles: [],
    createdAt: "2025-01-01T00:00:00.000Z",
    updatedAt: "2025-01-01T00:00:00.000Z",
  },
  roles: [
    { id: "role-1", key: "helpdesk", name: "Helpdesk" },
    { id: "role-2", key: "auditor", name: "Auditor" },
  ],
}));

vi.mock("@services/saasadmin", () => ({
  useGetStaffQuery: () => ({
    data: { data: mocks.staff },
    isError: false,
    isLoading: false,
  }),
  useListRolesQuery: () => ({ data: { data: mocks.roles } }),
  useSetStaffRolesMutation: () => [
    mocks.setRoles,
    { isLoading: false },
  ],
  useUpdateStaffMutation: () => [
    mocks.updateStaff,
    { isLoading: false },
  ],
}));

describe("StaffEditScreen", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.setRoles.mockReturnValue({
      unwrap: vi.fn().mockResolvedValue({}),
    });
    mocks.updateStaff.mockReturnValue({
      unwrap: vi.fn().mockResolvedValue({}),
    });
  });

  it("requires a reason and submits expiry metadata when role assignments change", async () => {
    render(
      <MemoryRouter initialEntries={["/staff-1/edit"]}>
        <Routes>
          <Route path="/:staffId/edit" element={<StaffEditScreen />} />
          <Route path="*" element={<p>Staff account</p>} />
        </Routes>
      </MemoryRouter>,
    );

    fireEvent.click(screen.getByRole("button", { name: /Auditor/ }));
    fireEvent.click(screen.getAllByRole("button", { name: "Save Changes" })[1]);

    expect(await screen.findByText(/Enter a reason for changing/)).toBeTruthy();
    expect(mocks.setRoles).not.toHaveBeenCalled();

    fireEvent.change(screen.getByLabelText(/Reason for role changes/), {
      target: { value: "Temporary audit coverage" },
    });
    fireEvent.change(
      screen.getByLabelText(/Expiry date for newly added roles/),
      { target: { value: "2030-01-01" } },
    );
    fireEvent.click(screen.getAllByRole("button", { name: "Save Changes" })[1]);

    await waitFor(() => {
      expect(mocks.setRoles).toHaveBeenCalledWith({
        staffId: "staff-1",
        body: {
          roleIds: ["role-1", "role-2"],
          reason: "Temporary audit coverage",
          expiresAt: "2030-01-01T00:00:00.000Z",
        },
      });
    });
  });
});
