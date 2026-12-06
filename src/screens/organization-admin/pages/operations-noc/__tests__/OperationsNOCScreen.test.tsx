import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { OperationsNOCScreen } from "../OperationsNOCScreen";

const queries = vi.hoisted(() => ({
  useGetDashboardOverviewQuery: vi.fn(),
  useListIncidentQuery: vi.fn(),
  useListMajorIncidentQuery: vi.fn(),
  useListAnnouncementQuery: vi.fn(),
  useListOnCallScheduleQuery: vi.fn(),
}));

vi.mock("@services/organizationadmin", () => queries);

const emptyResult = { data: { data: [] }, isLoading: false, error: undefined };

describe("OperationsNOCScreen", () => {
  beforeEach(() => {
    queries.useGetDashboardOverviewQuery.mockReturnValue({
      data: { data: { incidents: { open: 0 } } },
      isLoading: false,
      error: undefined,
    });
    queries.useListIncidentQuery.mockReturnValue(emptyResult);
    queries.useListMajorIncidentQuery.mockReturnValue(emptyResult);
    queries.useListAnnouncementQuery.mockReturnValue(emptyResult);
    queries.useListOnCallScheduleQuery.mockReturnValue(emptyResult);
  });

  it("reports failed API calls instead of claiming there are no operational issues", () => {
    queries.useListAnnouncementQuery.mockReturnValue({
      data: undefined,
      isLoading: false,
      error: {
        status: 500,
        data: { error: { message: "Announcements unavailable" } },
      },
    });

    render(
      <MemoryRouter>
        <OperationsNOCScreen />
      </MemoryRouter>,
    );

    expect(
      screen.getByText("Announcements: Announcements unavailable"),
    ).toBeInTheDocument();

    fireEvent.click(
      screen.getByRole("button", { name: "Announcements & On-Call" }),
    );
    expect(
      screen.getByText("Announcements could not be loaded."),
    ).toBeInTheDocument();
    expect(screen.queryByText(/services nominal/i)).not.toBeInTheDocument();
  });
});
