import type { ReactNode } from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import DepartmentDetailScreen from "../DepartmentDetailScreen";

const mocks = vi.hoisted(() => ({
  update: vi.fn(() => ({ unwrap: () => Promise.resolve({}) })),
  toastSuccess: vi.fn(),
  toastError: vi.fn(),
}));

vi.mock("@components/common/PermissionGate", () => ({
  PermissionGate: ({ children }: { children: ReactNode }) => children,
}));

vi.mock("@services/organizationadmin/structureApi", () => ({
  useGetDepartmentQuery: () => ({
    data: {
      data: {
        id: "department-1",
        name: "Operations",
        code: "OPS",
        description: "Operations team",
        parentId: "parent-1",
        managerId: "manager-1",
        createdAt: "2025-01-01T00:00:00.000Z",
        updatedAt: "2025-01-01T00:00:00.000Z",
        _count: { children: 0, teams: 3 },
      },
    },
    isLoading: false,
    error: undefined,
    refetch: vi.fn(),
  }),
  useListDepartmentQuery: () => ({
    data: {
      data: [
        { id: "parent-1", name: "Company" },
        { id: "department-1", name: "Operations" },
      ],
    },
    isLoading: false,
    error: undefined,
  }),
  useUpdateDepartmentMutation: () => [mocks.update],
}));

vi.mock("@services/organizationadmin/usersApi", () => ({
  useListUsersQuery: () => ({
    data: {
      data: [
        {
          id: "manager-1",
          email: "manager@example.com",
          firstName: "Morgan",
          lastName: "Manager",
          displayName: "Morgan Manager",
        },
      ],
    },
    isLoading: false,
    error: undefined,
  }),
}));

vi.mock("react-hot-toast", () => ({
  toast: {
    success: mocks.toastSuccess,
    error: mocks.toastError,
  },
}));

function renderScreen() {
  render(
    <MemoryRouter initialEntries={["/organization/departments/department-1"]}>
      <Routes>
        <Route
          path="/organization/departments/:id"
          element={<DepartmentDetailScreen />}
        />
        <Route
          path="/organization/teams-on-call/all-teams"
          element={<div>Team directory</div>}
        />
      </Routes>
    </MemoryRouter>,
  );
}

describe("DepartmentDetailScreen", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("updates department data through the organization structure API", async () => {
    renderScreen();

    fireEvent.click(screen.getByRole("button", { name: /edit department/i }));
    fireEvent.change(screen.getByLabelText("Department name"), {
      target: { value: "Service Operations" },
    });
    fireEvent.click(screen.getByRole("button", { name: /save changes/i }));

    await waitFor(() => {
      expect(mocks.update).toHaveBeenCalledWith({
        id: "department-1",
        body: {
          name: "Service Operations",
          code: "OPS",
          description: "Operations team",
          parentId: "parent-1",
          managerId: "manager-1",
        },
      });
    });
  });

  it("shows department team count and opens the team directory", () => {
    renderScreen();

    expect(screen.getByText("3 team(s) in this department")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /open team directory/i }));

    expect(screen.getByText("Team directory")).toBeInTheDocument();
  });
});
