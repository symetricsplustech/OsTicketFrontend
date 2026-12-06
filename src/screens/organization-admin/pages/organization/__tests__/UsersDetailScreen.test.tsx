import type { ReactNode } from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import UserDetailScreen from "../UsersDetailScreen";

const mocks = vi.hoisted(() => ({
  status: "ACTIVE",
  update: vi.fn(() => ({ unwrap: () => Promise.resolve({}) })),
  suspend: vi.fn(() => ({ unwrap: () => Promise.resolve({}) })),
  activate: vi.fn(() => ({ unwrap: () => Promise.resolve({}) })),
  deactivate: vi.fn(() => ({ unwrap: () => Promise.resolve({}) })),
  toastSuccess: vi.fn(),
  toastError: vi.fn(),
}));

vi.mock("@components/common/PermissionGate", () => ({
  PermissionGate: ({ children }: { children: ReactNode }) => children,
}));

vi.mock("@services/organizationadmin/usersApi", () => ({
  useGetUserQuery: () => ({
    data: {
      data: {
        id: "user-1",
        email: "agent@example.com",
        firstName: "Agent",
        lastName: "One",
        displayName: "Agent One",
        jobTitle: "Support",
        phone: "555-0100",
        userType: "EMPLOYEE",
        status: mocks.status,
        timezone: "UTC",
        locale: "en",
        createdAt: "2025-01-01T00:00:00.000Z",
        updatedAt: "2025-01-01T00:00:00.000Z",
        roles: [],
      },
    },
    isLoading: false,
    error: undefined,
    refetch: vi.fn(),
  }),
  useUpdateUserMutation: () => [mocks.update],
  useSuspendUserMutation: () => [mocks.suspend],
  useActivateUserMutation: () => [mocks.activate],
  useDeactivateUserMutation: () => [mocks.deactivate],
}));

vi.mock("react-hot-toast", () => ({
  toast: {
    success: mocks.toastSuccess,
    error: mocks.toastError,
  },
}));

function renderScreen() {
  render(
    <MemoryRouter initialEntries={["/organization/users/user-1"]}>
      <Routes>
        <Route path="/organization/users/:id" element={<UserDetailScreen />} />
      </Routes>
    </MemoryRouter>,
  );
}

describe("UserDetailScreen", () => {
  beforeEach(() => {
    mocks.status = "ACTIVE";
    vi.clearAllMocks();
  });

  it("saves editable user fields through the organization users API", async () => {
    renderScreen();

    fireEvent.click(screen.getByRole("button", { name: /edit user/i }));
    fireEvent.change(screen.getByLabelText("First name"), {
      target: { value: "Updated" },
    });
    fireEvent.click(screen.getByRole("button", { name: /save changes/i }));

    await waitFor(() => {
      expect(mocks.update).toHaveBeenCalledWith({
        userId: "user-1",
        body: {
          firstName: "Updated",
          lastName: "One",
          jobTitle: "Support",
          phone: "555-0100",
          timezone: "UTC",
          locale: "en",
        },
      });
    });
  });

  it("suspends a user with the supplied reason", async () => {
    renderScreen();

    fireEvent.click(screen.getByRole("button", { name: /suspend user/i }));
    fireEvent.change(screen.getByLabelText("Reason (optional)"), {
      target: { value: "Account review requested" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Confirm" }));

    await waitFor(() => {
      expect(mocks.suspend).toHaveBeenCalledWith({
        userId: "user-1",
        body: { reason: "Account review requested" },
      });
    });
  });

  it("activates a suspended user through the organization users API", async () => {
    mocks.status = "SUSPENDED";
    renderScreen();

    fireEvent.click(screen.getByRole("button", { name: /^activate user/i }));

    await waitFor(() => {
      expect(mocks.activate).toHaveBeenCalledWith("user-1");
    });
  });
});
