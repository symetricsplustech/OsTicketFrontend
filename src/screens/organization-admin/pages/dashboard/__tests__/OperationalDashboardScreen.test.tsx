import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
import OperationalDashboardScreen from "../OperationalDashboardScreen";

const mocks = vi.hoisted(() => ({
  refetch: vi.fn(),
}));

vi.mock("@services/organizationadmin/reportingApi", () => ({
  useGetDashboardOverviewQuery: () => ({
    data: {
      data: {
        incidents: { open: 7, slaBreached: 2 },
        problems: { open: 3 },
        changes: { open: 4 },
        requests: { open: 5 },
        assets: { total: 21 },
        configurationItems: { total: 13 },
        knowledge: { published: 9 },
        majorIncidents: { open: 1 },
        approvals: { pending: 6 },
        generatedAt: "2025-01-01T00:00:00.000Z",
      },
    },
    isLoading: false,
    error: undefined,
    refetch: mocks.refetch,
  }),
  useGetDashboardIncidentsQuery: () => ({
    data: {
      data: {
        total: 18,
        breached: 2,
        reopened: 1,
        byStatus: [{ key: "OPEN", count: 7 }],
        byPriority: [{ key: "HIGH", count: 3 }],
      },
    },
    isLoading: false,
    error: undefined,
    refetch: mocks.refetch,
  }),
  useGetDashboardWorkloadQuery: () => ({
    data: {
      data: [
        {
          assigneeId: "user-1",
          assignee: {
            id: "user-1",
            firstName: "Agent",
            lastName: "One",
            email: "agent@example.com",
          },
          openIncidents: 4,
        },
      ],
    },
    isLoading: false,
    error: undefined,
    refetch: mocks.refetch,
  }),
  useGetDashboardTrendsQuery: () => ({
    data: { data: [{ date: "2025-01-01", created: 3, resolved: 2 }] },
    isLoading: false,
    error: undefined,
    refetch: mocks.refetch,
  }),
  useGetDashboardActivityQuery: () => ({
    data: {
      data: [
        {
          id: "event-1",
          action: "incident.created",
          resourceType: "incident",
          resourceId: "incident-1",
          actorEmail: "agent@example.com",
          outcome: "SUCCESS",
          createdAt: "2025-01-01T00:00:00.000Z",
        },
      ],
    },
    isLoading: false,
    error: undefined,
    refetch: mocks.refetch,
  }),
}));

function renderScreen() {
  render(
    <MemoryRouter initialEntries={["/organization/dashboard/operational-summary"]}>
      <Routes>
        <Route
          path="/organization/dashboard/operational-summary"
          element={<OperationalDashboardScreen />}
        />
        <Route
          path="/organization/approvals/all-approvals"
          element={<div>Approval queue</div>}
        />
      </Routes>
    </MemoryRouter>,
  );
}

describe("OperationalDashboardScreen", () => {
  it("renders organization metrics and activity from the dashboard APIs", () => {
    renderScreen();

    expect(screen.getByText("Open Incidents")).toBeInTheDocument();
    expect(screen.getByText("7")).toBeInTheDocument();
    expect(screen.getByText("Pending Approvals", { selector: "p" })).toBeInTheDocument();
    expect(screen.getByText("Incident Created")).toBeInTheDocument();
    expect(screen.getByText("agent@example.com · incident")).toBeInTheDocument();
  });

  it("shows incident summaries and routes pending approvals to the real queue", () => {
    renderScreen();

    fireEvent.click(screen.getByRole("button", { name: "Incidents", exact: true }));
    expect(screen.getByText("Incident Summary")).toBeInTheDocument();
    expect(screen.getByText("18")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /overview/i }));
    fireEvent.click(screen.getByRole("button", { name: /pending approvals/i }));
    expect(screen.getByText("Approval queue")).toBeInTheDocument();
  });
});
