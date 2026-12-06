import { render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { StaffDetailsScreen } from "../StaffDetailsScreen";

const mocks = vi.hoisted(() => ({
  can: vi.fn(),
  revokeStaffSession: vi.fn(),
}));

vi.mock("@services/authorization/permissions", () => ({
  useCan: mocks.can,
}));

vi.mock("@services/saasadmin", () => ({
  useGetStaffQuery: () => ({
    data: {
      data: {
        id: "staff-1",
        firstName: "Ada",
        lastName: "Lovelace",
        email: "ada@example.com",
        status: "ACTIVE",
        activeSessions: 1,
        roles: [],
        recentLogins: [],
      },
    },
    isLoading: false,
    isError: false,
    refetch: vi.fn(),
  }),
  useGetStaffActivityQuery: () => ({
    data: { data: [] },
    isLoading: false,
    refetch: vi.fn(),
  }),
  useListStaffSessionsQuery: () => ({
    data: {
      data: [
        {
          id: "session-1",
          isActive: true,
          isCurrent: false,
          userAgent: "Browser",
          ipAddress: "127.0.0.1",
        },
      ],
    },
    isLoading: false,
    isError: false,
  }),
  useGetStaffEffectivePermissionsQuery: () => ({
    data: {
      data: {
        permissions: ["admin.audit.read"],
        sources: { "admin.audit.read": ["auditor"] },
      },
    },
    isLoading: false,
    isError: false,
  }),
  useActivateStaffMutation: () => [vi.fn(), { isLoading: false }],
  useDeactivateStaffMutation: () => [vi.fn(), { isLoading: false }],
  useInviteStaffMutation: () => [vi.fn(), { isLoading: false }],
  useResetStaffPasswordMutation: () => [vi.fn(), { isLoading: false }],
  useRevokeStaffSessionMutation: () => [
    mocks.revokeStaffSession,
    { isLoading: false },
  ],
  useRevokeStaffSessionsMutation: () => [vi.fn(), { isLoading: false }],
  useSuspendStaffMutation: () => [vi.fn(), { isLoading: false }],
}));

function renderScreen() {
  return render(
    <MemoryRouter initialEntries={["/staff/staff-1"]}>
      <Routes>
        <Route path="/staff/:staffId" element={<StaffDetailsScreen />} />
      </Routes>
    </MemoryRouter>,
  );
}

describe("StaffDetailsScreen management permissions", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.can.mockReturnValue(false);
  });

  it("keeps staff and session details readable but hides management controls", () => {
    renderScreen();

    expect(screen.getAllByText("ada@example.com")).toHaveLength(2);
    expect(screen.getByText("Active Sessions (1)")).toBeInTheDocument();
    expect(screen.getByText("session-1")).toBeInTheDocument();
    expect(screen.getByText("Via auditor")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Edit" })).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Manage Roles" }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Revoke Sessions" }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Reset Password" }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Revoke" }),
    ).not.toBeInTheDocument();
  });
});
