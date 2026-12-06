import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { DashboardOverviewScreen } from "../OverviewScreen";

const mocks = vi.hoisted(() => ({
  can: vi.fn(),
  summary: vi.fn(),
  activity: vi.fn(),
  alerts: vi.fn(),
  growth: vi.fn(),
  organizationStatus: vi.fn(),
  platformHealth: vi.fn(),
  analytics: vi.fn(),
  workQueue: vi.fn(),
  activityDetail: vi.fn(),
  organizations: vi.fn(),
  actors: vi.fn(),
}));

vi.mock("@services/authorization/permissions", () => ({
  useCan: mocks.can,
}));

vi.mock("@services/saasadmin", () => ({
  useDashboardSummaryQuery: mocks.summary,
  useDashboardRecentActivityQuery: mocks.activity,
  useDashboardAlertsQuery: mocks.alerts,
  useDashboardOrganizationGrowthQuery: mocks.growth,
  useDashboardOrganizationStatusQuery: mocks.organizationStatus,
  useDashboardPlatformHealthQuery: mocks.platformHealth,
  useDashboardAnalyticsQuery: mocks.analytics,
  useDashboardWorkQueueQuery: mocks.workQueue,
  useDashboardRecentActivityDetailQuery: mocks.activityDetail,
  useListOrganizationsQuery: mocks.organizations,
  useListAuditActorsQuery: mocks.actors,
}));

vi.mock("@/screens/saas-admin/components/SaasAdminScreen", () => ({
  SaasAdminScreen: ({ children }: { children: React.ReactNode }) => (
    <main>{children}</main>
  ),
}));

const queryResult = (data: unknown) => ({
  data: { data },
  isError: false,
  isLoading: false,
  refetch: vi.fn(),
});

describe("DashboardOverviewScreen", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.can.mockReturnValue(true);
    mocks.summary.mockReturnValue(
      queryResult({
        organizations: { total: 4, active: 3 },
        staff: { active: 2, mfaAdoptionPercent: 50 },
        support: { openTickets: 1 },
        approvals: { pending: 0 },
        integrations: { error: 0 },
        generatedAt: "2025-01-31T12:00:00.000Z",
      }),
    );
    mocks.activity.mockReturnValue(
      queryResult({ rows: [], meta: { page: 1, total: 0, totalPages: 0 } }),
    );
    mocks.alerts.mockReturnValue(queryResult({ alerts: [] }));
    mocks.growth.mockReturnValue(queryResult({ series: [] }));
    mocks.organizationStatus.mockReturnValue(
      queryResult({ byStatus: [], byProvisioning: [] }),
    );
    mocks.platformHealth.mockReturnValue(
      queryResult({ status: "healthy", environment: "test", version: "1" }),
    );
    mocks.analytics.mockReturnValue(
      queryResult({
        generatedAt: "2025-01-31T12:00:00.000Z",
        metrics: {
          newOrganizations: { current: 2, previous: 1 },
          failedJobs: { current: 0, previous: 1 },
          slaCompliance: { met: 8, breached: 2, eligible: 10, percent: 80 },
        },
        charts: {
          supportTicketsByStatus: [],
          supportTicketsByPriority: [],
          approvalsByStatus: [],
          jobsByStatus: [],
          integrationsByStatus: [],
          webhookDeliveriesByStatus: [],
          slaByStatus: [],
          auditEventsByOutcome: [],
        },
      }),
    );
    mocks.workQueue.mockReturnValue(queryResult({ counts: {} }));
    mocks.activityDetail.mockReturnValue({
      data: undefined,
      isError: false,
      isLoading: false,
    });
    mocks.organizations.mockReturnValue(
      queryResult([{ id: "org-1", name: "Example Org" }]),
    );
    mocks.actors.mockReturnValue(
      queryResult([{ id: "actor-1", email: "admin@example.test" }]),
    );
  });

  it("applies custom date and organization filters to dashboard requests", async () => {
    render(
      <MemoryRouter>
        <DashboardOverviewScreen />
      </MemoryRouter>,
    );

    fireEvent.change(screen.getByLabelText("Date range"), {
      target: { value: "custom" },
    });
    fireEvent.change(screen.getByLabelText("From"), {
      target: { value: "2025-01-01" },
    });
    fireEvent.change(screen.getByLabelText("To"), {
      target: { value: "2025-01-31" },
    });
    fireEvent.change(screen.getByLabelText("Organization"), {
      target: { value: "org-1" },
    });

    await waitFor(() => {
      const call =
        mocks.summary.mock.calls[mocks.summary.mock.calls.length - 1];
      expect(call[0]).toEqual({
        from: "2025-01-01T00:00:00.000Z",
        to: "2025-01-31T23:59:59.999Z",
        organizationId: "org-1",
      });
    });
  });

  it("searches audit activity without losing its pagination state", async () => {
    render(
      <MemoryRouter>
        <DashboardOverviewScreen />
      </MemoryRouter>,
    );

    fireEvent.change(screen.getByLabelText("Search"), {
      target: { value: "role changed" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Search activity" }));

    await waitFor(() => {
      const call =
        mocks.activity.mock.calls[mocks.activity.mock.calls.length - 1];
      expect(call[0]).toMatchObject({
        search: "role changed",
        page: 1,
        limit: 8,
      });
    });
  });
});
