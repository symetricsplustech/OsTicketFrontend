import type { ReactNode } from "react";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import SlaDetailScreen from "../SlaDetailScreen";

const mocks = vi.hoisted(() => ({
  status: "INACTIVE",
  update: vi.fn(() => ({ unwrap: () => Promise.resolve({}) })),
  activate: vi.fn(() => ({ unwrap: () => Promise.resolve({}) })),
  deactivate: vi.fn(() => ({ unwrap: () => Promise.resolve({}) })),
  toastSuccess: vi.fn(),
  toastError: vi.fn(),
}));

vi.mock("@components/common/PermissionGate", () => ({
  PermissionGate: ({ children }: { children: ReactNode }) => children,
}));

vi.mock("@services/organizationadmin/slaApi", () => ({
  useGetSlaPolicyQuery: () => ({
    data: {
      data: {
        id: "sla-1",
        name: "Priority response",
        description: "Response and resolution targets",
        status: mocks.status,
        serviceLevels: [
          { id: "level-1", name: "P1", responseTimeMinutes: 15, resolutionTimeMinutes: 60 },
        ],
        settings: { timezone: "UTC" },
        isDefault: true,
        createdAt: "2025-01-01T00:00:00.000Z",
        updatedAt: "2025-01-01T00:00:00.000Z",
      },
    },
    isLoading: false,
    error: undefined,
    refetch: vi.fn(),
  }),
  useUpdateSlaPolicyMutation: () => [mocks.update],
  useActivateSlaPolicyMutation: () => [mocks.activate],
  useDeactivateSlaPolicyMutation: () => [mocks.deactivate],
}));

vi.mock("react-hot-toast", () => ({
  toast: {
    success: mocks.toastSuccess,
    error: mocks.toastError,
  },
}));

function renderScreen() {
  render(
    <MemoryRouter initialEntries={["/organization/sla/policies/sla-1"]}>
      <Routes>
        <Route path="/organization/sla/policies/:id" element={<SlaDetailScreen />} />
      </Routes>
    </MemoryRouter>,
  );
}

describe("SlaDetailScreen", () => {
  beforeEach(() => {
    mocks.status = "INACTIVE";
    vi.clearAllMocks();
  });

  it("updates policy details and JSON configuration through the SLA API", async () => {
    renderScreen();

    fireEvent.click(screen.getByRole("button", { name: /edit sla policy/i }));
    fireEvent.change(screen.getByLabelText("Policy name"), {
      target: { value: "Updated SLA" },
    });
    fireEvent.click(screen.getByRole("button", { name: /save changes/i }));

    await waitFor(() => {
      expect(mocks.update).toHaveBeenCalledWith({
        id: "sla-1",
        body: {
          name: "Updated SLA",
          description: "Response and resolution targets",
          serviceLevels: [
            {
              id: "level-1",
              name: "P1",
              responseTimeMinutes: 15,
              resolutionTimeMinutes: 60,
            },
          ],
          settings: { timezone: "UTC" },
          isDefault: true,
        },
      });
    });
  });

  it("activates an inactive SLA policy through the existing transition API", async () => {
    renderScreen();

    fireEvent.click(screen.getByRole("button", { name: /^activate/i }));

    await waitFor(() => {
      expect(mocks.activate).toHaveBeenCalledWith({
        id: "sla-1",
        body: {},
      });
    });
  });

  it("requires confirmation before deactivating an active policy", async () => {
    mocks.status = "ACTIVE";
    renderScreen();

    fireEvent.click(screen.getByRole("button", { name: /^deactivate$/i }));
    fireEvent.click(
      within(screen.getByRole("dialog")).getByRole("button", {
        name: "Deactivate",
      }),
    );

    await waitFor(() => {
      expect(mocks.deactivate).toHaveBeenCalledWith({
        id: "sla-1",
        body: {},
      });
    });
  });
});
