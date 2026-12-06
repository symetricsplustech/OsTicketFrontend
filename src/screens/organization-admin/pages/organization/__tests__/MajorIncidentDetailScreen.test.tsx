import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { MajorIncidentDetailScreen } from "../MajorIncidentDetailScreen";

const mocks = vi.hoisted(() => ({
  status: "DECLARED",
  investigate: vi.fn(() => ({ unwrap: () => Promise.resolve({}) })),
  monitor: vi.fn(() => ({ unwrap: () => Promise.resolve({}) })),
  resolve: vi.fn(() => ({ unwrap: () => Promise.resolve({}) })),
  close: vi.fn(() => ({ unwrap: () => Promise.resolve({}) })),
  toastSuccess: vi.fn(),
  toastError: vi.fn(),
}));

vi.mock("@services/organizationadmin/incidentsApi", () => ({
  useGetMajorIncidentQuery: () => ({
    data: {
      data: {
        id: "major-1",
        number: "MIM-001",
        title: "Production outage",
        description: "Service is unavailable.",
        status: mocks.status,
        severity: "HIGH",
        incidentId: null,
        commanderId: null,
        impactSummary: "Customer-facing service interruption.",
        communicationPlan: null,
        startedAt: null,
        resolvedAt: null,
        tags: [],
        createdAt: "2025-01-01T00:00:00.000Z",
        updatedAt: "2025-01-01T00:00:00.000Z",
      },
    },
    isLoading: false,
    error: undefined,
    refetch: vi.fn(),
  }),
  useInvestigateMajorIncidentMutation: () => [mocks.investigate],
  useMonitorMajorIncidentMutation: () => [mocks.monitor],
  useResolveMajorIncidentMutation: () => [mocks.resolve],
  useCloseMajorIncidentMutation: () => [mocks.close],
}));

vi.mock("react-hot-toast", () => ({
  toast: {
    success: mocks.toastSuccess,
    error: mocks.toastError,
  },
}));

function renderScreen() {
  render(
    <MemoryRouter
      initialEntries={[
        "/organization/incident-management/major-incident-management/major-1",
      ]}
    >
      <Routes>
        <Route
          path="/organization/incident-management/major-incident-management/:id"
          element={<MajorIncidentDetailScreen />}
        />
      </Routes>
    </MemoryRouter>,
  );
}

describe("MajorIncidentDetailScreen", () => {
  beforeEach(() => {
    mocks.status = "DECLARED";
    vi.clearAllMocks();
  });

  it("starts investigation through the backend transition endpoint", async () => {
    renderScreen();

    fireEvent.click(screen.getByRole("button", { name: /investigate/i }));

    await waitFor(() => {
      expect(mocks.investigate).toHaveBeenCalledWith({
        id: "major-1",
        body: {},
      });
      expect(mocks.toastSuccess).toHaveBeenCalledWith(
        "Major incident investigation started.",
      );
    });
  });

  it("starts monitoring after investigation", async () => {
    mocks.status = "INVESTIGATING";
    renderScreen();

    fireEvent.click(screen.getByRole("button", { name: /start monitoring/i }));

    await waitFor(() => {
      expect(mocks.monitor).toHaveBeenCalledWith({
        id: "major-1",
        body: {},
      });
    });
  });

  it("resolves a monitored major incident through the backend transition endpoint", async () => {
    mocks.status = "MONITORING";
    renderScreen();

    fireEvent.click(screen.getByRole("button", { name: /^resolve/i }));

    await waitFor(() => {
      expect(mocks.resolve).toHaveBeenCalledWith({
        id: "major-1",
        body: {},
      });
    });
  });

  it("closes a resolved major incident through the backend transition endpoint", async () => {
    mocks.status = "RESOLVED";
    renderScreen();

    fireEvent.click(screen.getByRole("button", { name: /close/i }));

    await waitFor(() => {
      expect(mocks.close).toHaveBeenCalledWith({
        id: "major-1",
        body: {},
      });
    });
  });
});
